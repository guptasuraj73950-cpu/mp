import { Router } from 'express';
import { type AuthenticatedRequest, requireAuth } from '../middleware/auth.ts';
import { store } from '../services/store.ts';

const router = Router();

router.get('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  const notifications = await store.listNotifications(req.authUser!._id);
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  res.json({ notifications, unreadCount });
});

router.patch('/:id/read', requireAuth, async (req: AuthenticatedRequest, res) => {
  await store.markNotificationRead(req.params.id, req.authUser!._id);
  res.json({ ok: true });
});

router.post('/read-all', requireAuth, async (req: AuthenticatedRequest, res) => {
  await store.markAllNotificationsRead(req.authUser!._id);
  res.json({ ok: true });
});

export default router;
