import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  FileCheck2,
  Loader2,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { OrderStatus } from '../types.ts';

const STATUS_META: Record<
  OrderStatus,
  { colorClass: string; Icon: typeof Clock; label: string }
> = {
  Pending: {
    colorClass: 'text-slate-600',
    Icon: Clock,
    label: 'Pending',
  },
  Available: {
    colorClass: 'text-blue-700',
    Icon: Sparkles,
    label: 'Available',
  },
  Accepted: {
    colorClass: 'text-indigo-700',
    Icon: FileCheck2,
    label: 'Accepted',
  },
  'In Progress': {
    colorClass: 'text-purple-700',
    Icon: Loader2,
    label: 'In Progress',
  },
  'Submitted for Review': {
    colorClass: 'text-amber-700',
    Icon: Eye,
    label: 'Submitted for Review',
  },
  'Revision Requested': {
    colorClass: 'text-orange-700',
    Icon: RotateCcw,
    label: 'Revision Requested',
  },
  Completed: {
    colorClass: 'text-emerald-700',
    Icon: CheckCircle2,
    label: 'Completed',
  },
  Cancelled: {
    colorClass: 'text-slate-500',
    Icon: XCircle,
    label: 'Cancelled',
  },
  Disputed: {
    colorClass: 'text-red-700',
    Icon: AlertTriangle,
    label: 'Disputed',
  },
};

export function OrderStatusLabel({ status }: { status: OrderStatus }) {
  const meta = STATUS_META[status] || STATUS_META.Pending;
  const Icon = meta.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${meta.colorClass}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

export function formatDate(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
