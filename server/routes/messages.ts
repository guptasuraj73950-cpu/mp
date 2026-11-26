import { Router } from 'express';
import { type AuthenticatedRequest, requireAuth } from '../middleware/auth.ts';
import { store } from '../services/store.ts';
import { saveUploadedFile, uploadMiddleware } from '../services/upload.ts';
import { emitToOrder, emitToUser } from '../socket.ts';
import type { FileAttachment } from '../types.ts';

const router = Router();

router.get('/conversations', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.authUser!;
    const [orders, allMessages, users] = await Promise.all([
      store.listOrders(),
      store.listAllMessages(),
      store.listUsers(),
    ]);

    const relevantOrders = orders.filter((o) => {
      if (user.role === 'admin') return Boolean(o.writerId);
      return o.studentId === user._id || o.writerId === user._id;
    });

    const conversations = relevantOrders.map((o) => {
      const orderMsgs = allMessages
        .filter((m) => m.orderId === o._id)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

      const lastMessage = orderMsgs[orderMsgs.length - 1] || null;
      const unreadCount = orderMsgs.filter(
        (m) => m.senderId !== user._id && !m.readBy.includes(user._id)
      ).length;

      const student = users.find((u) => u._id === o.studentId);
      const writer = o.writerId ? users.find((u) => u._id === o.writerId) : null;
      const counterpart =
        user._id === o.studentId ? writer : student;

      return {
        orderId: o._id,
        orderCode: o.orderCode,
        topic: o.topic,
        subject: o.subject,
        status: o.status,
        counterpart: counterpart
          ? {
              _id: counterpart._id,
              name: counterpart.name,
              role: counterpart.role,
              avatarUrl: counterpart.avatarUrl || '',
            }
          : null,
        lastMessage: lastMessage
          ? {
              content: lastMessage.content || (lastMessage.attachment ? `Sent file: ${lastMessage.attachment.originalName}` : ''),
              createdAt: lastMessage.createdAt,
              senderId: lastMessage.senderId,
            }
          : null,
        unreadCount,
      };
    });

    conversations.sort((a, b) => {
      const timeA = a.lastMessage?.createdAt || '';
      const timeB = b.lastMessage?.createdAt || '';
      return timeB.localeCompare(timeA);
    });

    res.json({ conversations });
  } catch (err) {
    console.error('List conversations error:', err);
    res.status(500).json({ error: 'Failed to load conversations.' });
  }
});

router.get('/:orderId', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.authUser!;
    const order = await store.findOrderById(req.params.orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const isParticipant =
      user.role === 'admin' || order.studentId === user._id || order.writerId === user._id;
    if (!isParticipant) {
      res.status(403).json({ error: 'You do not have access to messages for this order.' });
      return;
    }

    await store.markOrderMessagesRead(order._id, user._id);
    const messages = await store.listMessagesByOrder(order._id);
    const users = await store.listUsers();

    const enriched = messages.map((m) => {
      const sender = users.find((u) => u._id === m.senderId);
      return {
        ...m,
        senderName: sender?.name || 'User',
        senderRole: sender?.role || 'student',
      };
    });

    res.json({ messages: enriched });
  } catch (err) {
    console.error('Get messages error:', err);
    res.status(500).json({ error: 'Failed to load messages.' });
  }
});

router.post(
  '/:orderId',
  requireAuth,
  uploadMiddleware.single('attachment'),
  async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.authUser!;
      const order = await store.findOrderById(req.params.orderId);
      if (!order) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }

      const isParticipant =
        user.role === 'admin' || order.studentId === user._id || order.writerId === user._id;
      if (!isParticipant) {
        res.status(403).json({ error: 'You cannot send messages on this order.' });
        return;
      }

      const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
      let attachment: FileAttachment | null = null;
      if (req.file) {
        attachment = await saveUploadedFile(req.file, user._id, order._id);
      }

      if (!content && !attachment) {
        res.status(400).json({ error: 'Message text or file attachment is required.' });
        return;
      }

      const receiverId =
        user._id === order.studentId
          ? order.writerId
          : user._id === order.writerId
          ? order.studentId
          : order.studentId;

      const created = await store.createMessage({
        orderId: order._id,
        senderId: user._id,
        receiverId,
        content,
        attachment,
        readBy: [user._id],
      });

      const payload = {
        ...created,
        senderName: user.name,
        senderRole: user.role,
      };

      emitToOrder(order._id, 'chat:message', payload);

      if (receiverId && receiverId !== user._id) {
        const notif = await store.createNotification({
          userId: receiverId,
          type: 'new_message',
          title: `New message on ${order.orderCode}`,
          message: content
            ? `${user.name}: ${content.slice(0, 90)}`
            : `${user.name} shared a file: ${attachment?.originalName}`,
          link: `/messages?order=${order._id}`,
          orderId: order._id,
          isRead: false,
        });
        emitToUser(receiverId, 'notification:new', notif);
        emitToUser(receiverId, 'chat:message', payload);
      }

      res.status(201).json({ message: payload });
    } catch (err: any) {
      console.error('Send message error:', err);
      res.status(400).json({ error: err?.message || 'Failed to send message.' });
    }
  }
);

router.post('/:orderId/read', requireAuth, async (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const order = await store.findOrderById(req.params.orderId);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  const isParticipant =
    user.role === 'admin' || order.studentId === user._id || order.writerId === user._id;
  if (!isParticipant) {
    res.status(403).json({ error: 'Access denied.' });
    return;
  }
  await store.markOrderMessagesRead(order._id, user._id);
  res.json({ ok: true });
});

export default router;
