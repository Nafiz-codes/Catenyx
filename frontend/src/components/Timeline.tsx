import type { TimelineEvent } from '../api/evidence';
import type { Identity } from '../api/identity';

interface Props {
  events: TimelineEvent[];
  identities: Identity[];
}

const EVENT_CONFIG: Record<string, { icon: string; color: string; label: string }> = {
  EvidenceRegistered: { icon: '📋', color: 'border-slate-500/30', label: 'Evidence Registered' },
  StateTransition: { icon: '🔄', color: 'border-blue-500/30', label: 'State Transition' },
  TransferRequested: { icon: '➡️', color: 'border-amber-500/30', label: 'Transfer Requested' },
  TransferAccepted: { icon: '✅', color: 'border-emerald-500/30', label: 'Transfer Accepted' },
  TransferCancelled: { icon: '↩', color: 'border-orange-500/30', label: 'Transfer Cancelled' },
  AnalysisStarted: { icon: '🔬', color: 'border-violet-500/30', label: 'Analysis Started' },
  AnalysisCompleted: { icon: '✔️', color: 'border-teal-500/30', label: 'Analysis Completed' },
  EvidenceArchived: { icon: '🗄️', color: 'border-slate-600/30', label: 'Evidence Archived' },
};

function resolveAddress(address: string, identities: Identity[]): string {
  const found = identities.find(i => i.address?.toLowerCase() === address?.toLowerCase());
  return found ? found.name : `${address?.slice(0, 6)}…${address?.slice(-4)}`;
}

function formatTimestamp(ts: number): string {
  if (!ts) return '—';
  const date = new Date(ts * 1000);
  return date.toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
}

export default function Timeline({ events, identities }: Props) {
  if (!events.length) {
    return (
      <div className="text-center py-8 text-slate-500 text-sm">
        No custody events recorded yet.
      </div>
    );
  }

  return (
    <div className="space-y-0">
      {events.map((event, index) => {
        const config = EVENT_CONFIG[event.type] || { icon: '•', color: 'border-slate-700', label: event.type };

        return (
          <div key={`${event.txHash}-${index}`} className="flex gap-3">
            {/* Timeline line and dot */}
            <div className="flex flex-col items-center">
              <div className={`w-8 h-8 rounded-full border-2 ${config.color} bg-slate-900 flex items-center justify-center text-sm shrink-0`}>
                {config.icon}
              </div>
              {index < events.length - 1 && (
                <div className="w-px flex-1 bg-slate-700/40 min-h-[24px]" />
              )}
            </div>

            {/* Event content */}
            <div className="pb-5 flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium text-slate-200">{config.label}</span>
                <span className="text-[11px] text-slate-500 font-mono">
                  Block #{event.blockNumber}
                </span>
              </div>

              <div className="text-[11px] text-slate-500 mb-2">
                {formatTimestamp(event.timestamp)}
              </div>

              <div className="text-xs text-slate-400 space-y-0.5">
                {event.type === 'StateTransition' && event.fromState && event.toState && (
                  <div>
                    <span className="text-slate-500">{event.fromState}</span>
                    <span className="text-slate-600 mx-1.5">→</span>
                    <span className="text-blue-400">{event.toState}</span>
                    {event.actor && (
                      <span className="text-slate-500 ml-2">by {resolveAddress(event.actor, identities)}</span>
                    )}
                  </div>
                )}

                {event.type === 'EvidenceRegistered' && (
                  <>
                    <div>Case: <span className="text-slate-300">{event.caseId}</span></div>
                    <div>Type: <span className="text-slate-300">{event.evidenceType}</span></div>
                    <div>Custodian: <span className="text-slate-300">{resolveAddress(event.initialCustodian || '', identities)}</span></div>
                  </>
                )}

                {event.type === 'TransferRequested' && (
                  <div>
                    <span className="text-slate-300">{resolveAddress(event.sender || '', identities)}</span>
                    <span className="text-slate-600 mx-1.5">→</span>
                    <span className="text-amber-400">{resolveAddress(event.recipient || '', identities)}</span>
                  </div>
                )}

                {event.type === 'TransferAccepted' && event.recipient && (
                  <div>Accepted by: <span className="text-emerald-400">{resolveAddress(event.recipient, identities)}</span></div>
                )}

                {event.type === 'TransferCancelled' && (
                  <div>
                    Cancelled by: <span className="text-orange-400">{resolveAddress(event.actor || '', identities)}</span>
                    {event.transferId != null && (
                      <span className="text-slate-500"> (transfer #{event.transferId})</span>
                    )}
                  </div>
                )}

                {event.type === 'AnalysisStarted' && event.analyst && (
                  <div>Analyst: <span className="text-violet-400">{resolveAddress(event.analyst, identities)}</span></div>
                )}

                {event.type === 'AnalysisCompleted' && event.analyst && (
                  <div>Completed by: <span className="text-teal-400">{resolveAddress(event.analyst, identities)}</span></div>
                )}

                {event.type === 'EvidenceArchived' && event.custodian && (
                  <div>Archived by: <span className="text-slate-300">{resolveAddress(event.custodian, identities)}</span></div>
                )}
              </div>

              <div className="mt-1.5 font-mono text-[10px] text-slate-600 truncate">
                tx: {event.txHash}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
