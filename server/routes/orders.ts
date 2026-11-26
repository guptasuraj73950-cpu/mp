import fs from 'fs';
import { Router } from 'express';
import { type AuthenticatedRequest, requireAuth, requireRole } from '../middleware/auth.ts';
import { store } from '../services/store.ts';
import { resolveSafeUploadPath, saveUploadedFile, uploadMiddleware } from '../services/upload.ts';
import { emitToOrder, emitToUser } from '../socket.ts';
import type { FileAttachment, OrderRecord, OrderStatus } from '../types.ts';

const router = Router();

async function enrichOrder(order: OrderRecord) {
  const [student, writer, activities, review, disputes] = await Promise.all([
    store.findUserById(order.studentId),
    order.writerId ? store.findUserById(order.writerId) : Promise.resolve(null),
    store.listOrderActivities(order._id),
    store.findReviewByOrder(order._id),
    store.listDisputes(),
  ]);

  const writerProfile = order.writerId ? await store.getWriterProfile(order.writerId) : null;
  const studentProfile = await store.getStudentProfile(order.studentId);
  const orderDisputes = disputes.filter((d) => d.orderId === order._id);

  return {
    ...order,
    student: student
      ? {
          _id: student._id,
          name: student.name,
          email: student.email,
          avatarUrl: student.avatarUrl || '',
          university: studentProfile?.university || '',
          degreeLevel: studentProfile?.degreeLevel || '',
        }
      : null,
    writer: writer
      ? {
          _id: writer._id,
          name: writer.name,
          email: writer.email,
          avatarUrl: writer.avatarUrl || '',
          headline: writerProfile?.headline || '',
          isVerified: writerProfile?.isVerified || false,
          ratingAverage: writerProfile?.ratingAverage || 0,
        }
      : null,
    activities,
    review,
    disputes: orderDisputes,
  };
}

function canViewOrder(userId: string, role: string, order: OrderRecord): boolean {
  if (role === 'admin') return true;
  if (order.studentId === userId) return true;
  if (order.writerId === userId) return true;
  if (role === 'writer' && (order.status === 'Available' || order.status === 'Pending') && !order.writerId) {
    return true;
  }
  return false;
}

router.get('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.authUser!;
    const scope = typeof req.query.scope === 'string' ? req.query.scope : 'all';
    const statusFilter = typeof req.query.status === 'string' ? req.query.status : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    let orders = await store.listOrders();

    if (user.role === 'student') {
      orders = orders.filter((o) => o.studentId === user._id);
    } else if (user.role === 'writer') {
      if (scope === 'available') {
        orders = orders.filter(
          (o) =>
            (o.status === 'Available' || o.status === 'Pending') &&
            !o.writerId &&
            !o.rejectedByWriters.includes(user._id)
        );
      } else if (scope === 'mine') {
        orders = orders.filter((o) => o.writerId === user._id);
      } else {
        orders = orders.filter(
          (o) =>
            o.writerId === user._id ||
            ((o.status === 'Available' || o.status === 'Pending') &&
              !o.writerId &&
              !o.rejectedByWriters.includes(user._id))
        );
      }
    }

    if (statusFilter && statusFilter !== 'All') {
      orders = orders.filter((o) => o.status === statusFilter);
    }

    if (q) {
      orders = orders.filter(
        (o) =>
          o.orderCode.toLowerCase().includes(q) ||
          o.subject.toLowerCase().includes(q) ||
          o.topic.toLowerCase().includes(q)
      );
    }

    const users = await store.listUsers();
    const summaries = orders.map((o) => {
      const student = users.find((u) => u._id === o.studentId);
      const writer = o.writerId ? users.find((u) => u._id === o.writerId) : null;
      return {
        ...o,
        studentName: student?.name || 'Student',
        writerName: writer?.name || null,
      };
    });

    res.json({ orders: summaries });
  } catch (err) {
    console.error('List orders error:', err);
    res.status(500).json({ error: 'Failed to load orders.' });
  }
});

router.post(
  '/',
  requireAuth,
  requireRole('student'),
  uploadMiddleware.array('files', 5),
  async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.authUser!;
      const { subject, topic, description, academicLevel, citationStyle, pageCount, deadline, budget, initialStatus } =
        req.body || {};

      if (typeof subject !== 'string' || !subject.trim()) {
        res.status(400).json({ error: 'Subject is required.' });
        return;
      }
      if (typeof topic !== 'string' || topic.trim().length < 4) {
        res.status(400).json({ error: 'Topic must be at least 4 characters.' });
        return;
      }
      if (typeof description !== 'string' || description.trim().length < 15) {
        res.status(400).json({ error: 'Please provide detailed assignment instructions (at least 15 characters).' });
        return;
      }
      if (typeof deadline !== 'string' || Number.isNaN(Date.parse(deadline))) {
        res.status(400).json({ error: 'Please select a valid deadline.' });
        return;
      }

      const parsedBudget = Number(budget);
      if (!Number.isFinite(parsedBudget) || parsedBudget < 10 || parsedBudget > 10000) {
        res.status(400).json({ error: 'Please specify an estimated budget between 10 and 10,000.' });
        return;
      }

      const parsedPages = Math.max(1, Math.min(200, Number(pageCount) || 1));
      const orderCode = await store.generateUniqueOrderCode();
      const status: OrderStatus = initialStatus === 'Pending' ? 'Pending' : 'Available';

      const created = await store.createOrder({
        orderCode,
        studentId: user._id,
        writerId: null,
        subject: subject.trim(),
        topic: topic.trim(),
        description: description.trim(),
        academicLevel: typeof academicLevel === 'string' && academicLevel ? academicLevel : 'Undergraduate',
        citationStyle: typeof citationStyle === 'string' && citationStyle ? citationStyle : 'APA 7th',
        pageCount: parsedPages,
        deadline: new Date(deadline).toISOString(),
        budget: parsedBudget,
        status,
        attachments: [],
        deliverables: [],
        rejectedByWriters: [],
        revisionNotes: '',
        acceptedAt: null,
        submittedAt: null,
        completedAt: null,
      });

      const uploadedFiles = (req.files as Express.Multer.File[]) || [];
      const attachments: FileAttachment[] = [];
      for (const f of uploadedFiles) {
        attachments.push(await saveUploadedFile(f, user._id, created._id));
      }

      const finalOrder =
        attachments.length > 0
          ? (await store.updateOrder(created._id, { attachments })) || created
          : created;

      await store.createOrderActivity({
        orderId: finalOrder._id,
        actorId: user._id,
        actorName: user.name,
        actorRole: user.role,
        action: 'Order Submitted',
        fromStatus: null,
        toStatus: status,
        details: `Created request ${finalOrder.orderCode} for ${finalOrder.subject} (${attachments.length} attachment${
          attachments.length === 1 ? '' : 's'
        }).`,
      });

      res.status(201).json({ order: await enrichOrder(finalOrder) });
    } catch (err: any) {
      console.error('Create order error:', err);
      res.status(400).json({ error: err?.message || 'Failed to create order.' });
    }
  }
);

router.get('/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.authUser!;
    const order = await store.findOrderById(req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if (!canViewOrder(user._id, user.role, order)) {
      res.status(403).json({ error: 'Access denied for this order.' });
      return;
    }
    res.json({ order: await enrichOrder(order) });
  } catch (err) {
    console.error('Get order error:', err);
    res.status(500).json({ error: 'Failed to load order details.' });
  }
});

router.post('/:id/accept', requireAuth, requireRole('writer'), async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.authUser!;
    const existing = await store.findOrderById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const updated = await store.atomicAcceptOrder(req.params.id, user._id);
    if (!updated) {
      res.status(409).json({ error: 'This order has already been accepted by another specialist or is no longer open.' });
      return;
    }

    await store.createOrderActivity({
      orderId: updated._id,
      actorId: user._id,
      actorName: user.name,
      actorRole: 'writer',
      action: 'Order Accepted',
      fromStatus: existing.status,
      toStatus: 'Accepted',
      details: `${user.name} accepted the assignment request.`,
    });

    const notif = await store.createNotification({
      userId: updated.studentId,
      type: 'writer_assigned',
      title: `Specialist assigned to ${updated.orderCode}`,
      message: `${user.name} accepted your ${updated.subject} order "${updated.topic}".`,
      link: `/orders/${updated._id}`,
      orderId: updated._id,
      isRead: false,
    });

    emitToUser(updated.studentId, 'notification:new', notif);
    emitToOrder(updated._id, 'order:updated', { orderId: updated._id, status: updated.status });

    res.json({ order: await enrichOrder(updated) });
  } catch (err) {
    console.error('Accept order error:', err);
    res.status(500).json({ error: 'Failed to accept order.' });
  }
});

router.post('/:id/reject', requireAuth, requireRole('writer'), async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.authUser!;
    const order = await store.findOrderById(req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if (order.writerId && order.writerId !== user._id) {
      res.status(403).json({ error: 'You are not assigned to this order.' });
      return;
    }

    if (order.writerId === user._id && (order.status === 'Accepted' || order.status === 'In Progress')) {
      // Writer releasing an accepted order back to Available pool
      const rejected = Array.from(new Set([...order.rejectedByWriters, user._id]));
      const updated = await store.updateOrder(order._id, {
        writerId: null,
        status: 'Available',
        acceptedAt: null,
        rejectedByWriters: rejected,
      });

      await store.createOrderActivity({
        orderId: order._id,
        actorId: user._id,
        actorName: user.name,
        actorRole: 'writer',
        action: 'Order Released',
        fromStatus: order.status,
        toStatus: 'Available',
        details: `${user.name} released the order back to the available specialist pool.`,
      });

      const notif = await store.createNotification({
        userId: order.studentId,
        type: 'order_status',
        title: `Order ${order.orderCode} returned to pool`,
        message: `Specialist released "${order.topic}" back to available specialists.`,
        link: `/orders/${order._id}`,
        orderId: order._id,
        isRead: false,
      });
      emitToUser(order.studentId, 'notification:new', notif);
      emitToOrder(order._id, 'order:updated', { orderId: order._id, status: 'Available' });
      res.json({ order: await enrichOrder(updated!) });
      return;
    }

    const rejected = Array.from(new Set([...order.rejectedByWriters, user._id]));
    const updated = await store.updateOrder(order._id, { rejectedByWriters: rejected });
    res.json({ order: await enrichOrder(updated!) });
  } catch (err) {
    console.error('Reject order error:', err);
    res.status(500).json({ error: 'Failed to decline order.' });
  }
});

router.patch(
  '/:id/status',
  requireAuth,
  uploadMiddleware.array('deliverables', 5),
  async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.authUser!;
      const order = await store.findOrderById(req.params.id);
      if (!order) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }

      const nextStatus = req.body?.status as OrderStatus;
      if (!store.isValidOrderStatus(nextStatus)) {
        res.status(400).json({ error: 'Invalid order status.' });
        return;
      }

      const uploadedDeliverables = (req.files as Express.Multer.File[]) || [];
      let newDeliverables: FileAttachment[] = [];
      for (const f of uploadedDeliverables) {
        newDeliverables.push(await saveUploadedFile(f, user._id, order._id));
      }

      // Enforce role-based status transition rules
      if (user.role === 'writer') {
        if (order.writerId !== user._id) {
          res.status(403).json({ error: 'Only the assigned writer can update this order.' });
          return;
        }
        const allowedForWriter: Record<string, OrderStatus[]> = {
          Accepted: ['In Progress', 'Submitted for Review'],
          'In Progress': ['Submitted for Review'],
          'Revision Requested': ['In Progress', 'Submitted for Review'],
        };
        if (!(allowedForWriter[order.status] || []).includes(nextStatus)) {
          res.status(400).json({
            error: `Writer cannot transition order from ${order.status} to ${nextStatus}.`,
          });
          return;
        }
        if (
          nextStatus === 'Submitted for Review' &&
          order.deliverables.length === 0 &&
          newDeliverables.length === 0
        ) {
          res.status(400).json({
            error: 'Please upload at least one completed academic-support document before submitting for review.',
          });
          return;
        }
      } else if (user.role === 'student') {
        if (order.studentId !== user._id) {
          res.status(403).json({ error: 'Only the order owner can perform this action.' });
          return;
        }
        const allowedForStudent: Record<string, OrderStatus[]> = {
          Pending: ['Cancelled', 'Available'],
          Available: ['Cancelled'],
          'Submitted for Review': ['Completed'],
        };
        if (!(allowedForStudent[order.status] || []).includes(nextStatus)) {
          res.status(400).json({
            error: `Student cannot transition order from ${order.status} to ${nextStatus}.`,
          });
          return;
        }
      }

      const patch: Partial<OrderRecord> = {
        status: nextStatus,
        deliverables: [...order.deliverables, ...newDeliverables],
      };
      if (nextStatus === 'Submitted for Review') {
        patch.submittedAt = new Date().toISOString();
      }
      if (nextStatus === 'Completed') {
        patch.completedAt = new Date().toISOString();
      }

      const updated = await store.updateOrder(order._id, patch);

      if (nextStatus === 'Completed' && order.writerId) {
        await store.recalculateWriterStats(order.writerId);
      }

      await store.createOrderActivity({
        orderId: order._id,
        actorId: user._id,
        actorName: user.name,
        actorRole: user.role,
        action: `Status Changed to ${nextStatus}`,
        fromStatus: order.status,
        toStatus: nextStatus,
        details:
          newDeliverables.length > 0
            ? `Uploaded ${newDeliverables.length} support deliverable(s) and updated status to ${nextStatus}.`
            : `Updated order status from ${order.status} to ${nextStatus}.`,
      });

      const notifyTarget = user._id === order.studentId ? order.writerId : order.studentId;
      if (notifyTarget) {
        const notif = await store.createNotification({
          userId: notifyTarget,
          type: 'order_status',
          title: `${order.orderCode} is now ${nextStatus}`,
          message: `${user.name} updated "${order.topic}" to ${nextStatus}.`,
          link: `/orders/${order._id}`,
          orderId: order._id,
          isRead: false,
        });
        emitToUser(notifyTarget, 'notification:new', notif);
      }
      emitToOrder(order._id, 'order:updated', { orderId: order._id, status: nextStatus });

      res.json({ order: await enrichOrder(updated!) });
    } catch (err: any) {
      console.error('Update status error:', err);
      res.status(400).json({ error: err?.message || 'Failed to update order status.' });
    }
  }
);

router.post('/:id/revision', requireAuth, requireRole('student'), async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.authUser!;
    const order = await store.findOrderById(req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if (order.studentId !== user._id) {
      res.status(403).json({ error: 'Only the student who created this order can request revisions.' });
      return;
    }
    if (order.status !== 'Submitted for Review') {
      res.status(400).json({ error: 'Revisions can only be requested when the order is Submitted for Review.' });
      return;
    }

    const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim() : '';
    if (notes.length < 5) {
      res.status(400).json({ error: 'Please explain the requested revisions (at least 5 characters).' });
      return;
    }

    const updated = await store.updateOrder(order._id, {
      status: 'Revision Requested',
      revisionNotes: notes,
    });

    await store.createOrderActivity({
      orderId: order._id,
      actorId: user._id,
      actorName: user.name,
      actorRole: 'student',
      action: 'Revision Requested',
      fromStatus: order.status,
      toStatus: 'Revision Requested',
      details: notes,
    });

    if (order.writerId) {
      const notif = await store.createNotification({
        userId: order.writerId,
        type: 'revision_requested',
        title: `Revision requested on ${order.orderCode}`,
        message: notes,
        link: `/orders/${order._id}`,
        orderId: order._id,
        isRead: false,
      });
      emitToUser(order.writerId, 'notification:new', notif);
    }
    emitToOrder(order._id, 'order:updated', { orderId: order._id, status: 'Revision Requested' });

    res.json({ order: await enrichOrder(updated!) });
  } catch (err) {
    console.error('Revision request error:', err);
    res.status(500).json({ error: 'Failed to submit revision request.' });
  }
});

router.post('/:id/review', requireAuth, requireRole('student'), async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.authUser!;
    const order = await store.findOrderById(req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if (order.studentId !== user._id) {
      res.status(403).json({ error: 'Only the order student can leave a review.' });
      return;
    }
    if (order.status !== 'Completed') {
      res.status(400).json({ error: 'Reviews can only be submitted after the order is Completed.' });
      return;
    }
    if (!order.writerId) {
      res.status(400).json({ error: 'This order does not have an assigned specialist.' });
      return;
    }

    const existing = await store.findReviewByOrder(order._id);
    if (existing) {
      res.status(409).json({ error: 'A review has already been submitted for this order.' });
      return;
    }

    const rating = Number(req.body?.rating);
    const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : '';
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Rating must be between 1 and 5.' });
      return;
    }
    if (comment.length < 5) {
      res.status(400).json({ error: 'Please write a short review comment (at least 5 characters).' });
      return;
    }

    await store.createReview({
      orderId: order._id,
      studentId: user._id,
      writerId: order.writerId,
      rating,
      comment,
      isVisible: true,
    });

    await store.recalculateWriterStats(order.writerId);

    await store.createOrderActivity({
      orderId: order._id,
      actorId: user._id,
      actorName: user.name,
      actorRole: 'student',
      action: 'Review Submitted',
      fromStatus: order.status,
      toStatus: order.status,
      details: `Rated ${rating}/5 stars.`,
    });

    const notif = await store.createNotification({
      userId: order.writerId,
      type: 'review_received',
      title: `New ${rating}-star review on ${order.orderCode}`,
      message: comment,
      link: `/orders/${order._id}`,
      orderId: order._id,
      isRead: false,
    });
    emitToUser(order.writerId, 'notification:new', notif);

    res.status(201).json({ order: await enrichOrder(order) });
  } catch (err) {
    console.error('Create review error:', err);
    res.status(500).json({ error: 'Failed to submit review.' });
  }
});

router.post('/:id/dispute', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.authUser!;
    const order = await store.findOrderById(req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if (order.studentId !== user._id && order.writerId !== user._id) {
      res.status(403).json({ error: 'Only order participants can open a dispute.' });
      return;
    }

    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
    const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    if (reason.length < 3 || description.length < 10) {
      res.status(400).json({ error: 'Please provide a dispute reason and detailed description (10+ characters).' });
      return;
    }

    const againstUserId = user._id === order.studentId ? order.writerId : order.studentId;
    await store.createDispute({
      orderId: order._id,
      raisedBy: user._id,
      againstUserId,
      reason,
      description,
      status: 'Open',
      adminResolutionNotes: '',
      resolvedBy: null,
      resolvedAt: null,
    });

    const prevStatus = order.status;
    const updated = await store.updateOrder(order._id, { status: 'Disputed' });

    await store.createOrderActivity({
      orderId: order._id,
      actorId: user._id,
      actorName: user.name,
      actorRole: user.role,
      action: 'Dispute Opened',
      fromStatus: prevStatus,
      toStatus: 'Disputed',
      details: `${reason}: ${description}`,
    });

    if (againstUserId) {
      const notif = await store.createNotification({
        userId: againstUserId,
        type: 'dispute_update',
        title: `Dispute opened on ${order.orderCode}`,
        message: `${user.name} raised a dispute: ${reason}`,
        link: `/orders/${order._id}`,
        orderId: order._id,
        isRead: false,
      });
      emitToUser(againstUserId, 'notification:new', notif);
    }
    emitToOrder(order._id, 'order:updated', { orderId: order._id, status: 'Disputed' });

    res.status(201).json({ order: await enrichOrder(updated!) });
  } catch (err) {
    console.error('Create dispute error:', err);
    res.status(500).json({ error: 'Failed to open dispute.' });
  }
});

router.get('/:id/files/:fileId', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.authUser!;
    const order = await store.findOrderById(req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if (!canViewOrder(user._id, user.role, order)) {
      res.status(403).json({ error: 'Access denied for this file.' });
      return;
    }

    const messages = await store.listMessagesByOrder(order._id);
    const chatAttachments = messages
      .map((m) => m.attachment)
      .filter((a): a is FileAttachment => Boolean(a));

    const allFiles = [...order.attachments, ...order.deliverables, ...chatAttachments];
    const file = allFiles.find((f) => f.fileId === req.params.fileId);
    if (!file) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }

    if (file.storage === 'cloudinary' && file.url.startsWith('https://')) {
      res.redirect(file.url);
      return;
    }

    const safePath = file.storedName ? resolveSafeUploadPath(file.storedName) : null;
    if (!safePath || !fs.existsSync(safePath)) {
      res.status(404).json({ error: 'File no longer exists on server.' });
      return;
    }

    res.download(safePath, file.originalName);
  } catch (err) {
    console.error('File download error:', err);
    res.status(500).json({ error: 'Failed to download file.' });
  }
});

export default router;
