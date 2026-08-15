export interface ProtocolError {
  errorName?: string;
  error?: string;
  message?: string;
  rule?: string;
  attack?: string;
  description?: string;
  registeredHash?: string;
  tamperedHash?: string;
}

interface Props {
  result: ProtocolError;
  onDismiss?: () => void;
}

export default function ProtocolViolation({ result, onDismiss }: Props) {
  const isIntegrity = result.attack === 'Tampered Evidence';
  const errorTitle = result.errorName && result.errorName !== 'Unknown'
    ? result.errorName
    : 'Protocol Violation';

  const reasonText = result.error || result.message || 'Transaction reverted by smart contract.';

  return (
    <div className="rounded-xl border border-red-500/20 bg-red-500/[0.03] overflow-hidden animate-in fade-in">
      {/* Header */}
      <div className="bg-red-500/10 border-b border-red-500/15 px-5 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 rounded-full bg-red-500/20 flex items-center justify-center shrink-0">
            <svg className="w-4 h-4 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <div>
            <span className="text-xs uppercase tracking-[0.2em] text-red-400 font-semibold block">
              PROTOCOL REJECTION: {errorTitle}
            </span>
            <span className="text-[11px] text-red-300/60 uppercase tracking-widest">
              {isIntegrity ? 'Integrity Failure' : 'Transaction Reverted on-chain'}
            </span>
          </div>
        </div>
        {onDismiss && (
          <button onClick={onDismiss} className="text-slate-500 hover:text-slate-300 transition-colors p-1 cursor-pointer">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Content */}
      <div className="p-5 space-y-4">
        {/* Optional Attack description */}
        {result.attack && (
          <div>
            <h4 className="text-sm font-semibold text-slate-200 mb-1">{result.attack}</h4>
            {result.description && <p className="text-xs text-slate-400 leading-relaxed">{result.description}</p>}
          </div>
        )}

        {/* Error details */}
        <div className="bg-slate-900/60 rounded-lg p-4 space-y-3 border border-white/[0.04]">
          <div>
            <span className="text-[10px] uppercase tracking-[0.15em] text-slate-500 font-medium block mb-1">
              Error Signature
            </span>
            <span className="font-mono text-xs font-semibold text-red-400">{errorTitle}()</span>
          </div>

          <div>
            <span className="text-[10px] uppercase tracking-[0.15em] text-slate-500 font-medium block mb-1">
              Human-Readable Explanation
            </span>
            <p className="text-sm text-slate-200 font-medium leading-relaxed">{reasonText}</p>
          </div>

          {result.rule && (
            <div>
              <span className="text-[10px] uppercase tracking-[0.15em] text-slate-500 font-medium block mb-1">
                Enforced Protocol Rule
              </span>
              <p className="text-xs text-slate-400 leading-relaxed italic bg-slate-950/40 p-2.5 rounded border border-white/[0.03]">
                {result.rule}
              </p>
            </div>
          )}

          {/* Integrity-specific */}
          {isIntegrity && result.registeredHash && result.tamperedHash && (
            <div className="border-t border-white/[0.04] pt-3 space-y-2">
              <div>
                <span className="text-[10px] uppercase tracking-[0.15em] text-slate-500 font-medium block mb-1">
                  Registered Hash
                </span>
                <code className="font-mono text-[11px] text-emerald-400 break-all">{result.registeredHash}</code>
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-[0.15em] text-slate-500 font-medium block mb-1">
                  Tampered Hash
                </span>
                <code className="font-mono text-[11px] text-red-400 break-all">{result.tamperedHash}</code>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
