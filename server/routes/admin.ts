import { Router } from 'express';
import { type AuthenticatedRequest, requireAuth, requireRole, sanitizeUser } from '../middleware/auth.ts';
import { store } from '../services/store.ts';
import { emitToOrder, emitToUser } from '../socket.ts';
import { DISPUTE_STATUSES, type DisputeStatus, type OrderStatus } from '../types.ts';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/overview', async (_req, res) => {
  try {
    const [users, studentProfiles, writerProfiles, orders, disputes, reviews, inquiries] =
      await Promise.all([
        store.listUsers(),
        Promise.resolve([]),
        store.listWriterProfiles(),
        store.listOrders(),
        store.listDisputes(),
        store.listReviews(),
        store.listContactInquiries(),
      ]);

    void studentProfiles;

    const students = users.filter((u) => u.role === 'student');
    const writers = users.filter((u) => u.role === 'writer');
    const verifiedWriters = writerProfiles.filter((w) => w.isVerified).length;
    const pendingWriters = writerProfiles.filter((w) => w.verificationStatus === 'pending').length;

    const statusCounts: Record<string, number> = {
      Pending: 0,
      Available: 0,
      Accepted: 0,
      'In Progress': 0,
      'Submitted for Review': 0,
      'Revision Requested': 0,
      Completed: 0,
      Cancelled: 0,
      Disputed: 0,
    };
    for (const o of orders) {
      statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
    }

    const openDisputes = disputes.filter(
      (d) => d.status === 'Open' || d.status === 'Under Review'
    ).length;

    res.json({
      stats: {
        totalUsers: users.length,
        totalStudents: students.length,
        totalWriters: writers.length,
        verifiedWriters,
        pendingWriters,
        totalOrders: orders.length,
        statusCounts,
        openDisputes,
        totalDisputes: disputes.length,
        totalReviews: reviews.length,
        newInquiries: inquiries.filter((i) => i.status === 'New').length,
      },
    });
  } catch (err) {
    console.error('Admin overview error:', err);
    res.status(500).json({ error: 'Failed to load platform statistics.' });
  }
});

router.get('/users', async (_req, res) => {
  try {
    const [users, writerProfiles] = await Promise.all([
      store.listUsers(),
      store.listWriterProfiles(),
    ]);

    const enriched = await Promise.all(
      users.map(async (u) => {
        const studentProfile = u.role === 'student' ? await store.getStudentProfile(u._id) : null;
        const writerProfile =
          u.role === 'writer' ? writerProfiles.find((w) => w.userId === u._id) || null : null;
        return {
          ...sanitizeUser(u),
          isSample: Boolean(u.isSample),
          studentProfile,
          writerProfile,
        };
      })
    );

    res.json({ users: enriched });
  } catch (err) {
    console.error('Admin users error:', err);
    res.status(500).json({ error: 'Failed to load users.' });
  }
});

router.patch('/users/:id/status', async (req: AuthenticatedRequest, res) => {
  try {
    if (req.params.id === req.authUser!._id) {
      res.status(400).json({ error: 'You cannot deactivate your own administrator account.' });
      return;
    }
    const isActive = Boolean(req.body?.isActive);
    const updated = await store.updateUser(req.params.id, { isActive });
    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    console.error('Admin user status error:', err);
    res.status(500).json({ error: 'Failed to update user status.' });
  }
});

router.patch('/writers/:userId/verify', async (req, res) => {
  try {
    const user = await store.findUserById(req.params.userId);
    if (!user || user.role !== 'writer') {
      res.status(404).json({ error: 'Writer account not found.' });
      return;
    }

    const status = req.body?.status;
    if (status !== 'verified' && status !== 'rejected' && status !== 'pending') {
      res.status(400).json({ error: 'Verification status must be verified, rejected, or pending.' });
      return;
    }
    const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim() : '';

    const profile = await store.upsertWriterProfile(user._id, {
      isVerified: status === 'verified',
      verificationStatus: status,
      verificationNotes: notes,
    });

    const notif = await store.createNotification({
      userId: user._id,
      type: 'verification',
      title:
        status === 'verified'
          ? 'Your specialist profile is verified'
          : status === 'rejected'
          ? 'Verification review requires updates'
          : 'Verification status updated',
      message: notes || `Account verification status is now ${status}.`,
      link: '/profile',
      isRead: false,
    });
    emitToUser(user._id, 'notification:new', notif);

    res.json({ profile });
  } catch (err) {
    console.error('Admin verify writer error:', err);
    res.status(500).json({ error: 'Failed to update writer verification.' });
  }
});

router.post('/orders/:id/assign', async (req: AuthenticatedRequest, res) => {
  try {
    const admin = req.authUser!;
    const order = await store.findOrderById(req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const writerId = typeof req.body?.writerId === 'string' ? req.body.writerId : '';
    const writer = await store.findUserById(writerId);
    if (!writer || writer.role !== 'writer' || !writer.isActive) {
      res.status(400).json({ error: 'Please select an active writer account.' });
      return;
    }

    const nextStatus: OrderStatus =
      order.status === 'Pending' || order.status === 'Available' ? 'Accepted' : order.status;

    const updated = await store.updateOrder(order._id, {
      writerId: writer._id,
      status: nextStatus,
      acceptedAt: order.acceptedAt || new Date().toISOString(),
    });

    await store.createOrderActivity({
      orderId: order._id,
      actorId: admin._id,
      actorName: admin.name,
      actorRole: 'admin',
      action: 'Writer Assigned by Admin',
      fromStatus: order.status,
      toStatus: nextStatus,
      details: `Assigned specialist ${writer.name} to order ${order.orderCode}.`,
    });

    const studentNotif = await store.createNotification({
      userId: order.studentId,
      type: 'writer_assigned',
      title: `Specialist assigned to ${order.orderCode}`,
      message: `Administrator assigned ${writer.name} to your assignment request.`,
      link: `/orders/${order._id}`,
      orderId: order._id,
      isRead: false,
    });
    const writerNotif = await store.createNotification({
      userId: writer._id,
      type: 'writer_assigned',
      title: `Assigned to order ${order.orderCode}`,
      message: `Administrator assigned you to "${order.topic}" (${order.subject}).`,
      link: `/orders/${order._id}`,
      orderId: order._id,
      isRead: false,
    });

    emitToUser(order.studentId, 'notification:new', studentNotif);
    emitToUser(writer._id, 'notification:new', writerNotif);
    emitToOrder(order._id, 'order:updated', { orderId: order._id, status: nextStatus });

    res.json({ order: updated });
  } catch (err) {
    console.error('Admin assign writer error:', err);
    res.status(500).json({ error: 'Failed to assign writer.' });
  }
});

router.patch('/orders/:id/status', async (req: AuthenticatedRequest, res) => {
  try {
    const admin = req.authUser!;
    const order = await store.findOrderById(req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const status = req.body?.status;
    if (!store.isValidOrderStatus(status)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }

    const patch: any = { status };
    if (status === 'Completed') patch.completedAt = new Date().toISOString();
    if (status === 'Available' || status === 'Pending') {
      if (req.body?.unassignWriter) patch.writerId = null;
    }

    const updated = await store.updateOrder(order._id, patch);

    if (status === 'Completed' && order.writerId) {
      await store.recalculateWriterStats(order.writerId);
    }

    await store.createOrderActivity({
      orderId: order._id,
      actorId: admin._id,
      actorName: admin.name,
      actorRole: 'admin',
      action: `Admin Status Override (${status})`,
      fromStatus: order.status,
      toStatus: status,
      details: `Administrator updated status to ${status}.`,
    });

    emitToOrder(order._id, 'order:updated', { orderId: order._id, status });
    res.json({ order: updated });
  } catch (err) {
    console.error('Admin order status error:', err);
    res.status(500).json({ error: 'Failed to update order status.' });
  }
});

router.get('/disputes', async (_req, res) => {
  try {
    const [disputes, orders, users] = await Promise.all([
      store.listDisputes(),
      store.listOrders(),
      store.listUsers(),
    ]);

    const enriched = disputes.map((d) => {
      const order = orders.find((o) => o._id === d.orderId);
      const raiser = users.find((u) => u._id === d.raisedBy);
      const against = d.againstUserId ? users.find((u) => u._id === d.againstUserId) : null;
      return {
        ...d,
        orderCode: order?.orderCode || 'Unknown',
        orderTopic: order?.topic || 'Order',
        orderStatus: order?.status || 'Disputed',
        raisedByName: raiser?.name || 'User',
        raisedByRole: raiser?.role || 'student',
        againstName: against?.name || 'Unassigned',
      };
    });

    res.json({ disputes: enriched });
  } catch (err) {
    console.error('Admin disputes error:', err);
    res.status(500).json({ error: 'Failed to load disputes.' });
  }
});

router.patch('/disputes/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const admin = req.authUser!;
    const dispute = await store.findDisputeById(req.params.id);
    if (!dispute) {
      res.status(404).json({ error: 'Dispute not found.' });
      return;
    }

    const status = req.body?.status as DisputeStatus;
    if (!DISPUTE_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Invalid dispute status.' });
      return;
    }

    const adminResolutionNotes =
      typeof req.body?.adminResolutionNotes === 'string'
        ? req.body.adminResolutionNotes.trim()
        : '';
    const orderStatusAfter = req.body?.orderStatusAfter;

    const updated = await store.updateDispute(dispute._id, {
      status,
      adminResolutionNotes,
      resolvedBy: status === 'Resolved' || status === 'Dismissed' ? admin._id : null,
      resolvedAt:
        status === 'Resolved' || status === 'Dismissed' ? new Date().toISOString() : null,
    });

    const order = await store.findOrderById(dispute.orderId);
    if (order && typeof orderStatusAfter === 'string' && store.isValidOrderStatus(orderStatusAfter)) {
      await store.updateOrder(order._id, { status: orderStatusAfter });
      await store.createOrderActivity({
        orderId: order._id,
        actorId: admin._id,
        actorName: admin.name,
        actorRole: 'admin',
        action: `Dispute ${status}`,
        fromStatus: order.status,
        toStatus: orderStatusAfter,
        details: adminResolutionNotes || `Dispute marked ${status}.`,
      });
      emitToOrder(order._id, 'order:updated', { orderId: order._id, status: orderStatusAfter });
    }

    const notifyIds = [dispute.raisedBy, dispute.againstUserId].filter(
      (id): id is string => Boolean(id)
    );
    for (const targetId of notifyIds) {
      const notif = await store.createNotification({
        userId: targetId,
        type: 'dispute_update',
        title: `Dispute ${status}`,
        message: adminResolutionNotes || `Your dispute status is now ${status}.`,
        link: `/orders/${dispute.orderId}`,
        orderId: dispute.orderId,
        isRead: false,
      });
      emitToUser(targetId, 'notification:new', notif);
    }

    res.json({ dispute: updated });
  } catch (err) {
    console.error('Admin update dispute error:', err);
    res.status(500).json({ error: 'Failed to update dispute.' });
  }
});

router.get('/reviews', async (_req, res) => {
  try {
    const [reviews, users, orders] = await Promise.all([
      store.listReviews(),
      store.listUsers(),
      store.listOrders(),
    ]);

    const enriched = reviews.map((r) => ({
      ...r,
      studentName: users.find((u) => u._id === r.studentId)?.name || 'Student',
      writerName: users.find((u) => u._id === r.writerId)?.name || 'Specialist',
      orderCode: orders.find((o) => o._id === r.orderId)?.orderCode || 'Order',
    }));

    res.json({ reviews: enriched });
  } catch (err) {
    console.error('Admin reviews error:', err);
    res.status(500).json({ error: 'Failed to load reviews.' });
  }
});

router.patch('/reviews/:id', async (req, res) => {
  try {
    const isVisible = Boolean(req.body?.isVisible);
    const updated = await store.updateReview(req.params.id, { isVisible });
    if (!updated) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    await store.recalculateWriterStats(updated.writerId);
    res.json({ review: updated });
  } catch (err) {
    console.error('Admin toggle review error:', err);
    res.status(500).json({ error: 'Failed to update review visibility.' });
  }
});

router.delete('/reviews/:id', async (req, res) => {
  try {
    const reviews = await store.listReviews();
    const target = reviews.find((r) => r._id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    await store.deleteReview(req.params.id);
    await store.recalculateWriterStats(target.writerId);
    res.json({ ok: true });
  } catch (err) {
    console.error('Admin delete review error:', err);
    res.status(500).json({ error: 'Failed to delete review.' });
  }
});

router.get('/inquiries', async (_req, res) => {
  const inquiries = await store.listContactInquiries();
  res.json({ inquiries });
});

router.patch('/inquiries/:id', async (req, res) => {
  const status = req.body?.status === 'New' ? 'New' : 'Reviewed';
  const updated = await store.updateContactInquiry(req.params.id, status);
  if (!updated) {
    res.status(404).json({ error: 'Inquiry not found.' });
    return;
  }
  res.json({ inquiry: updated });
});

export default router;
