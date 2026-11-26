import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MessageSquare } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout.tsx';
import { OrderChatPanel } from '../components/OrderChatPanel.tsx';
import { OrderStatusLabel, formatDateTime } from '../components/StatusBadge.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { apiFetch } from '../lib/api.ts';
import type { ConversationSummary, MessageItem } from '../types.ts';

export function MessagesPage() {
  const { socket, user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const selectedOrderId = searchParams.get('order') || '';

  const loadConversations = async () => {
    try {
      const res = await apiFetch<{ conversations: ConversationSummary[] }>(
        '/api/messages/conversations'
      );
      const list = res.conversations || [];
      setConversations(list);
      if (!selectedOrderId && list.length > 0) {
        setSearchParams({ order: list[0].orderId }, { replace: true });
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const onMessage = (msg: MessageItem) => {
      setConversations((prev) =>
        prev.map((c) => {
          if (c.orderId !== msg.orderId) return c;
          const isOther = msg.senderId !== user?._id;
          const isCurrent = c.orderId === selectedOrderId;
          return {
            ...c,
            lastMessage: {
              content: msg.content || (msg.attachment ? `Sent file: ${msg.attachment.originalName}` : ''),
              createdAt: msg.createdAt,
              senderId: msg.senderId,
            },
            unreadCount: isOther && !isCurrent ? c.unreadCount + 1 : 0,
          };
        })
      );
    };
    socket.on('chat:message', onMessage);
    return () => {
      socket.off('chat:message', onMessage);
    };
  }, [socket, selectedOrderId, user?._id]);

  const activeConversation = conversations.find((c) => c.orderId === selectedOrderId) || null;

  return (
    <DashboardLayout title="Messages" breadcrumb="Workspace / Order Conversations">
      {loading ? (
        <div className="h-96 bg-white border border-slate-200 rounded-xl animate-pulse" />
      ) : conversations.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <MessageSquare className="h-8 w-8 text-slate-400 mx-auto" />
          <h2 className="mt-3 font-display text-base font-semibold text-slate-950">
            No conversations yet
          </h2>
          <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
            Order-specific chats appear automatically once you submit an order or accept an
            assignment request.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Conversation List */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 text-xs font-semibold text-slate-500">
              Order Threads ({conversations.length})
            </div>
            <div className="divide-y divide-slate-100 max-h-[560px] overflow-y-auto">
              {conversations.map((c) => {
                const active = c.orderId === selectedOrderId;
                return (
                  <button
                    key={c.orderId}
                    type="button"
                    onClick={() => {
                      setSearchParams({ order: c.orderId });
                      setConversations((prev) =>
                        prev.map((item) =>
                          item.orderId === c.orderId ? { ...item, unreadCount: 0 } : item
                        )
                      );
                    }}
                    className={`w-full text-left p-4 transition-colors ${
                      active ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
                        {c.orderCode}
                      </span>
                      {c.unreadCount > 0 && (
                        <span className="px-2 py-0.5 rounded bg-purple-700 text-white text-[10px] font-semibold tabular-nums">
                          {c.unreadCount} new
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-sm font-semibold text-slate-950 truncate">
                      {c.topic}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500 truncate">
                      {c.counterpart ? `${c.counterpart.name} (${c.counterpart.role})` : 'Awaiting specialist'}
                    </div>
                    {c.lastMessage && (
                      <div className="mt-2 flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="truncate">{c.lastMessage.content}</span>
                        <span className="font-mono text-[10px] shrink-0 tabular-nums">
                          {formatDateTime(c.lastMessage.createdAt)}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Chat Thread */}
          <div className="lg:col-span-8 space-y-3">
            {activeConversation ? (
              <>
                <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-slate-700">
                        {activeConversation.orderCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{activeConversation.subject}</span>
                    </div>
                    <div className="font-display font-semibold text-slate-950 truncate">
                      {activeConversation.topic}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <OrderStatusLabel status={activeConversation.status} />
                    <Link
                      to={`/orders/${activeConversation.orderId}`}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-700 border border-blue-200 hover:bg-blue-50 whitespace-nowrap"
                    >
                      View Order
                    </Link>
                  </div>
                </div>

                <OrderChatPanel
                  orderId={activeConversation.orderId}
                  disabledReason={
                    !activeConversation.counterpart && user?.role === 'student'
                      ? 'Messaging activates as soon as a specialist accepts or is assigned to this order.'
                      : undefined
                  }
                />
              </>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
                Select an order conversation to view messages.
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
