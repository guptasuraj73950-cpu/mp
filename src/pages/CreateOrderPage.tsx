import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileUp, Trash2 } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout.tsx';
import { formatFileSize } from '../components/StatusBadge.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { apiFetch } from '../lib/api.ts';

const SUBJECTS = [
  'Computer Science',
  'Mathematics & Statistics',
  'Economics & Finance',
  'Biology & Life Sciences',
  'Chemistry',
  'Physics & Engineering',
  'Literature & Humanities',
  'Psychology & Sociology',
  'Business & Management',
  'Healthcare & Nursing',
  'Law & Public Policy',
  'Data Science',
];

export function CreateOrderPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [subject, setSubject] = useState(SUBJECTS[0]);
  const [topic, setTopic] = useState('');
  const [academicLevel, setAcademicLevel] = useState('Undergraduate');
  const [citationStyle, setCitationStyle] = useState('APA 7th');
  const [pageCount, setPageCount] = useState('5');
  const [deadline, setDeadline] = useState(() => {
    const d = new Date(Date.now() + 86400000 * 4);
    return d.toISOString().slice(0, 16);
  });
  const [budget, setBudget] = useState('85');
  const [initialStatus, setInitialStatus] = useState<'Available' | 'Pending'>('Available');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!user || user.role !== 'student') {
    return (
      <DashboardLayout title="Create Order">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
          Only student accounts can submit new assignment requests.
        </div>
      </DashboardLayout>
    );
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const incoming = Array.from(e.target.files);
    setFiles((prev) => [...prev, ...incoming].slice(0, 5));
    e.target.value = '';
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('subject', subject);
      formData.append('topic', topic);
      formData.append('academicLevel', academicLevel);
      formData.append('citationStyle', citationStyle);
      formData.append('pageCount', pageCount);
      formData.append('deadline', deadline);
      formData.append('budget', budget);
      formData.append('initialStatus', initialStatus);
      formData.append('description', description);
      for (const f of files) {
        formData.append('files', f);
      }

      const data = await apiFetch<{ order: { _id: string } }>('/api/orders', {
        method: 'POST',
        body: formData,
      });

      navigate(`/orders/${data.order._id}`);
    } catch (err: any) {
      setError(err?.message || 'Failed to submit assignment request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Submit Assignment Request"
      breadcrumb="Orders / Create New"
    >
      <div className="max-w-3xl bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <h2 className="font-display text-lg font-semibold text-slate-950">
          Assignment Brief & Materials
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          A unique order ID will be generated automatically upon submission.
        </p>

        {error && (
          <div className="mt-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="order-subject" className="block text-sm font-medium text-slate-700 mb-1.5">
                Subject Area
              </label>
              <select
                id="order-subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="order-level" className="block text-sm font-medium text-slate-700 mb-1.5">
                Academic Level
              </label>
              <select
                id="order-level"
                value={academicLevel}
                onChange={(e) => setAcademicLevel(e.target.value)}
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
            <label htmlFor="order-topic" className="block text-sm font-medium text-slate-700 mb-1.5">
              Assignment Topic / Title
            </label>
            <input
              id="order-topic"
              type="text"
              required
              minLength={4}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Time-Series Forecasting Report on Regional Energy Demand"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="order-citation" className="block text-sm font-medium text-slate-700 mb-1.5">
                Citation Style
              </label>
              <select
                id="order-citation"
                value={citationStyle}
                onChange={(e) => setCitationStyle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="APA 7th">APA 7th</option>
                <option value="MLA 9th">MLA 9th</option>
                <option value="Chicago">Chicago</option>
                <option value="IEEE">IEEE</option>
                <option value="Harvard">Harvard</option>
                <option value="AMA">AMA</option>
              </select>
            </div>

            <div>
              <label htmlFor="order-pages" className="block text-sm font-medium text-slate-700 mb-1.5">
                Estimated Pages
              </label>
              <input
                id="order-pages"
                type="number"
                min={1}
                max={200}
                required
                value={pageCount}
                onChange={(e) => setPageCount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="order-budget" className="block text-sm font-medium text-slate-700 mb-1.5">
                Proposed Budget ($)
              </label>
              <input
                id="order-budget"
                type="number"
                min={10}
                max={10000}
                required
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Reference budget only (no online checkout).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="order-deadline" className="block text-sm font-medium text-slate-700 mb-1.5">
                Submission Deadline
              </label>
              <input
                id="order-deadline"
                type="datetime-local"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="order-visibility" className="block text-sm font-medium text-slate-700 mb-1.5">
                Initial Queue Status
              </label>
              <select
                id="order-visibility"
                value={initialStatus}
                onChange={(e) => setInitialStatus(e.target.value as 'Available' | 'Pending')}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="Available">Available (Visible to specialists immediately)</option>
                <option value="Pending">Pending (Save before publishing)</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="order-desc" className="block text-sm font-medium text-slate-700 mb-1.5">
              Detailed Instructions & Rubric Requirements
            </label>
            <textarea
              id="order-desc"
              required
              minLength={15}
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain required sections, datasets, rubric expectations, and specific areas where you need support..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {/* File Upload Area */}
          <div>
            <span className="block text-sm font-medium text-slate-700 mb-1.5">
              Assignment Documents (up to 5 files, 10 MB each)
            </span>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl p-6 cursor-pointer bg-slate-50/50 transition-colors">
              <FileUp className="h-6 w-6 text-blue-700 mb-2" />
              <span className="text-sm font-medium text-slate-700">
                Click to upload syllabus, rubric, or starter draft
              </span>
              <span className="text-xs text-slate-500 mt-1">
                PDF, DOCX, TXT, CSV, XLSX, PPTX, PNG, JPG, ZIP
              </span>
              <input
                type="file"
                multiple
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>

            {files.length > 0 && (
              <ul className="mt-3 divide-y divide-slate-200 border border-slate-200 rounded-lg bg-white">
                {files.map((f, idx) => (
                  <li key={`${f.name}-${idx}`} className="px-4 py-2.5 flex items-center justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <div className="font-medium text-slate-900 truncate">{f.name}</div>
                      <div className="text-xs text-slate-500 font-mono tabular-nums">
                        {formatFileSize(f.size)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFile(idx)}
                      className="p-1.5 rounded text-slate-500 hover:text-red-700 hover:bg-red-50"
                      aria-label={`Remove ${f.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="pt-2 flex items-center gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-lg text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Submitting Request...' : 'Submit Assignment Request'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/orders')}
              className="px-5 py-2.5 rounded-lg text-sm font-semibold text-slate-700 border border-slate-300 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
