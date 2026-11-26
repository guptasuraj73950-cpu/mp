import { Router } from 'express';
import { type AuthenticatedRequest, requireAuth, sanitizeUser } from '../middleware/auth.ts';
import { store } from '../services/store.ts';

const router = Router();

router.get('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const profile =
    user.role === 'student'
      ? await store.getStudentProfile(user._id)
      : user.role === 'writer'
      ? await store.getWriterProfile(user._id)
      : null;

  res.json({
    user: sanitizeUser(user),
    profile,
  });
});

router.put('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.authUser!;
    const body = req.body || {};

    if (typeof body.name === 'string' && body.name.trim().length >= 2) {
      await store.updateUser(user._id, { name: body.name.trim() });
    }

    let profile: any = null;
    if (user.role === 'student') {
      profile = await store.upsertStudentProfile(user._id, {
        university: typeof body.university === 'string' ? body.university.trim() : '',
        degreeLevel: typeof body.degreeLevel === 'string' ? body.degreeLevel.trim() : 'Undergraduate',
        major: typeof body.major === 'string' ? body.major.trim() : '',
        academicYear: typeof body.academicYear === 'string' ? body.academicYear.trim() : '',
        preferredCitationStyle:
          typeof body.preferredCitationStyle === 'string'
            ? body.preferredCitationStyle.trim()
            : 'APA 7th',
        bio: typeof body.bio === 'string' ? body.bio.trim() : '',
      });
    } else if (user.role === 'writer') {
      const subjects = Array.isArray(body.subjects)
        ? body.subjects.filter((s: unknown) => typeof s === 'string' && s.trim()).map((s: string) => s.trim())
        : [];
      const languages = Array.isArray(body.languages)
        ? body.languages.filter((s: unknown) => typeof s === 'string' && s.trim()).map((s: string) => s.trim())
        : ['English'];

      profile = await store.upsertWriterProfile(user._id, {
        headline: typeof body.headline === 'string' ? body.headline.trim() : '',
        bio: typeof body.bio === 'string' ? body.bio.trim() : '',
        subjects,
        education: typeof body.education === 'string' ? body.education.trim() : '',
        yearsExperience: Math.max(0, Math.min(60, Number(body.yearsExperience) || 0)),
        languages: languages.length > 0 ? languages : ['English'],
      });
    }

    const updatedUser = await store.findUserById(user._id);
    res.json({
      user: updatedUser ? sanitizeUser(updatedUser) : sanitizeUser(user),
      profile,
    });
  } catch (err) {
    console.error('Profile update error:', err);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

router.get('/writers', async (_req, res) => {
  try {
    const users = await store.listUsers();
    const writerUsers = users.filter((u) => u.role === 'writer' && u.isActive);
    const profiles = await store.listWriterProfiles();
    const reviews = await store.listReviews();

    const result = writerUsers
      .map((u) => {
        const prof = profiles.find((p) => p.userId === u._id);
        if (!prof) return null;
        const writerReviews = reviews
          .filter((r) => r.writerId === u._id && r.isVisible)
          .slice(0, 3);
        return {
          _id: u._id,
          name: u.name,
          avatarUrl: u.avatarUrl || '',
          headline: prof.headline,
          bio: prof.bio,
          subjects: prof.subjects,
          education: prof.education,
          yearsExperience: prof.yearsExperience,
          languages: prof.languages,
          isVerified: prof.isVerified,
          verificationStatus: prof.verificationStatus,
          ratingAverage: prof.ratingAverage,
          reviewCount: prof.reviewCount,
          completedOrdersCount: prof.completedOrdersCount,
          recentReviews: writerReviews,
        };
      })
      .filter(Boolean);

    res.json({ writers: result });
  } catch (err) {
    console.error('List writers error:', err);
    res.status(500).json({ error: 'Failed to load specialists.' });
  }
});

export default router;
