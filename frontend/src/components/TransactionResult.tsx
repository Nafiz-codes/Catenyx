interface Props {
  success: boolean;
  title: string;
  transaction?: { hash: string; blockNumber: number; gasUsed: string };
  message?: string;
  onDismiss?: () => void;
}

export default function TransactionResult({ success, title, transaction, message, onDismiss }: Props) {
  return (
    <div
      className={`rounded-xl border p-5 transition-all duration-500 animate-in fade-in ${
        success
          ? 'bg-emerald-500/5 border-emerald-500/20'
          : 'bg-red-500/5 border-red-500/20'
      }`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          {success ? (
            <div className="w-8 h-8 rounded-full bg-emerald-500/15 flex items-center justify-center">
              <svg className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
          ) : (
            <div className="w-8 h-8 rounded-full bg-red-500/15 flex items-center justify-center">
              <svg className="w-5 h-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
          )}
          <div>
            <h4 className={`text-sm font-semibold ${success ? 'text-emerald-300' : 'text-red-300'}`}>
              {title}
            </h4>
            {message && (
              <p className="text-xs text-slate-400 mt-0.5">{message}</p>
            )}
          </div>
        </div>
        {onDismiss && (
          <button onClick={onDismiss} className="text-slate-500 hover:text-slate-300 transition-colors p-1">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {transaction && (
        <div className="bg-slate-900/50 rounded-lg p-3 space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-slate-500">Transaction</span>
            <span className="font-mono text-slate-400 truncate ml-3 max-w-[250px]">{transaction.hash}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-slate-500">Block</span>
            <span className="font-mono text-slate-400">#{transaction.blockNumber}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-slate-500">Gas Used</span>
            <span className="font-mono text-slate-400">{Number(transaction.gasUsed).toLocaleString()}</span>
          </div>
        </div>
      )}
    </div>
  );
}
