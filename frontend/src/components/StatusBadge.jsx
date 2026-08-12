const map = {
  pending:   { label: 'Kutilmoqda',      cls: 'bg-amber-50  text-amber-700  border-amber-200',  dot: 'bg-amber-400'  },
  approved:  { label: 'Tasdiqlandi',     cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  rejected:  { label: 'Rad etildi',      cls: 'bg-red-50    text-red-700    border-red-200',    dot: 'bg-red-400'    },
  commented: { label: "Izoh qo'shildi",  cls: 'bg-blue-50   text-blue-700   border-blue-200',   dot: 'bg-blue-400'   },
};

export default function StatusBadge({ status }) {
  const s = map[status] || { label: status, cls: 'bg-slate-50 text-slate-600 border-slate-200', dot: 'bg-slate-400' };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${s.cls}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot} flex-shrink-0`} />
      {s.label}
    </span>
  );
}
