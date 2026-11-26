import { Router } from 'express';
import { isMongoConnected, store } from '../services/store.ts';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    ok: true,
    databaseMode: isMongoConnected() ? 'mongodb' : 'local-store',
  });
});

router.get('/stats', async (_req, res) => {
  try {
    const [users, writerProfiles, orders, reviews] = await Promise.all([
      store.listUsers(),
      store.listWriterProfiles(),
      store.listOrders(),
      store.listReviews(),
    ]);

    const verifiedWriters = writerProfiles.filter((p) => p.isVerified).length;
    const completedOrders = orders.filter((o) => o.status === 'Completed').length;
    const availableOrders = orders.filter((o) => o.status === 'Available' || o.status === 'Pending').length;
    const visibleReviews = reviews.filter((r) => r.isVisible);
    const averageRating =
      visibleReviews.length > 0
        ? Number(
            (visibleReviews.reduce((acc, r) => acc + r.rating, 0) / visibleReviews.length).toFixed(1)
          )
        : 0;

    const subjectSet = new Set<string>();
    writerProfiles.forEach((p) => p.subjects.forEach((s) => subjectSet.add(s)));
    orders.forEach((o) => subjectSet.add(o.subject));

    const enrichedReviews = visibleReviews.slice(0, 4).map((r) => {
      const student = users.find((u) => u._id === r.studentId);
      const writer = users.find((u) => u._id === r.writerId);
      const order = orders.find((o) => o._id === r.orderId);
      return {
        _id: r._id,
        rating: r.rating,
        comment: r.comment,
        createdAt: r.createdAt,
        studentName: student?.name || 'Student',
        studentAvatar: student?.avatarUrl || '',
        writerName: writer?.name || 'Specialist',
        subject: order?.subject || 'Academic Support',
      };
    });

    res.json({
      verifiedWriters,
      completedOrders,
      availableOrders,
      totalOrders: orders.length,
      subjectsCovered: subjectSet.size,
      averageRating,
      reviewCount: visibleReviews.length,
      featuredReviews: enrichedReviews,
    });
  } catch (err) {
    console.error('Public stats error:', err);
    res.status(500).json({ error: 'Failed to load platform statistics.' });
  }
});

router.post('/contact', async (req, res) => {
  try {
    const { name, email, subject, message } = req.body || {};
    if (typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ error: 'Please provide your name.' });
      return;
    }
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (typeof subject !== 'string' || subject.trim().length < 3) {
      res.status(400).json({ error: 'Please include a subject.' });
      return;
    }
    if (typeof message !== 'string' || message.trim().length < 10) {
      res.status(400).json({ error: 'Message must be at least 10 characters.' });
      return;
    }

    const inquiry = await store.createContactInquiry({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      subject: subject.trim(),
      message: message.trim(),
      status: 'New',
    });

    res.status(201).json({ inquiry });
  } catch (err) {
    console.error('Contact inquiry error:', err);
    res.status(500).json({ error: 'Failed to submit inquiry.' });
  }
});

export default router;
