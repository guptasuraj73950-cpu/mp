import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import {
  type AuthenticatedRequest,
  clearAuthCookie,
  requireAuth,
  sanitizeUser,
  setAuthCookie,
  signToken,
} from '../middleware/auth.ts';
import { store } from '../services/store.ts';

const router = Router();

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function timingSafeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, university, degreeLevel, major, headline, subjects, education } =
      req.body || {};

    if (typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ error: 'Please provide your full name (at least 2 characters).' });
      return;
    }
    if (typeof email !== 'string' || !isValidEmail(email.trim())) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }
    if (role !== 'student' && role !== 'writer') {
      res.status(400).json({ error: 'Registration role must be student or writer.' });
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = await store.findUserByEmail(cleanEmail);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await store.createUser({
      name: name.trim(),
      email: cleanEmail,
      passwordHash,
      role,
      avatarUrl: '',
      isActive: true,
      isSample: false,
    });

    let profile: any = null;
    if (role === 'student') {
      profile = await store.upsertStudentProfile(user._id, {
        university: typeof university === 'string' ? university.trim() : '',
        degreeLevel: typeof degreeLevel === 'string' && degreeLevel ? degreeLevel : 'Undergraduate',
        major: typeof major === 'string' ? major.trim() : '',
      });
    } else {
      const subjectList = Array.isArray(subjects)
        ? subjects.filter((s) => typeof s === 'string' && s.trim()).map((s) => s.trim())
        : typeof subjects === 'string'
        ? subjects
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

      profile = await store.upsertWriterProfile(user._id, {
        headline: typeof headline === 'string' ? headline.trim() : 'Academic Subject Specialist',
        education: typeof education === 'string' ? education.trim() : '',
        subjects: subjectList,
        isVerified: false,
        verificationStatus: 'pending',
      });
    }

    const token = signToken(user);
    setAuthCookie(req, res, token);

    res.status(201).json({
      user: sanitizeUser(user),
      profile,
      token,
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Failed to create account.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = await store.findUserByEmail(email.trim().toLowerCase());
    if (!user || !user.passwordHash) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    if (!user.isActive) {
      res.status(403).json({ error: 'This account has been deactivated by an administrator.' });
      return;
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const profile =
      user.role === 'student'
        ? await store.getStudentProfile(user._id)
        : user.role === 'writer'
        ? await store.getWriterProfile(user._id)
        : null;

    const token = signToken(user);
    setAuthCookie(req, res, token);

    res.json({
      user: sanitizeUser(user),
      profile,
      token,
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Failed to sign in.' });
  }
});

router.post('/logout', (req, res) => {
  clearAuthCookie(req, res);
  res.json({ ok: true });
});

router.get('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const profile =
    user.role === 'student'
      ? await store.getStudentProfile(user._id)
      : user.role === 'writer'
      ? await store.getWriterProfile(user._id)
      : null;

  const token = signToken(user);
  res.json({
    user: sanitizeUser(user),
    profile,
    token,
  });
});

router.get('/admin-status', async (_req, res) => {
  const adminCount = await store.countUsers({ role: 'admin' });
  const passcodeRequired = Boolean(
    process.env.ADMIN_BOOTSTRAP_PASSCODE && process.env.ADMIN_BOOTSTRAP_PASSCODE.trim().length > 0
  );
  res.json({
    claimed: adminCount > 0,
    passcodeRequired,
  });
});

router.post('/admin-claim', async (req, res) => {
  try {
    const adminCount = await store.countUsers({ role: 'admin' });
    if (adminCount > 0) {
      res.status(409).json({ error: 'An administrator account has already been claimed.' });
      return;
    }

    const { name, email, password, passcode } = req.body || {};
    const envPasscode = (process.env.ADMIN_BOOTSTRAP_PASSCODE || '').trim();
    if (envPasscode) {
      if (typeof passcode !== 'string' || !timingSafeCompare(passcode.trim(), envPasscode)) {
        res.status(403).json({ error: 'Invalid admin setup passcode.' });
        return;
      }
    }

    if (typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ error: 'Please provide an administrator name.' });
      return;
    }
    if (typeof email !== 'string' || !isValidEmail(email.trim())) {
      res.status(400).json({ error: 'Please enter a valid administrator email.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 8) {
      res.status(400).json({ error: 'Administrator password must be at least 8 characters.' });
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = await store.findUserByEmail(cleanEmail);
    if (existing) {
      res.status(409).json({ error: 'This email is already registered.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const admin = await store.createUser({
      name: name.trim(),
      email: cleanEmail,
      passwordHash,
      role: 'admin',
      avatarUrl: '',
      isActive: true,
      isSample: false,
    });

    const token = signToken(admin);
    setAuthCookie(req, res, token);

    res.status(201).json({
      user: sanitizeUser(admin),
      profile: null,
      token,
    });
  } catch (err) {
    console.error('Admin claim error:', err);
    res.status(500).json({ error: 'Failed to initialize administrator account.' });
  }
});

export default router;
