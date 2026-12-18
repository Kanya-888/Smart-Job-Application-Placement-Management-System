const STATUS_STYLES = {
  Applied: {
    pill: 'bg-sky-50 text-sky-600 border-sky-200',
    dot: 'bg-sky-500',
  },
  Shortlisted: {
    pill: 'bg-[#F1EDFF] text-[#6D4AFF] border-[#D9CEFF]',
    dot: 'bg-[#6D4AFF]',
  },
  Selected: {
    pill: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    dot: 'bg-emerald-500',
  },
  Rejected: {
    pill: 'bg-rose-50 text-rose-600 border-rose-200',
    dot: 'bg-rose-500',
  },
};

export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || {
    pill: 'bg-slate-100 text-slate-600 border-slate-200',
    dot: 'bg-slate-400',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${style.pill}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
      {status}
    </span>
  );
}
