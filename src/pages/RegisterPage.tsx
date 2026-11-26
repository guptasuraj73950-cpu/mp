import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PublicLayout } from '../components/PublicLayout.tsx';
import { useAuth } from '../context/AuthContext.tsx';

export function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState<'student' | 'writer'>('student');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Student fields
  const [university, setUniversity] = useState('');
  const [degreeLevel, setDegreeLevel] = useState('Undergraduate');
  const [major, setMajor] = useState('');

  // Writer fields
  const [headline, setHeadline] = useState('');
  const [education, setEducation] = useState('');
  const [subjects, setSubjects] = useState('');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      navigate(user.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register({
        role,
        name,
        email,
        password,
        university,
        degreeLevel,
        major,
        headline,
        education,
        subjects,
      });
      navigate('/dashboard');
    } catch (err: any) {
      setError(err?.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <section className="py-12 lg:py-16 bg-slate-50/70 min-h-[calc(100vh-12rem)] flex items-center">
        <div className="max-w-lg w-full mx-auto px-4">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
            <h1 className="font-display text-2xl font-bold text-slate-950">
              Create your Assignment Connect account
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Choose whether you are submitting assignment requests or providing academic support.
            </p>

            {/* Role Toggle */}
            <div className="mt-5 grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setRole('student')}
                className={`py-2.5 px-3 rounded-md text-sm font-semibold transition-colors ${
                  role === 'student'
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Student Account
              </button>
              <button
                type="button"
                onClick={() => setRole('writer')}
                className={`py-2.5 px-3 rounded-md text-sm font-semibold transition-colors ${
                  role === 'writer'
                    ? 'bg-white text-purple-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Subject Specialist
              </button>
            </div>

            {error && (
              <div className="mt-5 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="reg-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Full Name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Email Address
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@university.edu"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label htmlFor="reg-password" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Password (minimum 6 characters)
                </label>
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a password"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              {role === 'student' ? (
                <div className="pt-2 border-t border-slate-100 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="reg-univ" className="block text-sm font-medium text-slate-700 mb-1.5">
                        University / Institution
                      </label>
                      <input
                        id="reg-univ"
                        type="text"
                        value={university}
                        onChange={(e) => setUniversity(e.target.value)}
                        placeholder="State University"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                    <div>
                      <label htmlFor="reg-degree" className="block text-sm font-medium text-slate-700 mb-1.5">
                        Academic Level
                      </label>
                      <select
                        id="reg-degree"
                        value={degreeLevel}
                        onChange={(e) => setDegreeLevel(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        <option value="High School">High School</option>
                        <option value="Undergraduate">Undergraduate</option>
                        <option value="Graduate (M.S.)">Graduate (M.S.)</option>
                        <option value="Doctoral (Ph.D.)">Doctoral (Ph.D.)</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="reg-major" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Major / Field of Study
                    </label>
                    <input
                      id="reg-major"
                      type="text"
                      value={major}
                      onChange={(e) => setMajor(e.target.value)}
                      placeholder="Computer Science, Economics, Biology..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>
              ) : (
                <div className="pt-2 border-t border-slate-100 space-y-4">
                  <div>
                    <label htmlFor="reg-headline" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Professional Headline
                    </label>
                    <input
                      id="reg-headline"
                      type="text"
                      required
                      value={headline}
                      onChange={(e) => setHeadline(e.target.value)}
                      placeholder="M.Sc. Applied Mathematics & Data Analysis Specialist"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-edu" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Highest Degree & Institution
                    </label>
                    <input
                      id="reg-edu"
                      type="text"
                      required
                      value={education}
                      onChange={(e) => setEducation(e.target.value)}
                      placeholder="M.S. Statistics, University of Michigan"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-subjects" className="block text-sm font-medium text-slate-700 mb-1.5">
                      Subject Expertise (comma-separated)
                    </label>
                    <input
                      id="reg-subjects"
                      type="text"
                      required
                      value={subjects}
                      onChange={(e) => setSubjects(e.target.value)}
                      placeholder="Statistics, Economics, Python, Research Methods"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className={`w-full py-2.5 px-4 rounded-lg text-sm font-semibold text-white transition-colors disabled:opacity-60 ${
                  role === 'writer'
                    ? 'bg-purple-700 hover:bg-purple-800'
                    : 'bg-blue-700 hover:bg-blue-800'
                }`}
              >
                {submitting
                  ? 'Creating Account...'
                  : role === 'writer'
                  ? 'Register as Specialist'
                  : 'Register as Student'}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-200 text-center text-sm text-slate-600">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-blue-700 hover:text-blue-800">
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
