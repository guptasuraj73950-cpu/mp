import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Plus, X, XCircle } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { apiFetch } from '../lib/api.ts';
import type { StudentProfile, WriterProfile } from '../types.ts';

export function ProfilePage() {
  const { user, profile, refreshSession } = useAuth();

  const [name, setName] = useState(user?.name || '');

  // Student fields
  const [university, setUniversity] = useState('');
  const [degreeLevel, setDegreeLevel] = useState('Undergraduate');
  const [major, setMajor] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [preferredCitationStyle, setPreferredCitationStyle] = useState('APA 7th');
  const [bio, setBio] = useState('');

  // Writer fields
  const [headline, setHeadline] = useState('');
  const [education, setEducation] = useState('');
  const [yearsExperience, setYearsExperience] = useState('2');
  const [subjects, setSubjects] = useState<string[]>([]);
  const [newSubject, setNewSubject] = useState('');
  const [languages, setLanguages] = useState('English');

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    if (user.role === 'student' && profile) {
      const sp = profile as StudentProfile;
      setUniversity(sp.university || '');
      setDegreeLevel(sp.degreeLevel || 'Undergraduate');
      setMajor(sp.major || '');
      setAcademicYear(sp.academicYear || '');
      setPreferredCitationStyle(sp.preferredCitationStyle || 'APA 7th');
      setBio(sp.bio || '');
    } else if (user.role === 'writer' && profile) {
      const wp = profile as WriterProfile;
      setHeadline(wp.headline || '');
      setEducation(wp.education || '');
      setYearsExperience(String(wp.yearsExperience ?? 1));
      setSubjects(wp.subjects || []);
      setLanguages((wp.languages || ['English']).join(', '));
      setBio(wp.bio || '');
    }
  }, [user, profile]);

  if (!user) return null;

  const addSubject = () => {
    const trimmed = newSubject.trim();
    if (!trimmed || subjects.includes(trimmed)) return;
    setSubjects((prev) => [...prev, trimmed]);
    setNewSubject('');
  };

  const removeSubject = (item: string) => {
    setSubjects((prev) => prev.filter((s) => s !== item));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    setError('');

    try {
      const payload =
        user.role === 'student'
          ? {
              name,
              university,
              degreeLevel,
              major,
              academicYear,
              preferredCitationStyle,
              bio,
            }
          : user.role === 'writer'
          ? {
              name,
              headline,
              education,
              yearsExperience: Number(yearsExperience) || 0,
              subjects,
              languages: languages
                .split(',')
                .map((l) => l.trim())
                .filter(Boolean),
              bio,
            }
          : { name };

      await apiFetch('/api/profiles/me', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      await refreshSession();
      setSavedMsg('Profile changes saved successfully.');
    } catch (err: any) {
      setError(err?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const writerProf = user.role === 'writer' ? (profile as WriterProfile | null) : null;

  return (
    <DashboardLayout title="Profile & Credentials" breadcrumb="Workspace / Profile">
      <div className="max-w-3xl space-y-6">
        {writerProf && (
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              {writerProf.verificationStatus === 'verified' ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : writerProf.verificationStatus === 'rejected' ? (
                <XCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
              ) : (
                <Clock className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="text-sm font-semibold text-slate-950 capitalize">
                  Verification Status: {writerProf.verificationStatus}
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  {writerProf.verificationNotes ||
                    'Administrators review your academic qualifications and subject expertise.'}
                </p>
              </div>
            </div>
            <div className="text-right font-mono text-xs text-slate-600 tabular-nums shrink-0">
              <div>{writerProf.completedOrdersCount} completed</div>
              <div>{writerProf.reviewCount} reviews</div>
            </div>
          </div>
        )}

        <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-950">
              {user.role === 'student'
                ? 'Student Academic Profile'
                : user.role === 'writer'
                ? 'Specialist Professional Profile'
                : 'Administrator Account'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{user.email}</p>
          </div>

          {savedMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
              {savedMsg}
            </div>
          )}
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="prof-name" className="block text-sm font-medium text-slate-700 mb-1.5">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {user.role === 'student' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="prof-univ" className="block text-sm font-medium text-slate-700 mb-1.5">
                    University / Institution
                  </label>
                  <input
                    id="prof-univ"
                    type="text"
                    value={university}
                    onChange={(e) => setUniversity(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label htmlFor="prof-degree" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Degree Level
                  </label>
                  <select
                    id="prof-degree"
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

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="prof-major" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Major
                  </label>
                  <input
                    id="prof-major"
                    type="text"
                    value={major}
                    onChange={(e) => setMajor(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label htmlFor="prof-year" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Academic Year
                  </label>
                  <input
                    id="prof-year"
                    type="text"
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                    placeholder="Junior / Year 2"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label htmlFor="prof-cite" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Preferred Citation
                  </label>
                  <select
                    id="prof-cite"
                    value={preferredCitationStyle}
                    onChange={(e) => setPreferredCitationStyle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="APA 7th">APA 7th</option>
                    <option value="MLA 9th">MLA 9th</option>
                    <option value="Chicago">Chicago</option>
                    <option value="IEEE">IEEE</option>
                    <option value="Harvard">Harvard</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {user.role === 'writer' && (
            <>
              <div>
                <label htmlFor="prof-headline" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Professional Headline
                </label>
                <input
                  id="prof-headline"
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="prof-edu" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Academic Credentials & Degree
                  </label>
                  <input
                    id="prof-edu"
                    type="text"
                    value={education}
                    onChange={(e) => setEducation(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600"
                  />
                </div>
                <div>
                  <label htmlFor="prof-exp" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Years Experience
                  </label>
                  <input
                    id="prof-exp"
                    type="number"
                    min={0}
                    max={60}
                    value={yearsExperience}
                    onChange={(e) => setYearsExperience(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-purple-600"
                  />
                </div>
              </div>

              <div>
                <span className="block text-sm font-medium text-slate-700 mb-1.5">
                  Subject Expertise
                </span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSubject}
                    onChange={(e) => setNewSubject(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSubject();
                      }
                    }}
                    placeholder="Add subject (e.g., Econometrics)"
                    className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600"
                  />
                  <button
                    type="button"
                    onClick={addSubject}
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-purple-700 hover:bg-purple-800 whitespace-nowrap"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add</span>
                  </button>
                </div>
                {subjects.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {subjects.map((sub) => (
                      <span
                        key={sub}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800"
                      >
                        <span>{sub}</span>
                        <button
                          type="button"
                          onClick={() => removeSubject(sub)}
                          className="text-slate-400 hover:text-red-700"
                          aria-label={`Remove ${sub}`}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="prof-lang" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Languages (comma-separated)
                </label>
                <input
                  id="prof-lang"
                  type="text"
                  value={languages}
                  onChange={(e) => setLanguages(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-purple-600"
                />
              </div>
            </>
          )}

          {user.role !== 'admin' && (
            <div>
              <label htmlFor="prof-bio" className="block text-sm font-medium text-slate-700 mb-1.5">
                Bio / Academic Focus
              </label>
              <textarea
                id="prof-bio"
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-lg text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 transition-colors"
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}
