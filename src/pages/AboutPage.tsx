import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../components/PublicLayout.tsx';
import { apiFetch } from '../lib/api.ts';

export function AboutPage() {
  const [stats, setStats] = useState<{
    verifiedWriters: number;
    completedOrders: number;
    totalOrders: number;
    subjectsCovered: number;
  } | null>(null);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    apiFetch<any>('/api/public/stats').then(setStats).catch(() => {});
  }, []);

  return (
    <PublicLayout>
      <section className="py-14 lg:py-20 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-semibold text-blue-700">About Assignment Connect</p>
              <h1 className="font-display mt-2 text-3xl sm:text-4xl font-bold text-slate-950 tracking-tight text-balance">
                Built for clarity, accountability, and real-time academic mentorship
              </h1>
              <p className="mt-5 text-base text-slate-600 leading-relaxed">
                Assignment Connect was created to replace scattered email threads and unverified
                forums with a single workspace where students and verified academic specialists work
                together transparently.
              </p>
              <p className="mt-4 text-base text-slate-600 leading-relaxed">
                Every request receives a trackable order identifier, structured milestones across
                nine clear statuses, direct file collaboration, and administrator oversight for
                specialist verification and dispute resolution.
              </p>

              <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 gap-6 pt-6 border-t border-slate-200">
                <div>
                  <div className="text-2xl font-display font-bold text-slate-950 tabular-nums">
                    {stats ? stats.verifiedWriters : '—'}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Verified Specialists</div>
                </div>
                <div>
                  <div className="text-2xl font-display font-bold text-slate-950 tabular-nums">
                    {stats ? stats.totalOrders : '—'}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Submitted Orders</div>
                </div>
                <div>
                  <div className="text-2xl font-display font-bold text-slate-950 tabular-nums">
                    {stats ? stats.subjectsCovered : '—'}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Disciplines Covered</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                {!imgError ? (
                  <img
                    src="/src/assets/images/about_editorial_desk_1795707240438.jpg"
                    alt="Organized academic research desk with notebooks and laptop"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-8 bg-slate-50 text-slate-500 text-sm">
                    Academic Research Desk
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 bg-slate-50/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold text-slate-950">Core Platform Principles</h2>
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="font-display text-base font-semibold text-slate-950">
                01. Verified Credentials
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Platform administrators review specialist applications, subject qualifications, and
                academic backgrounds before granting verified status.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="font-display text-base font-semibold text-slate-950">
                02. Exclusive Order Locking
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                When a specialist accepts an order, server-side atomic locking ensures no second
                writer can claim the same assignment simultaneously.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="font-display text-base font-semibold text-slate-950">
                03. Transparent Governance
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Every status change, deliverable upload, revision note, and dispute resolution is
                recorded in an immutable order activity timeline.
              </p>
            </div>
          </div>

          <div className="mt-10 flex items-center gap-4">
            <Link
              to="/register"
              className="px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 transition-colors"
            >
              Join Assignment Connect
            </Link>
            <Link
              to="/contact"
              className="px-5 py-2.5 rounded-lg text-sm font-semibold text-slate-700 border border-slate-300 bg-white hover:bg-slate-50 transition-colors"
            >
              Get in Touch
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
