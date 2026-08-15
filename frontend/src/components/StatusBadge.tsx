const STATE_STYLES: Record<string, string> = {
  REGISTERED: 'bg-slate-500/15 text-slate-300 border-slate-500/20',
  IN_CUSTODY: 'bg-blue-500/15 text-blue-300 border-blue-500/20',
  TRANSFER_REQUESTED: 'bg-amber-500/15 text-amber-300 border-amber-500/20',
  RECEIVED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/20',
  UNDER_ANALYSIS: 'bg-violet-500/15 text-violet-300 border-violet-500/20',
  ANALYSIS_COMPLETE: 'bg-teal-500/15 text-teal-300 border-teal-500/20',
  ARCHIVED: 'bg-slate-600/15 text-slate-400 border-slate-600/20',
};

const STATE_LABELS: Record<string, string> = {
  REGISTERED: 'Registered',
  IN_CUSTODY: 'In Custody',
  TRANSFER_REQUESTED: 'Transfer Requested',
  RECEIVED: 'Received',
  UNDER_ANALYSIS: 'Under Analysis',
  ANALYSIS_COMPLETE: 'Analysis Complete',
  ARCHIVED: 'Archived',
};

interface Props {
  state: string;
  size?: 'sm' | 'md' | 'lg';
}

export default function StatusBadge({ state, size = 'md' }: Props) {
  const styles = STATE_STYLES[state] || STATE_STYLES.REGISTERED;
  const label = STATE_LABELS[state] || state;

  const sizeClasses = {
    sm: 'px-2 py-0.5 text-[10px]',
    md: 'px-2.5 py-1 text-xs',
    lg: 'px-3 py-1.5 text-sm',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border font-medium tracking-wide uppercase ${styles} ${sizeClasses[size]}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${
        state === 'TRANSFER_REQUESTED' ? 'bg-amber-400 animate-pulse' :
        state === 'UNDER_ANALYSIS' ? 'bg-violet-400 animate-pulse' :
        state === 'IN_CUSTODY' ? 'bg-blue-400' :
        state === 'RECEIVED' ? 'bg-emerald-400' :
        state === 'ANALYSIS_COMPLETE' ? 'bg-teal-400' :
        state === 'ARCHIVED' ? 'bg-slate-500' :
        'bg-slate-400'
      }`} />
      {label}
    </span>
  );
}
