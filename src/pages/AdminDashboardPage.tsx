import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, Trash2, XCircle } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout.tsx';
import { OrderStatusLabel, formatDate } from '../components/StatusBadge.tsx';
import { apiFetch } from '../lib/api.ts';
import {
  ORDER_STATUSES,
  type DisputeItem,
  type DisputeStatus,
  type OrderStatus,
  type OrderSummary,
  type ReviewItem,
  type WriterProfile,
} from '../types.ts';

interface AdminStats {
  totalUsers: number;
  totalStudents: number;
  totalWriters: number;
  verifiedWriters: number;
  pendingWriters: number;
  totalOrders: number;
  statusCounts: Record<string, number>;
  openDisputes: number;
  totalDisputes: number;
  totalReviews: number;
  newInquiries: number;
}

interface AdminUserRow {
  _id: string;
  name: string;
  email: string;
  role: 'student' | 'writer' | 'admin';
  isActive: boolean;
  isSample: boolean;
  createdAt: string;
  writerProfile: WriterProfile | null;
}

interface ContactInquiry {
  _id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'New' | 'Reviewed';
  createdAt: string;
}

export function AdminDashboardPage() {
  const [tab, setTab] = useState<'overview' | 'users' | 'orders' | 'disputes' | 'reviews' | 'inquiries'>('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [disputes, setDisputes] = useState<DisputeItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Inline states for assignment & dispute resolution
  const [assignSelection, setAssignSelection] = useState<Record<string, string>>({});
  const [disputeNotes, setDisputeNotes] = useState<Record<string, string>>({});
  const [disputeNextOrderStatus, setDisputeNextOrderStatus] = useState<Record<string, OrderStatus>>({});

  const loadAll = async () => {
    try {
      const [ov, us, ords, disps, revs, inqs] = await Promise.all([
        apiFetch<{ stats: AdminStats }>('/api/admin/overview'),
        apiFetch<{ users: AdminUserRow[] }>('/api/admin/users'),
        apiFetch<{ orders: OrderSummary[] }>('/api/orders'),
        apiFetch<{ disputes: DisputeItem[] }>('/api/admin/disputes'),
        apiFetch<{ reviews: ReviewItem[] }>('/api/admin/reviews'),
        apiFetch<{ inquiries: ContactInquiry[] }>('/api/admin/inquiries'),
      ]);
      setStats(ov.stats);
      setUsers(us.users || []);
      setOrders(ords.orders || []);
      setDisputes(disps.disputes || []);
      setReviews(revs.reviews || []);
      setInquiries(inqs.inquiries || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load administrator console.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const activeWriters = users.filter((u) => u.role === 'writer' && u.isActive);

  const toggleUserActive = async (id: string, isActive: boolean) => {
    setError('');
    try {
      await apiFetch(`/api/admin/users/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive }),
      });
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Unable to update user status.');
    }
  };

  const verifyWriter = async (userId: string, status: 'verified' | 'rejected') => {
    setError('');
    try {
      await apiFetch(`/api/admin/writers/${userId}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          notes:
            status === 'verified'
              ? 'Academic credentials verified by administrator.'
              : 'Additional academic credential details requested.',
        }),
      });
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Unable to update writer verification.');
    }
  };

  const assignWriter = async (orderId: string) => {
    const writerId = assignSelection[orderId];
    if (!writerId) return;
    setError('');
    try {
      await apiFetch(`/api/admin/orders/${orderId}/assign`, {
        method: 'POST',
        body: JSON.stringify({ writerId }),
      });
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Unable to assign writer.');
    }
  };

  const overrideOrderStatus = async (orderId: string, status: OrderStatus) => {
    setError('');
    try {
      await apiFetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Unable to change order status.');
    }
  };

  const resolveDispute = async (disputeId: string, status: DisputeStatus) => {
    setError('');
    try {
      await apiFetch(`/api/admin/disputes/${disputeId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          adminResolutionNotes: disputeNotes[disputeId] || `Marked ${status} by administrator.`,
          orderStatusAfter: disputeNextOrderStatus[disputeId] || undefined,
        }),
      });
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Unable to update dispute.');
    }
  };

  const toggleReviewVisibility = async (reviewId: string, isVisible: boolean) => {
    await apiFetch(`/api/admin/reviews/${reviewId}`, {
      method: 'PATCH',
      body: JSON.stringify({ isVisible }),
    });
    await loadAll();
  };

  const deleteReview = async (reviewId: string) => {
    await apiFetch(`/api/admin/reviews/${reviewId}`, { method: 'DELETE' });
    await loadAll();
  };

  const markInquiryReviewed = async (id: string) => {
    await apiFetch(`/api/admin/inquiries/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Reviewed' }),
    });
    await loadAll();
  };

  return (
    <DashboardLayout title="Administrator Console" breadcrumb="Workspace / Platform Governance">
      {error && (
        <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Segmented Navigation Tabs */}
      <div className="mb-6 flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit">
        {[
          { id: 'overview', label: 'Overview' },
          { id: 'users', label: `Users & Writers (${stats?.pendingWriters ?? 0} pending)` },
          { id: 'orders', label: `Orders (${stats?.totalOrders ?? 0})` },
          { id: 'disputes', label: `Disputes (${stats?.openDisputes ?? 0} open)` },
          { id: 'reviews', label: `Reviews (${stats?.totalReviews ?? 0})` },
          { id: 'inquiries', label: `Inquiries (${stats?.newInquiries ?? 0} new)` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as any)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === item.id
                ? 'bg-white text-slate-950 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
      ) : (
        <>
          {tab === 'overview' && stats && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs font-medium text-slate-500">Registered Accounts</div>
                  <div className="mt-2 text-2xl font-display font-bold text-slate-950 tabular-nums">
                    {stats.totalUsers}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 tabular-nums">
                    {stats.totalStudents} students · {stats.totalWriters} writers
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs font-medium text-slate-500">Verified Specialists</div>
                  <div className="mt-2 text-2xl font-display font-bold text-blue-700 tabular-nums">
                    {stats.verifiedWriters}
                  </div>
                  <div className="mt-1 text-xs text-amber-700 tabular-nums">
                    {stats.pendingWriters} awaiting verification
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs font-medium text-slate-500">Total Orders</div>
                  <div className="mt-2 text-2xl font-display font-bold text-purple-700 tabular-nums">
                    {stats.totalOrders}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 tabular-nums">
                    {stats.statusCounts.Completed || 0} completed
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs font-medium text-slate-500">Open Disputes</div>
                  <div className="mt-2 text-2xl font-display font-bold text-red-700 tabular-nums">
                    {stats.openDisputes}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 tabular-nums">
                    {stats.totalReviews} reviews · {stats.newInquiries} new inquiries
                  </div>
                </div>
              </div>

              {/* All 9 Status Breakdown */}
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <h2 className="font-display text-base font-semibold text-slate-950">
                  Orders Across All 9 Lifecycle Statuses
                </h2>
                <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  {ORDER_STATUSES.map((st) => (
                    <div key={st} className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/50">
                      <OrderStatusLabel status={st} />
                      <div className="mt-2 text-xl font-display font-bold text-slate-950 tabular-nums">
                        {stats.statusCounts[st] || 0}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Unassigned Orders Quick Assign */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200">
                  <h2 className="font-display text-base font-semibold text-slate-950">
                    Orders Awaiting Specialist Assignment
                  </h2>
                </div>
                <div className="divide-y divide-slate-100">
                  {orders.filter((o) => !o.writerId && (o.status === 'Available' || o.status === 'Pending')).length ===
                  0 ? (
                    <div className="p-6 text-sm text-slate-500">
                      All active orders currently have an assigned specialist.
                    </div>
                  ) : (
                    orders
                      .filter((o) => !o.writerId && (o.status === 'Available' || o.status === 'Pending'))
                      .map((o) => (
                        <div key={o._id} className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-xs font-mono text-slate-500">
                              {o.orderCode} · {o.subject}
                            </div>
                            <div className="font-semibold text-slate-950 truncate">{o.topic}</div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <select
                              aria-label={`Select writer for ${o.orderCode}`}
                              value={assignSelection[o._id] || ''}
                              onChange={(e) =>
                                setAssignSelection((p) => ({ ...p, [o._id]: e.target.value }))
                              }
                              className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                            >
                              <option value="">Choose specialist...</option>
                              {activeWriters.map((w) => (
                                <option key={w._id} value={w._id}>
                                  {w.name} {w.writerProfile?.isVerified ? '(Verified)' : '(Pending)'}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={!assignSelection[o._id]}
                              onClick={() => assignWriter(o._id)}
                              className="px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap"
                            >
                              Assign Writer
                            </button>
                          </div>
                        </div>
                      ))
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'users' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50/70">
                      <th className="py-3 px-5">User</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Specialist Verification</th>
                      <th className="py-3 px-4">Account State</th>
                      <th className="py-3 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {users.map((u) => (
                      <tr key={u._id} className="hover:bg-slate-50/60">
                        <td className="py-3.5 px-5">
                          <div className="font-semibold text-slate-950">{u.name}</div>
                          <div className="text-xs text-slate-500">{u.email}</div>
                        </td>
                        <td className="py-3.5 px-4 capitalize text-slate-700">{u.role}</td>
                        <td className="py-3.5 px-4">
                          {u.role === 'writer' && u.writerProfile ? (
                            <div>
                              <div className="text-xs font-semibold capitalize text-slate-900">
                                {u.writerProfile.verificationStatus}
                              </div>
                              <div className="text-xs text-slate-500 truncate max-w-xs">
                                {u.writerProfile.subjects.join(', ') || 'No subjects listed'}
                              </div>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`text-xs font-semibold ${
                              u.isActive ? 'text-emerald-700' : 'text-red-700'
                            }`}
                          >
                            {u.isActive ? 'Active' : 'Suspended'}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            {u.role === 'writer' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => verifyWriter(u._id, 'verified')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 border border-emerald-200 hover:bg-emerald-50"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>Verify</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => verifyWriter(u._id, 'rejected')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-amber-800 border border-amber-200 hover:bg-amber-50"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  <span>Reject</span>
                                </button>
                              </>
                            )}
                            {u.role !== 'admin' && (
                              <button
                                type="button"
                                onClick={() => toggleUserActive(u._id, !u.isActive)}
                                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 border border-slate-300 hover:bg-slate-100"
                              >
                                {u.isActive ? 'Suspend' : 'Activate'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'orders' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50/70">
                      <th className="py-3 px-5">Order</th>
                      <th className="py-3 px-4">Student / Writer</th>
                      <th className="py-3 px-4">Assign Writer</th>
                      <th className="py-3 px-4">Status Override</th>
                      <th className="py-3 px-5 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {orders.map((o) => (
                      <tr key={o._id} className="hover:bg-slate-50/60">
                        <td className="py-3.5 px-5 max-w-xs">
                          <div className="font-mono text-xs text-slate-500">{o.orderCode}</div>
                          <div className="font-semibold text-slate-950 truncate">{o.topic}</div>
                          <div className="text-xs text-slate-500">{o.subject}</div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                          <div>Student: {o.studentName}</div>
                          <div>Writer: {o.writerName || 'Unassigned'}</div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <select
                              value={assignSelection[o._id] ?? (o.writerId || '')}
                              onChange={(e) =>
                                setAssignSelection((p) => ({ ...p, [o._id]: e.target.value }))
                              }
                              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white max-w-[160px]"
                            >
                              <option value="">Select writer</option>
                              {activeWriters.map((w) => (
                                <option key={w._id} value={w._id}>
                                  {w.name}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => assignWriter(o._id)}
                              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 text-white hover:bg-blue-800"
                            >
                              Assign
                            </button>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <select
                            aria-label={`Change status for ${o.orderCode}`}
                            value={o.status}
                            onChange={(e) =>
                              overrideOrderStatus(o._id, e.target.value as OrderStatus)
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <Link
                            to={`/orders/${o._id}`}
                            className="text-xs font-semibold text-blue-700 hover:text-blue-800"
                          >
                            Open →
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'disputes' && (
            <div className="space-y-4">
              {disputes.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
                  No disputes have been filed on the platform.
                </div>
              ) : (
                disputes.map((d) => (
                  <div key={d._id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-mono text-slate-500">
                          {d.orderCode} · Raised by {d.raisedByName} ({d.raisedByRole}) ·{' '}
                          {formatDate(d.createdAt)}
                        </div>
                        <h3 className="mt-1 font-display text-base font-semibold text-slate-950">
                          {d.reason} — {d.orderTopic}
                        </h3>
                      </div>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded bg-slate-100 text-slate-800">
                        Dispute: {d.status}
                      </span>
                    </div>

                    <p className="text-sm text-slate-700">{d.description}</p>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-3 border-t border-slate-100">
                      <input
                        type="text"
                        value={disputeNotes[d._id] ?? d.adminResolutionNotes}
                        onChange={(e) =>
                          setDisputeNotes((p) => ({ ...p, [d._id]: e.target.value }))
                        }
                        placeholder="Resolution notes for student & specialist..."
                        className="md:col-span-6 px-3 py-2 rounded-lg border border-slate-300 text-xs"
                      />
                      <select
                        value={disputeNextOrderStatus[d._id] || ''}
                        onChange={(e) =>
                          setDisputeNextOrderStatus((p) => ({
                            ...p,
                            [d._id]: e.target.value as OrderStatus,
                          }))
                        }
                        className="md:col-span-3 px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                      >
                        <option value="">Keep order status ({d.orderStatus})</option>
                        <option value="In Progress">Return order to In Progress</option>
                        <option value="Completed">Mark order Completed</option>
                        <option value="Cancelled">Mark order Cancelled</option>
                      </select>
                      <div className="md:col-span-3 flex items-center gap-2 justify-end">
                        <button
                          type="button"
                          onClick={() => resolveDispute(d._id, 'Resolved')}
                          className="px-3 py-2 rounded-lg text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800"
                        >
                          Resolve
                        </button>
                        <button
                          type="button"
                          onClick={() => resolveDispute(d._id, 'Dismissed')}
                          className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 border border-slate-300 hover:bg-slate-50"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'reviews' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              {reviews.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">No reviews submitted yet.</div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {reviews.map((r) => (
                    <div key={r._id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="text-xs text-slate-500">
                          <span className="font-mono font-semibold text-slate-700">{r.orderCode}</span>{' '}
                          · {r.studentName} → {r.writerName} ·{' '}
                          <span className="font-semibold text-slate-900">{r.rating}/5 Stars</span>
                        </div>
                        <p className="mt-1 text-sm text-slate-700">{r.comment}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleReviewVisibility(r._id, !r.isVisible)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50"
                        >
                          {r.isVisible ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5" />
                              <span>Hide</span>
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5" />
                              <span>Show</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteReview(r._id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-red-200 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'inquiries' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              {inquiries.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  No contact inquiries received yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {inquiries.map((inq) => (
                    <div key={inq._id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="text-xs text-slate-500">
                          {inq.name} ({inq.email}) · {formatDate(inq.createdAt)} ·{' '}
                          <span className="font-semibold text-slate-800">{inq.status}</span>
                        </div>
                        <div className="mt-1 font-semibold text-slate-950 text-sm">
                          {inq.subject}
                        </div>
                        <p className="mt-1 text-sm text-slate-600">{inq.message}</p>
                      </div>
                      {inq.status === 'New' && (
                        <button
                          type="button"
                          onClick={() => markInquiryReviewed(inq._id)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-700 border border-blue-200 hover:bg-blue-50 shrink-0"
                        >
                          Mark Reviewed
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
