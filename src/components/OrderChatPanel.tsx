import React, { useEffect, useRef, useState } from 'react';
import { Download, Paperclip, Send, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { apiFetch, downloadAuthenticatedFile } from '../lib/api.ts';
import type { MessageItem } from '../types.ts';
import { formatDateTime, formatFileSize } from './StatusBadge.tsx';

export function OrderChatPanel({
  orderId,
  disabledReason,
}: {
  orderId: string;
  disabledReason?: string;
}) {
  const { user, socket } = useAuth();
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [attachment, setAttachment] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [typingUser, setTypingUser] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const typingTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiFetch<{ messages: MessageItem[] }>(`/api/messages/${orderId}`)
      .then((res) => {
        if (!active) return;
        setMessages(res.messages || []);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Failed to load messages.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [orderId]);

  useEffect(() => {
    if (!orderId) return;

    const timer = window.setInterval(() => {
      if (socket?.connected) return;
      apiFetch<{ messages: MessageItem[] }>(`/api/messages/${orderId}`)
        .then((res) => {
          setMessages(res.messages || []);
        })
        .catch(() => {});
    }, 4000);

    if (!socket) {
      return () => window.clearInterval(timer);
    }

    socket.emit('order:join', orderId);

    const handleIncoming = (msg: MessageItem) => {
      if (msg.orderId !== orderId) return;
      setMessages((prev) => {
        if (prev.some((m) => m._id === msg._id)) return prev;
        return [...prev, msg];
      });
      if (user && msg.senderId !== user._id) {
        apiFetch(`/api/messages/${orderId}/read`, { method: 'POST' }).catch(() => {});
      }
    };

    const handleTyping = (payload: {
      orderId: string;
      userId: string;
      userName: string;
      isTyping: boolean;
    }) => {
      if (payload.orderId !== orderId || payload.userId === user?._id) return;
      setTypingUser(payload.isTyping ? payload.userName : null);
    };

    socket.on('chat:message', handleIncoming);
    socket.on('chat:typing', handleTyping);

    return () => {
      window.clearInterval(timer);
      socket.emit('order:leave', orderId);
      socket.off('chat:message', handleIncoming);
      socket.off('chat:typing', handleTyping);
    };
  }, [socket, orderId, user?._id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleTypingChange = (val: string) => {
    setText(val);
    if (!socket) return;
    socket.emit('chat:typing', { orderId, isTyping: val.trim().length > 0 });
    if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = window.setTimeout(() => {
      socket.emit('chat:typing', { orderId, isTyping: false });
    }, 2000);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !attachment) return;
    setSending(true);
    setError('');

    try {
      const formData = new FormData();
      if (text.trim()) formData.append('content', text.trim());
      if (attachment) formData.append('attachment', attachment);

      const res = await apiFetch<{ message: MessageItem }>(`/api/messages/${orderId}`, {
        method: 'POST',
        body: formData,
      });

      setMessages((prev) => {
        if (prev.some((m) => m._id === res.message._id)) return prev;
        return [...prev, res.message];
      });

      setText('');
      setAttachment(null);
      if (socket) socket.emit('chat:typing', { orderId, isTyping: false });
    } catch (err: any) {
      setError(err?.message || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  if (disabledReason) {
    return (
      <div className="p-6 text-center text-sm text-slate-500 border border-slate-200 rounded-xl bg-slate-50">
        {disabledReason}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 min-h-[280px] max-h-[480px]">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 bg-slate-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : messages.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No messages yet. Start the order conversation below.
          </div>
        ) : (
          messages.map((m) => {
            const mine = m.senderId === user?._id;
            return (
              <div key={m._id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                <div className="flex items-center gap-2 text-[11px] text-slate-500 mb-1">
                  <span className="font-semibold text-slate-700">{mine ? 'You' : m.senderName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{m.senderRole}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{formatDateTime(m.createdAt)}</span>
                </div>

                <div
                  className={`max-w-[82%] rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
                    mine
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-100 text-slate-900 border border-slate-200'
                  }`}
                >
                  {m.content && <p className="whitespace-pre-wrap break-words">{m.content}</p>}

                  {m.attachment && (
                    <button
                      type="button"
                      onClick={() =>
                        downloadAuthenticatedFile(m.attachment!.url, m.attachment!.originalName)
                      }
                      className={`mt-2 flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        mine
                          ? 'border-blue-500 bg-blue-800/60 text-white hover:bg-blue-800'
                          : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <Download className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate max-w-[180px]">{m.attachment.originalName}</span>
                      <span className="font-mono text-[10px] opacity-80 tabular-nums">
                        ({formatFileSize(m.attachment.size)})
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
        {typingUser && (
          <div className="text-xs text-slate-500 italic">{typingUser} is typing...</div>
        )}
        <div ref={bottomRef} />
      </div>

      {error && (
        <div className="px-4 py-2 bg-red-50 border-t border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSend} className="p-3 border-t border-slate-200 bg-slate-50/70">
        {attachment && (
          <div className="mb-2 px-3 py-1.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between text-xs">
            <span className="truncate font-medium text-slate-700">
              Attached: {attachment.name} ({formatFileSize(attachment.size)})
            </span>
            <button
              type="button"
              onClick={() => setAttachment(null)}
              className="text-slate-400 hover:text-red-700 ml-2"
              aria-label="Remove attachment"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div className="flex items-center gap-2">
          <label
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
            title="Attach file"
          >
            <Paperclip className="h-4 w-4" />
            <input
              type="file"
              onChange={(e) => {
                if (e.target.files?.[0]) setAttachment(e.target.files[0]);
                e.target.value = '';
              }}
              className="sr-only"
            />
          </label>

          <input
            type="text"
            value={text}
            onChange={(e) => handleTypingChange(e.target.value)}
            placeholder="Write a message or attach a file..."
            className="flex-1 px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />

          <button
            type="submit"
            disabled={sending || (!text.trim() && !attachment)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">{sending ? 'Sending...' : 'Send'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
