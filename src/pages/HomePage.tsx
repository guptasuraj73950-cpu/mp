import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpenCheck, CheckCircle2, FileText, MessageSquare, ShieldCheck, Star } from 'lucide-react';
import { motion } from 'motion/react';
import { PublicLayout } from '../components/PublicLayout.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { apiFetch } from '../lib/api.ts';

interface PublicStats {
  verifiedWriters: number;
  completedOrders: number;
  availableOrders: number;
  totalOrders: number;
  subjectsCovered: number;
  averageRating: number;
  reviewCount: number;
  featuredReviews: {
    _id: string;
    rating: number;
    comment: string;
    createdAt: string;
    studentName: string;
    studentAvatar: string;
    writerName: string;
    subject: string;
  }[];
}

interface PublicWriter {
  _id: string;
  name: string;
  avatarUrl: string;
  headline: string;
  bio: string;
  subjects: string[];
  education: string;
  yearsExperience: number;
  isVerified: boolean;
  ratingAverage: number;
  reviewCount: number;
  completedOrdersCount: number;
}

export function HomePage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [writers, setWriters] = useState<PublicWriter[]>([]);
  const [heroImgError, setHeroImgError] = useState(false);

  useEffect(() => {
    apiFetch<PublicStats>('/api/public/stats').then(setStats).catch(() => {});
    apiFetch<{ writers: PublicWriter[] }>('/api/profiles/writers')
      .then((d) => setWriters((d.writers || []).filter((w) => w.isVerified).slice(0, 3)))
      .catch(() => {});
  }, []);

  return (
    <PublicLayout>
      {/* Hero Section: 2-Column Balanced Split */}
      <section className="border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="lg:col-span-6 flex flex-col justify-center"
            >
              <p className="text-sm font-semibold text-purple-700 tracking-wide">
                Structured Academic Collaboration
              </p>
              <h1
                className="font-display mt-3 font-bold tracking-tight text-slate-950 leading-[1.1] text-balance"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
              >
                Direct academic guidance from vetted subject specialists
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Submit your coursework brief, upload source documents, collaborate in real time
                with a qualified specialist, and track every milestone from outline to final review.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to={user ? (user.role === 'student' ? '/orders/new' : '/dashboard') : '/register'}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>
                    {user
                      ? user.role === 'student'
                        ? 'Submit Assignment Request'
                        : 'Open Workspace'
                      : 'Create Free Account'}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/services"
                  className="inline-flex items-center px-5 py-3 rounded-lg text-sm font-semibold text-slate-700 border border-slate-300 hover:border-slate-400 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Services
                </Link>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.08 }}
              className="lg:col-span-6"
            >
              <div className="h-full min-h-[280px] lg:min-h-[380px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                {!heroImgError ? (
                  <img
                    src="/src/assets/images/hero_academic_collaboration_1795707241207.jpg"
                    alt="University students and specialists collaborating in a sunlit modern research library"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-blue-50 via-white to-purple-50 text-center">
                    <BookOpenCheck className="h-10 w-10 text-blue-700 mb-3" />
                    <p className="font-display font-semibold text-slate-900">
                      Assignment Connect Research Lounge
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          </div>

          {/* Full-Width Live Metrics Strip (Fetched from DB) */}
          <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <div className="text-2xl sm:text-3xl font-display font-bold text-slate-950 tabular-nums">
                {stats ? stats.verifiedWriters : '—'}
              </div>
              <div className="mt-1 text-sm text-slate-600">Verified Subject Specialists</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-display font-bold text-slate-950 tabular-nums">
                {stats ? stats.subjectsCovered : '—'}
              </div>
              <div className="mt-1 text-sm text-slate-600">Active Academic Disciplines</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-display font-bold text-slate-950 tabular-nums">
                {stats ? stats.availableOrders : '—'}
              </div>
              <div className="mt-1 text-sm text-slate-600">Open Assignments in Queue</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-display font-bold text-slate-950 tabular-nums">
                {stats && stats.reviewCount > 0 ? `${stats.averageRating} / 5.0` : 'Verified'}
              </div>
              <div className="mt-1 text-sm text-slate-600">
                {stats && stats.reviewCount > 0
                  ? `Average Rating (${stats.reviewCount} reviews)`
                  : 'Peer-Reviewed Quality Standard'}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section className="py-16 lg:py-20 bg-slate-50/70 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight">
              Transparent workflow from request to final approval
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Every order receives a unique tracking ID, exclusive specialist assignment locking, and
              order-scoped messaging with document sharing.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-semibold text-blue-700">
                  01. Submit Brief
                </span>
                <FileText className="h-5 w-5 text-slate-400" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-slate-950">
                Define scope, deadline, and reference files
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Select your subject, citation style, page count, deadline, and estimated budget.
                Attach rubrics or starter drafts securely.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-semibold text-purple-700">
                  02. Specialist Lock
                </span>
                <ShieldCheck className="h-5 w-5 text-slate-400" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-slate-950">
                Single-writer acceptance prevents overlap
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Verified specialists review open briefs and accept orders atomically, locking the
                assignment exclusively to one expert.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-semibold text-blue-700">
                  03. Collaborate & Review
                </span>
                <MessageSquare className="h-5 w-5 text-slate-400" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-slate-950">
                Real-time chat, revisions, and feedback
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Exchange files and messages live inside your order room. Request revisions if needed,
                then approve and rate the support delivered.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Verified Specialists Showcase (Fetched from DB) */}
      <section className="py-16 lg:py-20 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight">
                Verified Subject Specialists
              </h2>
              <p className="mt-2 text-base text-slate-600">
                Academic mentors vetted by platform administrators prior to verification.
              </p>
            </div>
            <Link
              to="/register"
              className="text-sm font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              Join as a specialist →
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            {writers.length === 0 ? (
              <div className="md:col-span-3 border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                Verified specialists will appear here as profiles are approved.
              </div>
            ) : (
              writers.map((w) => (
                <div key={w._id} className="border border-slate-200 rounded-xl p-6 bg-white flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-3">
                      {w.avatarUrl ? (
                        <img
                          src={w.avatarUrl}
                          alt={w.name}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-full object-cover border border-slate-200"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 font-display font-bold flex items-center justify-center border border-blue-100">
                          {w.name
                            .split(' ')
                            .map((n) => n[0])
                            .join('')
                            .slice(0, 2)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-display font-semibold text-slate-950 truncate">
                            {w.name}
                          </h3>
                          <CheckCircle2
                            className="h-4 w-4 text-blue-700 shrink-0"
                            aria-label="Verified specialist"
                          />
                        </div>
                        <p className="text-xs text-slate-500 truncate">{w.education || 'Subject Specialist'}</p>
                      </div>
                    </div>

                    <p className="mt-4 text-sm font-medium text-slate-900">{w.headline}</p>
                    <p className="mt-2 text-sm text-slate-600 line-clamp-3 leading-relaxed">
                      {w.bio}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between gap-2">
                    <span className="truncate">{w.subjects.slice(0, 3).join(' · ')}</span>
                    <span className="font-mono tabular-nums font-medium text-slate-700 shrink-0">
                      {w.ratingAverage > 0 ? `${w.ratingAverage} ★` : `${w.yearsExperience} yrs`}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Student Outcomes / Reviews (Fetched from DB) */}
      {stats && stats.featuredReviews.length > 0 && (
        <section className="py-16 lg:py-20 bg-slate-50/70 border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight">
              Recent Student Feedback
            </h2>
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
              {stats.featuredReviews.map((rev) => (
                <div key={rev._id} className="bg-white border border-slate-200 rounded-xl p-6">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>{rev.subject} · Specialist: {rev.writerName}</span>
                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-slate-900 tabular-nums">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {rev.rating}.0
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-slate-700 leading-relaxed">“{rev.comment}”</p>
                  <div className="mt-4 flex items-center gap-2.5 text-xs font-medium text-slate-900">
                    {rev.studentAvatar && (
                      <img
                        src={rev.studentAvatar}
                        alt={rev.studentName}
                        referrerPolicy="no-referrer"
                        className="w-7 h-7 rounded-full object-cover border border-slate-200"
                      />
                    )}
                    <span>{rev.studentName}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Conversion Banner */}
      <section className="py-16 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950">
            Ready to start your next assignment brief?
          </h2>
          <p className="mt-3 text-base text-slate-600 max-w-2xl mx-auto">
            Register as a student to submit structured assignment requests, or apply as a writer to
            collaborate with learners in your field of expertise.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
            <Link
              to={user ? '/dashboard' : '/register'}
              className="px-6 py-3 rounded-lg text-sm font-semibold text-white bg-purple-700 hover:bg-purple-800 transition-colors whitespace-nowrap"
            >
              {user ? 'Go to Dashboard' : 'Get Started'}
            </Link>
            <Link
              to="/contact"
              className="px-6 py-3 rounded-lg text-sm font-semibold text-slate-700 border border-slate-300 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Contact Support
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
