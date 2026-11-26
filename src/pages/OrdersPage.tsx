import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FilePlus2, Search } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout.tsx';
import { OrderStatusLabel, formatDate } from '../components/StatusBadge.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { apiFetch } from '../lib/api.ts';
import { ORDER_STATUSES, type OrderSummary } from '../types.ts';

export function OrdersPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialScope = searchParams.get('scope') || (user?.role === 'writer' ? 'all' : 'all');
  const [scope, setScope] = useState(initialScope);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (scope) params.set('scope', scope);
      if (statusFilter !== 'All') params.set('status', statusFilter);
      if (search.trim()) params.set('q', search.trim());
      const data = await apiFetch<{ orders: OrderSummary[] }>(`/api/orders?${params.toString()}`);
      setOrders(data.orders || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [scope, statusFilter]);

  const handleAccept = async (orderId: string) => {
    setError('');
    setBusyId(orderId);
    try {
      await apiFetch(`/api/orders/${orderId}/accept`, { method: 'POST' });
      navigate(`/orders/${orderId}`);
    } catch (err: any) {
      setError(err?.message || 'Unable to accept order.');
      fetchOrders();
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (orderId: string) => {
    setError('');
    setBusyId(orderId);
    try {
      await apiFetch(`/api/orders/${orderId}/reject`, { method: 'POST' });
      fetchOrders();
    } catch (err: any) {
      setError(err?.message || 'Unable to decline order.');
    } finally {
      setBusyId(null);
    }
  };

  if (!user) return null;

  return (
    <DashboardLayout
      title={user.role === 'writer' ? 'Orders & Specialist Queue' : 'My Orders'}
      breadcrumb="Workspace / Orders"
      actions={
        user.role === 'student' ? (
          <Link
            to="/orders/new"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 whitespace-nowrap"
          >
            <FilePlus2 className="h-4 w-4" />
            <span>Create Order</span>
          </Link>
        ) : undefined
      }
    >
      {/* Controls Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {user.role === 'writer' && (
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {[
                { id: 'all', label: 'All Visible' },
                { id: 'available', label: 'Available Queue' },
                { id: 'mine', label: 'My Assignments' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setScope(tab.id);
                    setSearchParams({ scope: tab.id });
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    scope === tab.id
                      ? 'bg-white text-slate-950 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          <select
            aria-label="Filter by order status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="All">All Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchOrders();
          }}
          className="flex items-center gap-2 w-full lg:w-80"
        >
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order ID, subject, topic..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <button
            type="submit"
            className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 whitespace-nowrap"
          >
            Search
          </button>
        </form>
      </div>

      {error && (
        <div className="mt-4 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Orders Table */}
      <div className="mt-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-slate-900">No matching orders found</p>
            <p className="mt-1 text-sm text-slate-500">
              Adjust your filters or submit a new request.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50/70">
                  <th className="py-3 px-5">Order ID</th>
                  <th className="py-3 px-4">Subject & Topic</th>
                  <th className="py-3 px-4">Participants</th>
                  <th className="py-3 px-4">Deadline</th>
                  <th className="py-3 px-4 text-right">Budget Ref</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {orders.map((o) => {
                  const canWriterClaim =
                    user.role === 'writer' &&
                    !o.writerId &&
                    (o.status === 'Available' || o.status === 'Pending');

                  return (
                    <tr key={o._id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-5 font-mono text-xs font-semibold text-slate-700 tabular-nums whitespace-nowrap">
                        {o.orderCode}
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <Link
                          to={`/orders/${o._id}`}
                          className="font-semibold text-slate-950 hover:text-blue-700 block truncate"
                        >
                          {o.topic}
                        </Link>
                        <div className="text-xs text-slate-500">
                          {o.subject} · {o.academicLevel} · {o.pageCount} pp
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        <div>Student: {o.studentName}</div>
                        <div className="text-slate-500">
                          Specialist: {o.writerName || 'Unassigned'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDate(o.deadline)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-slate-800 tabular-nums whitespace-nowrap">
                        ${o.budget}
                      </td>
                      <td className="py-3.5 px-4">
                        <OrderStatusLabel status={o.status} />
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {canWriterClaim && (
                            <>
                              <button
                                type="button"
                                disabled={busyId === o._id}
                                onClick={() => handleAccept(o._id)}
                                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60"
                              >
                                Accept
                              </button>
                              <button
                                type="button"
                                disabled={busyId === o._id}
                                onClick={() => handleReject(o._id)}
                                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 border border-slate-200 hover:bg-slate-100"
                              >
                                Decline
                              </button>
                            </>
                          )}
                          <Link
                            to={`/orders/${o._id}`}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-700 border border-blue-200 hover:bg-blue-50"
                          >
                            Details
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
