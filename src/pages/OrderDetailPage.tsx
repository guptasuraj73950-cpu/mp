import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileText,
  FileUp,
  RotateCcw,
  Star,
} from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout.tsx';
import { OrderChatPanel } from '../components/OrderChatPanel.tsx';
import {
  OrderStatusLabel,
  formatDate,
  formatDateTime,
  formatFileSize,
} from '../components/StatusBadge.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { apiFetch, downloadAuthenticatedFile } from '../lib/api.ts';
import type { OrderDetail, OrderStatus } from '../types.ts';

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, socket } = useAuth();
  const navigate = useNavigate();

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Writer deliverable upload state
  const [deliverableFiles, setDeliverableFiles] = useState<File[]>([]);

  // Revision modal/form state
  const [showRevisionForm, setShowRevisionForm] = useState(false);
  const [revisionNotes, setRevisionNotes] = useState('');

  // Review form state
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  // Dispute form state
  const [showDisputeForm, setShowDisputeForm] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeDesc, setDisputeDesc] = useState('');

  const loadOrder = async () => {
    if (!id) return;
    try {
      const res = await apiFetch<{ order: OrderDetail }>(`/api/orders/${id}`);
      setOrder(res.order);
      setError('');
    } catch (err: any) {
      setError(err?.message || 'Unable to load order.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrder();
  }, [id]);

  useEffect(() => {
    if (!socket || !id) return;
    const onOrderUpdated = (payload: { orderId: string }) => {
      if (payload.orderId === id) {
        loadOrder();
      }
    };
    socket.on('order:updated', onOrderUpdated);
    return () => {
      socket.off('order:updated', onOrderUpdated);
    };
  }, [socket, id]);

  const handleAccept = async () => {
    if (!order) return;
    setBusy(true);
    setError('');
    try {
      const res = await apiFetch<{ order: OrderDetail }>(`/api/orders/${order._id}/accept`, {
        method: 'POST',
      });
      setOrder(res.order);
    } catch (err: any) {
      setError(err?.message || 'Unable to accept order.');
      loadOrder();
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async () => {
    if (!order) return;
    setBusy(true);
    setError('');
    try {
      await apiFetch(`/api/orders/${order._id}/reject`, { method: 'POST' });
      navigate('/orders');
    } catch (err: any) {
      setError(err?.message || 'Unable to decline order.');
    } finally {
      setBusy(false);
    }
  };

  const handleStatusUpdate = async (nextStatus: OrderStatus, includeDeliverables = false) => {
    if (!order) return;
    setBusy(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('status', nextStatus);
      if (includeDeliverables) {
        for (const f of deliverableFiles) {
          formData.append('deliverables', f);
        }
      }
      const res = await apiFetch<{ order: OrderDetail }>(`/api/orders/${order._id}/status`, {
        method: 'PATCH',
        body: formData,
      });
      setOrder(res.order);
      if (includeDeliverables) setDeliverableFiles([]);
    } catch (err: any) {
      setError(err?.message || 'Unable to update order status.');
    } finally {
      setBusy(false);
    }
  };

  const handleRevisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setBusy(true);
    setError('');
    try {
      const res = await apiFetch<{ order: OrderDetail }>(`/api/orders/${order._id}/revision`, {
        method: 'POST',
        body: JSON.stringify({ notes: revisionNotes }),
      });
      setOrder(res.order);
      setShowRevisionForm(false);
      setRevisionNotes('');
    } catch (err: any) {
      setError(err?.message || 'Failed to submit revision request.');
    } finally {
      setBusy(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setBusy(true);
    setError('');
    try {
      const res = await apiFetch<{ order: OrderDetail }>(`/api/orders/${order._id}/review`, {
        method: 'POST',
        body: JSON.stringify({ rating, comment: reviewComment }),
      });
      setOrder(res.order);
      setReviewComment('');
    } catch (err: any) {
      setError(err?.message || 'Failed to submit review.');
    } finally {
      setBusy(false);
    }
  };

  const handleDisputeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setBusy(true);
    setError('');
    try {
      const res = await apiFetch<{ order: OrderDetail }>(`/api/orders/${order._id}/dispute`, {
        method: 'POST',
        body: JSON.stringify({ reason: disputeReason, description: disputeDesc }),
      });
      setOrder(res.order);
      setShowDisputeForm(false);
      setDisputeReason('');
      setDisputeDesc('');
    } catch (err: any) {
      setError(err?.message || 'Failed to open dispute.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Order Details" breadcrumb="Orders / Loading">
        <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </DashboardLayout>
    );
  }

  if (!order || !user) {
    return (
      <DashboardLayout title="Order Not Found" breadcrumb="Orders">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
          <p className="text-sm text-red-700">{error || 'Order could not be loaded.'}</p>
          <Link to="/orders" className="mt-4 inline-block text-sm font-semibold text-blue-700">
            ← Back to Orders
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const isStudentOwner = user.role === 'student' && order.studentId === user._id;
  const isAssignedWriter = user.role === 'writer' && order.writerId === user._id;
  const isUnassignedAvailable =
    user.role === 'writer' &&
    !order.writerId &&
    (order.status === 'Available' || order.status === 'Pending');
  const isParticipant = user.role === 'admin' || isStudentOwner || isAssignedWriter;

  return (
    <DashboardLayout
      title={order.topic}
      breadcrumb={`Orders / ${order.orderCode}`}
      actions={
        <Link
          to="/orders"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-700 border border-slate-300 bg-white hover:bg-slate-50 whitespace-nowrap"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Orders</span>
        </Link>
      }
    >
      {error && (
        <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Top Metadata & Primary Actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <span className="font-mono font-semibold text-slate-800 tabular-nums">
                {order.orderCode}
              </span>
              <span aria-hidden="true">·</span>
              <span>{order.subject}</span>
              <span aria-hidden="true">·</span>
              <span>{order.academicLevel}</span>
              <span aria-hidden="true">·</span>
              <span>{order.citationStyle}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{order.pageCount} pages</span>
            </div>
            <h2 className="mt-2 font-display text-xl font-bold text-slate-950">{order.topic}</h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <OrderStatusLabel status={order.status} />

            {isUnassignedAvailable && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleAccept}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60"
                >
                  Accept Assignment
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleReject}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-700 border border-slate-300 hover:bg-slate-50"
                >
                  Decline
                </button>
              </>
            )}

            {isAssignedWriter && order.status === 'Accepted' && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleStatusUpdate('In Progress')}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-purple-700 hover:bg-purple-800 disabled:opacity-60"
                >
                  Start Work (In Progress)
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleReject}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-700 border border-slate-300 hover:bg-slate-50"
                >
                  Release Order
                </button>
              </>
            )}

            {isStudentOwner && order.status === 'Pending' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleStatusUpdate('Available')}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800"
              >
                Publish to Specialists
              </button>
            )}

            {isStudentOwner &&
              (order.status === 'Pending' || order.status === 'Available') && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleStatusUpdate('Cancelled')}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold text-red-700 border border-red-200 hover:bg-red-50"
                >
                  Cancel Order
                </button>
              )}

            {isStudentOwner && order.status === 'Submitted for Review' && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleStatusUpdate('Completed')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Approve & Complete</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setShowRevisionForm((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-amber-800 border border-amber-300 bg-amber-50 hover:bg-amber-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Request Revision</span>
                </button>
              </>
            )}

            {(isStudentOwner || isAssignedWriter) &&
              order.status !== 'Completed' &&
              order.status !== 'Cancelled' &&
              order.status !== 'Disputed' && (
                <button
                  type="button"
                  onClick={() => setShowDisputeForm((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-red-700 border border-red-200 hover:bg-red-50"
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>Report Issue</span>
                </button>
              )}
          </div>
        </div>

        {/* Summary Grid */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          <div>
            <div className="text-xs text-slate-500">Student</div>
            <div className="mt-1 font-medium text-slate-900">{order.student?.name || 'Student'}</div>
            {order.student?.university && (
              <div className="text-xs text-slate-500">{order.student.university}</div>
            )}
          </div>
          <div>
            <div className="text-xs text-slate-500">Assigned Specialist</div>
            <div className="mt-1 font-medium text-slate-900">
              {order.writer ? order.writer.name : 'Awaiting Specialist'}
            </div>
            {order.writer?.headline && (
              <div className="text-xs text-slate-500 truncate">{order.writer.headline}</div>
            )}
          </div>
          <div>
            <div className="text-xs text-slate-500">Deadline</div>
            <div className="mt-1 font-mono text-xs font-semibold text-slate-900 tabular-nums">
              {formatDateTime(order.deadline)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Reference Budget</div>
            <div className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums">
              ${order.budget}
            </div>
          </div>
        </div>

        {/* Revision Request Inline Form */}
        {showRevisionForm && (
          <form
            onSubmit={handleRevisionSubmit}
            className="mt-6 p-4 rounded-xl border border-amber-200 bg-amber-50/50 space-y-3"
          >
            <label htmlFor="rev-notes" className="block text-sm font-semibold text-slate-900">
              Specify Revision Instructions
            </label>
            <textarea
              id="rev-notes"
              required
              minLength={5}
              rows={3}
              value={revisionNotes}
              onChange={(e) => setRevisionNotes(e.target.value)}
              placeholder="Detail which sections, citations, or calculations require updates..."
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-600"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800"
              >
                Send Revision Request
              </button>
              <button
                type="button"
                onClick={() => setShowRevisionForm(false)}
                className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Dispute Inline Form */}
        {showDisputeForm && (
          <form
            onSubmit={handleDisputeSubmit}
            className="mt-6 p-4 rounded-xl border border-red-200 bg-red-50/50 space-y-3"
          >
            <div className="text-sm font-semibold text-red-900">Open Administrator Dispute</div>
            <input
              type="text"
              required
              minLength={3}
              value={disputeReason}
              onChange={(e) => setDisputeReason(e.target.value)}
              placeholder="Reason (e.g., Missed deadline, Incomplete support materials)"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
            />
            <textarea
              required
              minLength={10}
              rows={3}
              value={disputeDesc}
              onChange={(e) => setDisputeDesc(e.target.value)}
              placeholder="Describe the issue clearly for administrator review..."
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-red-700 hover:bg-red-800"
              >
                Submit Dispute
              </button>
              <button
                type="button"
                onClick={() => setShowDisputeForm(false)}
                className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {order.revisionNotes && (
          <div className="mt-5 p-4 rounded-lg border border-amber-200 bg-amber-50/60">
            <div className="text-xs font-semibold text-amber-900">Latest Revision Note</div>
            <p className="mt-1 text-sm text-amber-950">{order.revisionNotes}</p>
          </div>
        )}
      </div>

      {/* Main 2-Column Details + Real-Time Chat */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Instructions & Files */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-950">
                Assignment Instructions
              </h3>
              <p className="mt-2 text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                {order.description}
              </p>
            </div>

            <div className="pt-4 border-t border-slate-200">
              <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Student Uploaded Documents ({order.attachments.length})
              </h4>
              {order.attachments.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500">No files attached to the initial brief.</p>
              ) : (
                <ul className="mt-2 divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {order.attachments.map((file) => (
                    <li
                      key={file.fileId}
                      className="px-4 py-2.5 flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="h-4 w-4 text-blue-700 shrink-0" />
                        <span className="truncate font-medium text-slate-800">
                          {file.originalName}
                        </span>
                        <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
                          {formatFileSize(file.size)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => downloadAuthenticatedFile(file.url, file.originalName)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 shrink-0"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Completed Academic-Support Materials */}
            <div className="pt-4 border-t border-slate-200">
              <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Completed Academic-Support Materials ({order.deliverables.length})
              </h4>
              {order.deliverables.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500">
                  No completed deliverables uploaded yet.
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-slate-100 border border-slate-200 rounded-lg bg-slate-50/40">
                  {order.deliverables.map((file) => (
                    <li
                      key={file.fileId}
                      className="px-4 py-2.5 flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="h-4 w-4 text-purple-700 shrink-0" />
                        <span className="truncate font-medium text-slate-900">
                          {file.originalName}
                        </span>
                        <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
                          {formatFileSize(file.size)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => downloadAuthenticatedFile(file.url, file.originalName)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-purple-700 hover:text-purple-800 shrink-0"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {/* Writer Upload & Submit for Review Panel */}
              {isAssignedWriter &&
                ['Accepted', 'In Progress', 'Revision Requested'].includes(order.status) && (
                  <div className="mt-4 p-4 rounded-xl border border-purple-200 bg-purple-50/40 space-y-3">
                    <div className="text-sm font-semibold text-slate-900">
                      Upload Academic-Support Deliverables
                    </div>
                    <label className="flex items-center justify-center gap-2 border border-dashed border-purple-300 rounded-lg p-3.5 bg-white cursor-pointer hover:border-purple-500 text-xs font-medium text-slate-700">
                      <FileUp className="h-4 w-4 text-purple-700" />
                      <span>
                        {deliverableFiles.length > 0
                          ? `${deliverableFiles.length} file(s) selected`
                          : 'Choose completed guides, annotated drafts, or solution files'}
                      </span>
                      <input
                        type="file"
                        multiple
                        onChange={(e) => {
                          if (e.target.files) setDeliverableFiles(Array.from(e.target.files));
                        }}
                        className="sr-only"
                      />
                    </label>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleStatusUpdate('Submitted for Review', true)}
                      className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-purple-700 hover:bg-purple-800 disabled:opacity-60"
                    >
                      {busy ? 'Uploading...' : 'Upload & Submit for Review'}
                    </button>
                  </div>
                )}
            </div>
          </div>

          {/* Student Review Section */}
          {order.status === 'Completed' && (
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="font-display text-base font-semibold text-slate-950">
                Specialist Review
              </h3>
              {order.review ? (
                <div className="mt-3">
                  <div className="flex items-center gap-1 text-amber-500">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-4 w-4 ${
                          i < order.review!.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                        }`}
                      />
                    ))}
                    <span className="ml-2 font-mono text-xs font-semibold text-slate-700 tabular-nums">
                      {order.review.rating}/5
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-700">{order.review.comment}</p>
                </div>
              ) : isStudentOwner ? (
                <form onSubmit={handleReviewSubmit} className="mt-3 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-slate-700">Rating:</span>
                    {[1, 2, 3, 4, 5].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setRating(num)}
                        className="p-1"
                        aria-label={`Rate ${num} stars`}
                      >
                        <Star
                          className={`h-5 w-5 ${
                            num <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <textarea
                    required
                    minLength={5}
                    rows={3}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share feedback on the clarity, structure, and timeliness of support..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800"
                  >
                    Submit Review
                  </button>
                </form>
              ) : (
                <p className="mt-2 text-sm text-slate-500">No review submitted yet.</p>
              )}
            </div>
          )}

          {/* Disputes History */}
          {order.disputes.length > 0 && (
            <div className="bg-white border border-red-200 rounded-xl p-6 space-y-3">
              <h3 className="font-display text-base font-semibold text-red-900">
                Dispute Records ({order.disputes.length})
              </h3>
              {order.disputes.map((d) => (
                <div key={d._id} className="p-3.5 rounded-lg bg-red-50/50 border border-red-100 text-sm">
                  <div className="flex items-center justify-between text-xs font-semibold text-red-900">
                    <span>{d.reason}</span>
                    <span>Status: {d.status}</span>
                  </div>
                  <p className="mt-1 text-slate-700 text-xs">{d.description}</p>
                  {d.adminResolutionNotes && (
                    <p className="mt-2 text-xs text-slate-900 font-medium">
                      Admin Resolution: {d.adminResolutionNotes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Activity Audit Timeline */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="font-display text-base font-semibold text-slate-950">
              Order Activity Timeline
            </h3>
            <div className="mt-4 space-y-4">
              {order.activities.map((act) => (
                <div key={act._id} className="flex items-start justify-between gap-4 text-sm pb-3 border-b border-slate-100 last:border-0 last:pb-0">
                  <div>
                    <div className="font-semibold text-slate-900">{act.action}</div>
                    <div className="text-xs text-slate-600 mt-0.5">{act.details}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5 capitalize">
                      By {act.actorName} ({act.actorRole})
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                    {formatDate(act.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Real-Time Order Chat */}
        <div className="lg:col-span-5">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-slate-950">
              Order Discussion
            </h3>
            {isParticipant && (
              <Link
                to={`/messages?order=${order._id}`}
                className="text-xs font-semibold text-blue-700 hover:text-blue-800"
              >
                Open in Messages →
              </Link>
            )}
          </div>
          <OrderChatPanel
            orderId={order._id}
            disabledReason={
              !isParticipant
                ? 'Accept this assignment to open direct real-time chat with the student.'
                : !order.writerId && isStudentOwner
                ? 'Real-time chat activates once a specialist accepts or is assigned to your order.'
                : undefined
            }
          />
        </div>
      </div>
    </DashboardLayout>
  );
}
