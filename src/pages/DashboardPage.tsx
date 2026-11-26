import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FilePlus2,
  MessageSquare,
} from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout.tsx';
import { OrderStatusLabel, formatDate } from '../components/StatusBadge.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { apiFetch } from '../lib/api.ts';
import type { ConversationSummary, OrderSummary, WriterProfile } from '../types.ts';
import { AdminDashboardPage } from './AdminDashboardPage.tsx';

export function DashboardPage() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const [ordersRes, convRes] = await Promise.all([
        apiFetch<{ orders: OrderSummary[] }>('/api/orders'),
        apiFetch<{ conversations: ConversationSummary[] }>('/api/messages/conversations'),
      ]);
      setOrders(ordersRes.orders || []);
      setConversations(convRes.conversations || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && user.role !== 'admin') {
      loadData();
    } else {
      setLoading(false);
    }
  }, [user?._id, user?.role]);

  if (!user) return null;
  if (user.role === 'admin') {
    return <AdminDashboardPage />;
  }

  const unreadMessages = conversations.reduce((sum, c) => sum + c.unreadCount, 0);

  const handleWriterAccept = async (orderId: string) => {
    setActionError('');
    setBusyId(orderId);
    try {
      await apiFetch(`/api/orders/${orderId}/accept`, { method: 'POST' });
      await loadData();
      navigate(`/orders/${orderId}`);
    } catch (err: any) {
      setActionError(err?.message || 'Unable to accept order.');
      await loadData();
    } finally {
      setBusyId(null);
    }
  };

  if (user.role === 'student') {
    const activeCount = orders.filter((o) =>
      ['Pending', 'Available', 'Accepted', 'In Progress', 'Revision Requested'].includes(o.status)
    ).length;
    const reviewCount = orders.filter((o) => o.status === 'Submitted for Review').length;
    const completedCount = orders.filter((o) => o.status === 'Completed').length;

    return (
      <DashboardLayout
        title="Student Dashboard"
        breadcrumb="Workspace / Overview"
        actions={
          <Link
            to="/orders/new"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 transition-colors whitespace-nowrap"
          >
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            <span>New Assignment</span>
          </Link>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500">Total Orders</div>
            <div className="mt-2 text-2xl font-display font-bold text-slate-950 tabular-nums">
              {loading ? '—' : orders.length}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500">Active & In Progress</div>
            <div className="mt-2 text-2xl font-display font-bold text-blue-700 tabular-nums">
              {loading ? '—' : activeCount}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500">Ready for Review</div>
            <div className="mt-2 text-2xl font-display font-bold text-purple-700 tabular-nums">
              {loading ? '—' : reviewCount}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500">Completed / Unread Chats</div>
            <div className="mt-2 text-2xl font-display font-bold text-slate-950 tabular-nums">
              {loading ? '—' : `${completedCount} / ${unreadMessages}`}
            </div>
          </div>
        </div>

        <div className="mt-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <h2 className="font-display text-base font-semibold text-slate-950">
              Recent Assignment Requests
            </h2>
            <Link to="/orders" className="text-sm font-medium text-blue-700 hover:text-blue-800">
              View all orders →
            </Link>
          </div>

          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : orders.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-slate-900">No assignment requests yet</p>
              <p className="mt-1 text-sm text-slate-500">
                Submit your first brief with instructions, deadline, and reference documents.
              </p>
              <Link
                to="/orders/new"
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800"
              >
                Create First Order
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50/70">
                    <th className="py-3 px-5">Order ID</th>
                    <th className="py-3 px-4">Subject & Topic</th>
                    <th className="py-3 px-4">Specialist</th>
                    <th className="py-3 px-4">Deadline</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {orders.slice(0, 6).map((o) => (
                    <tr key={o._id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5 font-mono text-xs font-medium text-slate-700 tabular-nums whitespace-nowrap">
                        {o.orderCode}
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="font-medium text-slate-900 truncate">{o.topic}</div>
                        <div className="text-xs text-slate-500">{o.subject}</div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                        {o.writerName || 'Awaiting specialist'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 font-mono text-xs tabular-nums whitespace-nowrap">
                        {formatDate(o.deadline)}
                      </td>
                      <td className="py-3.5 px-4">
                        <OrderStatusLabel status={o.status} />
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <Link
                          to={`/orders/${o._id}`}
                          className="text-sm font-semibold text-blue-700 hover:text-blue-800"
                        >
                          Manage
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </DashboardLayout>
    );
  }

  // Writer Dashboard
  const writerProfile = profile as WriterProfile | null;
  const availablePool = orders.filter(
    (o) => (o.status === 'Available' || o.status === 'Pending') && !o.writerId
  );
  const myOrders = orders.filter((o) => o.writerId === user._id);
  const activeAssignments = myOrders.filter((o) =>
    ['Accepted', 'In Progress', 'Revision Requested', 'Submitted for Review'].includes(o.status)
  );
  const completedAssignments = myOrders.filter((o) => o.status === 'Completed');

  return (
    <DashboardLayout
      title="Specialist Dashboard"
      breadcrumb="Workspace / Overview"
      actions={
        <Link
          to="/orders"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-purple-700 hover:bg-purple-800 transition-colors whitespace-nowrap"
        >
          <span>Browse All Orders</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      }
    >
      {/* Verification Status Notice */}
      {writerProfile && !writerProfile.isVerified && (
        <div className="mb-6 p-4 rounded-xl border border-amber-200 bg-amber-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Clock className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-amber-950">
                Verification Status: {writerProfile.verificationStatus}
              </div>
              <p className="text-xs text-amber-800 mt-0.5">
                {writerProfile.verificationNotes ||
                  'Your specialist profile is queued for administrator credential verification. Keep your subject expertise up to date.'}
              </p>
            </div>
          </div>
          <Link
            to="/profile"
            className="text-xs font-semibold text-amber-900 underline whitespace-nowrap"
          >
            Update Profile
          </Link>
        </div>
      )}

      {writerProfile?.isVerified && (
        <div className="mb-6 p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 flex items-center gap-3 text-sm text-emerald-900">
          <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0" />
          <span>Verified Subject Specialist · Listed in the public specialist directory.</span>
        </div>
      )}

      {actionError && (
        <div className="mb-6 p-3.5 rounded-xl border border-red-200 bg-red-50 text-sm text-red-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Available Orders Queue</div>
          <div className="mt-2 text-2xl font-display font-bold text-blue-700 tabular-nums">
            {loading ? '—' : availablePool.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">My Active Orders</div>
          <div className="mt-2 text-2xl font-display font-bold text-purple-700 tabular-nums">
            {loading ? '—' : activeAssignments.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Completed Assignments</div>
          <div className="mt-2 text-2xl font-display font-bold text-slate-950 tabular-nums">
            {loading ? '—' : completedAssignments.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Rating / Unread Chats</div>
          <div className="mt-2 text-2xl font-display font-bold text-slate-950 tabular-nums">
            {loading
              ? '—'
              : `${writerProfile && writerProfile.reviewCount > 0 ? writerProfile.ratingAverage : 'N/A'} / ${unreadMessages}`}
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Available Orders Feed */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-950">
              Available Assignment Requests
            </h2>
            <Link to="/orders?scope=available" className="text-xs font-semibold text-blue-700">
              See all →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {availablePool.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No unassigned orders in the queue right now.
              </div>
            ) : (
              availablePool.slice(0, 5).map((o) => (
                <div key={o._id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-slate-700 tabular-nums">
                        {o.orderCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{o.subject}</span>
                      <span aria-hidden="true">·</span>
                      <span>{o.academicLevel}</span>
                    </div>
                    <Link
                      to={`/orders/${o._id}`}
                      className="mt-1 block font-semibold text-slate-950 hover:text-blue-700 truncate"
                    >
                      {o.topic}
                    </Link>
                    <div className="mt-1 text-xs text-slate-500 tabular-nums">
                      Due {formatDate(o.deadline)} · {o.pageCount} pages · Reference Budget ${o.budget}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      to={`/orders/${o._id}`}
                      className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 whitespace-nowrap"
                    >
                      Inspect
                    </Link>
                    <button
                      type="button"
                      disabled={busyId === o._id}
                      onClick={() => handleWriterAccept(o._id)}
                      className="px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap"
                    >
                      {busyId === o._id ? 'Accepting...' : 'Accept Order'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* My Active Orders */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-950">
              My Active Assignments
            </h2>
            <Link to="/messages" className="inline-flex items-center gap-1 text-xs font-semibold text-purple-700">
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Inbox ({unreadMessages})</span>
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {activeAssignments.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Accept an available order from the queue to begin collaborating.
              </div>
            ) : (
              activeAssignments.map((o) => (
                <Link
                  key={o._id}
                  to={`/orders/${o._id}`}
                  className="block p-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                      {o.orderCode}
                    </span>
                    <OrderStatusLabel status={o.status} />
                  </div>
                  <div className="mt-1 text-sm font-semibold text-slate-900 truncate">{o.topic}</div>
                  <div className="mt-1 text-xs text-slate-500">
                    Student: {o.studentName} · Due {formatDate(o.deadline)}
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
