const STATES = [
  'REGISTERED',
  'IN_CUSTODY',
  'TRANSFER_REQUESTED',
  'RECEIVED',
  'UNDER_ANALYSIS',
  'ANALYSIS_COMPLETE',
  'ARCHIVED',
];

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
  currentStateIndex: number;
  compact?: boolean;
}

export default function StateVisualization({ currentStateIndex, compact = false }: Props) {
  return (
    <div className={compact ? 'flex items-center gap-1.5 flex-wrap' : 'space-y-0'}>
      {STATES.map((state, index) => {
        const isCompleted = index < currentStateIndex;
        const isCurrent = index === currentStateIndex;

        if (compact) {
          return (
            <div key={state} className="flex items-center gap-1.5">
              <div
                className={`px-2 py-0.5 rounded text-[10px] font-medium tracking-wide transition-all duration-500 ${
                  isCompleted
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                    : isCurrent
                    ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30 shadow-[0_0_12px_rgba(59,130,246,0.15)]'
                    : 'bg-slate-800/30 text-slate-600 border border-white/[0.04]'
                }`}
              >
                {STATE_LABELS[state]}
              </div>
              {index < STATES.length - 1 && (
                <svg className={`w-3 h-3 ${isCompleted ? 'text-emerald-500/40' : 'text-slate-700'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              )}
            </div>
          );
        }

        return (
          <div key={state}>
            <div className="flex items-center gap-3">
              {/* Node */}
              <div className="flex flex-col items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-500 ${
                    isCompleted
                      ? 'bg-emerald-500/20 border-2 border-emerald-500/40'
                      : isCurrent
                      ? 'bg-blue-500/20 border-2 border-blue-400 shadow-[0_0_16px_rgba(59,130,246,0.25)] animate-pulse'
                      : 'bg-slate-800/40 border-2 border-slate-700/50'
                  }`}
                >
                  {isCompleted ? (
                    <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : isCurrent ? (
                    <div className="w-2.5 h-2.5 rounded-full bg-blue-400" />
                  ) : (
                    <div className="w-2 h-2 rounded-full bg-slate-600" />
                  )}
                </div>
                {/* Connector line */}
                {index < STATES.length - 1 && (
                  <div
                    className={`w-0.5 h-6 transition-all duration-500 ${
                      isCompleted ? 'bg-emerald-500/30' : 'bg-slate-700/40'
                    }`}
                  />
                )}
              </div>

              {/* Label */}
              <div className="flex-1 pb-1">
                <span
                  className={`text-sm font-medium tracking-wide transition-all duration-300 ${
                    isCompleted
                      ? 'text-emerald-400/80'
                      : isCurrent
                      ? 'text-blue-300 font-semibold'
                      : 'text-slate-600'
                  }`}
                >
                  {STATE_LABELS[state]}
                </span>
                {isCurrent && (
                  <span className="ml-2 text-[10px] uppercase tracking-widest text-blue-400/60 font-medium">
                    Current
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export { STATES, STATE_LABELS };
