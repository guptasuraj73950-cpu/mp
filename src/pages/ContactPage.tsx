import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Clock } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout.tsx';
import { apiFetch } from '../lib/api.ts';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await apiFetch('/api/public/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, subject, message }),
      });
      setSubmitted(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err: any) {
      setError(err?.message || 'Unable to send your message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <section className="py-14 lg:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-5">
              <p className="text-sm font-semibold text-blue-700">Contact Support</p>
              <h1 className="font-display mt-2 text-3xl font-bold text-slate-950 tracking-tight">
                Questions about verification, orders, or platform access?
              </h1>
              <p className="mt-4 text-base text-slate-600 leading-relaxed">
                Send a message directly to the Assignment Connect administration team. All
                inquiries are logged in the admin review queue.
              </p>

              <div className="mt-8 space-y-5 border-t border-slate-200 pt-6 text-sm">
                <div className="flex items-start gap-3">
                  <Mail className="h-5 w-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="font-semibold text-slate-900">Support Desk</div>
                    <div className="text-slate-600">support@assignmentconnect.org</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-purple-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="font-semibold text-slate-900">Review Hours</div>
                    <div className="text-slate-600">Monday – Saturday · 08:00 – 20:00 UTC</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="font-semibold text-slate-900">Academic Operations</div>
                    <div className="text-slate-600">Distributed Specialist Network</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="border border-slate-200 rounded-xl p-6 sm:p-8 bg-white">
                {submitted ? (
                  <div className="py-10 text-center">
                    <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
                    <h2 className="mt-4 font-display text-xl font-semibold text-slate-950">
                      Inquiry Received
                    </h2>
                    <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
                      Your message has been saved for our administrators. We will follow up via
                      the email address you provided.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSubmitted(false)}
                      className="mt-6 px-5 py-2.5 rounded-lg text-sm font-semibold text-blue-700 border border-blue-200 hover:bg-blue-50 transition-colors"
                    >
                      Send Another Message
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <h2 className="font-display text-xl font-semibold text-slate-950">
                      Send an Inquiry
                    </h2>

                    {error && (
                      <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                        {error}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="contact-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                          Full Name
                        </label>
                        <input
                          id="contact-name"
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Maya Lin"
                          className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                      <div>
                        <label htmlFor="contact-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                          Email Address
                        </label>
                        <input
                          id="contact-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="maya@university.edu"
                          className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="contact-subject" className="block text-sm font-medium text-slate-700 mb-1.5">
                        Subject
                      </label>
                      <input
                        id="contact-subject"
                        type="text"
                        required
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        placeholder="Writer verification or order inquiry"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <div>
                      <label htmlFor="contact-message" className="block text-sm font-medium text-slate-700 mb-1.5">
                        Message
                      </label>
                      <textarea
                        id="contact-message"
                        required
                        rows={5}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Share details of your question or order ID..."
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-6 py-2.5 rounded-lg text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 transition-colors"
                    >
                      {submitting ? 'Sending...' : 'Submit Inquiry'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
