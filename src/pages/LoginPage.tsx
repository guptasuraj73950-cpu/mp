import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { apiFetch } from '../lib/api.ts';

export function LoginPage() {
  const { user, login, claimAdmin } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'admin-claim'>('login');
  const [adminStatus, setAdminStatus] = useState<{ claimed: boolean; passcodeRequired: boolean }>({
    claimed: true,
    passcodeRequired: false,
  });

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminPasscode, setAdminPasscode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      navigate(user.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    apiFetch<{ claimed: boolean; passcodeRequired: boolean }>('/api/auth/admin-status')
      .then(setAdminStatus)
      .catch(() => {});
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const signedIn = await login(email, password);
      navigate(signedIn.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err: any) {
      setError(err?.message || 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await claimAdmin({
        name: adminName,
        email,
        password,
        passcode: adminPasscode,
      });
      navigate('/admin');
    } catch (err: any) {
      setError(err?.message || 'Unable to claim administrator account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <section className="py-14 lg:py-20 bg-slate-50/70 min-h-[calc(100vh-12rem)] flex items-center">
        <div className="max-w-md w-full mx-auto px-4">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
            <h1 className="font-display text-2xl font-bold text-slate-950">
              {mode === 'login' ? 'Sign in to Assignment Connect' : 'Initialize Administrator'}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              {mode === 'login'
                ? 'Access your student, writer, or administrator workspace.'
                : 'Claim the primary administrator account for this workspace.'}
            </p>

            {!adminStatus.claimed && (
              <div className="mt-5 flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setMode('login');
                  }}
                  className={`flex-1 py-2 px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    mode === 'login'
                      ? 'bg-white text-slate-950 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Account Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setMode('admin-claim');
                  }}
                  className={`flex-1 py-2 px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap inline-flex items-center justify-center gap-1.5 ${
                    mode === 'admin-claim'
                      ? 'bg-white text-purple-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>First-Run Admin Setup</span>
                </button>
              </div>
            )}

            {error && (
              <div className="mt-5 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                {error}
              </div>
            )}

            {mode === 'login' ? (
              <form onSubmit={handleLogin} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="login-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@university.edu"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label htmlFor="login-password" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Password
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 rounded-lg text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 transition-colors"
                >
                  {submitting ? 'Signing in...' : 'Sign In'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleAdminClaim} className="mt-6 space-y-4">
                <div className="p-3 rounded-lg bg-purple-50 border border-purple-200 text-xs text-purple-900 leading-relaxed">
                  No administrator account exists yet. Create the initial administrator credentials
                  to unlock writer verification, order assignment, and dispute management.
                </div>

                <div>
                  <label htmlFor="admin-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Administrator Name
                  </label>
                  <input
                    id="admin-name"
                    type="text"
                    required
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    placeholder="Platform Administrator"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600"
                  />
                </div>

                <div>
                  <label htmlFor="admin-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Administrator Email
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@assignmentconnect.org"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600"
                  />
                </div>

                <div>
                  <label htmlFor="admin-password" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Password (minimum 8 characters)
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600"
                  />
                </div>

                {adminStatus.passcodeRequired && (
                  <div>
                    <label htmlFor="admin-passcode" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Setup Passcode
                    </label>
                    <input
                      id="admin-passcode"
                      type="password"
                      required
                      value={adminPasscode}
                      onChange={(e) => setAdminPasscode(e.target.value)}
                      placeholder="Configured ADMIN_BOOTSTRAP_PASSCODE"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 rounded-lg text-sm font-semibold text-white bg-purple-700 hover:bg-purple-800 disabled:opacity-60 transition-colors"
                >
                  {submitting ? 'Initializing...' : 'Claim Administrator Account'}
                </button>
              </form>
            )}

            <div className="mt-6 pt-5 border-t border-slate-200 text-center text-sm text-slate-600">
              New to Assignment Connect?{' '}
              <Link to="/register" className="font-semibold text-blue-700 hover:text-blue-800">
                Create an account
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
