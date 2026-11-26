import { Link } from 'react-router-dom';
import { PublicLayout } from '../components/PublicLayout.tsx';
import { ORDER_STATUSES } from '../types.ts';

const SERVICES = [
  {
    code: '01.',
    title: 'Research Structuring & Outlines',
    detail:
      'Methodological frameworks, thesis chapter organization, and argument mapping for undergraduate and graduate papers.',
  },
  {
    code: '02.',
    title: 'STEM & Technical Problem Guidance',
    detail:
      'Step-by-step analytical walkthroughs across computer science, algorithms, calculus, linear algebra, and engineering coursework.',
  },
  {
    code: '03.',
    title: 'Literature Synthesis & Matrices',
    detail:
      'Structured comparative summaries of peer-reviewed studies with verified APA, MLA, Chicago, IEEE, or AMA referencing.',
  },
  {
    code: '04.',
    title: 'Quantitative & Statistical Review',
    detail:
      'Study design feedback, regression interpretation, R/Python/Stata script commentary, and data visualization checks.',
  },
  {
    code: '05.',
    title: 'Draft Editing & Academic Clarity',
    detail:
      'Line-by-line structural refinement, coherence checks, and citation formatting audits on student-written drafts.',
  },
  {
    code: '06.',
    title: 'Lab Reports & Case Studies',
    detail:
      'Guidance on scientific reporting conventions, hypothesis framing, and business case analysis structures.',
  },
];

const STATUS_DESCRIPTIONS: Record<string, string> = {
  Pending: 'Saved by the student before releasing to the open specialist queue.',
  Available: 'Published and open for a qualified specialist to accept exclusively.',
  Accepted: 'Claimed by one verified specialist or assigned by an administrator.',
  'In Progress': 'Specialist is actively preparing support materials and collaborating in chat.',
  'Submitted for Review': 'Completed academic-support files uploaded for student inspection.',
  'Revision Requested': 'Student submitted specific revision notes for follow-up updates.',
  Completed: 'Student reviewed and approved the delivered support materials.',
  Cancelled: 'Withdrawn prior to active completion.',
  Disputed: 'Escalated to platform administrators for formal review and resolution.',
};

export function ServicesPage() {
  return (
    <PublicLayout>
      <section className="py-14 lg:py-20 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-purple-700">Academic Support Services</p>
            <h1 className="font-display mt-2 text-3xl sm:text-4xl font-bold text-slate-950 tracking-tight text-balance">
              Targeted specialist support across every stage of your coursework
            </h1>
            <p className="mt-4 text-base text-slate-600 leading-relaxed">
              Submit your brief, attach assignment instructions, and collaborate directly with a
              specialist who matches your discipline and academic level.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {SERVICES.map((svc) => (
              <div key={svc.code} className="border border-slate-200 rounded-xl p-6 bg-white">
                <span className="font-display text-sm font-semibold text-blue-700">{svc.code}</span>
                <h2 className="mt-2 font-display text-lg font-semibold text-slate-950">
                  {svc.title}
                </h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{svc.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14 lg:py-16 bg-slate-50/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-950">
                Nine-Stage Order Lifecycle
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Clear state transitions keep students, specialists, and administrators aligned.
              </p>
            </div>
            <Link
              to="/orders/new"
              className="px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 transition-colors whitespace-nowrap self-start"
            >
              Submit a Request
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {ORDER_STATUSES.map((st, idx) => (
              <div key={st} className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-semibold text-slate-950">{st}</span>
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                  {STATUS_DESCRIPTIONS[st]}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
