import { useState, useEffect, type ChangeEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getEvidence, getEvidenceTimeline, getAllEvidence, verifyEvidence, type Evidence, type TimelineEvent } from '../api/evidence';
import { assignInitialCustody, beginAnalysis, completeAnalysis, archiveEvidence, type CustodyResult } from '../api/custody';
import { getIdentities, type Identity } from '../api/identity';
import { useIdentity } from '../context/IdentityContext';
import StateVisualization from '../components/StateVisualization';
import StatusBadge from '../components/StatusBadge';
import Timeline from '../components/Timeline';
import TransactionResult from '../components/TransactionResult';
import ProtocolViolation from '../components/ProtocolViolation';

export default function EvidencePassport() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { activeIdentity } = useIdentity();
  const isAuditor = activeIdentity?.role === 'AUDITOR';

  const [evidenceList, setEvidenceList] = useState<Evidence[]>([]);
  const [selectedId, setSelectedId] = useState<string>(id || '');
  const [evidence, setEvidence] = useState<Evidence | null>(null);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [identities, setIdentities] = useState<Identity[]>([]);
  const [loading, setLoading] = useState(true);

  // Verification & action states
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<any>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionResult, setActionResult] = useState<CustodyResult | null>(null);
  const [actionError, setActionError] = useState<any>(null);

  // Fetch evidence records list for dropdown selector
  useEffect(() => {
    getAllEvidence().then((res) => {
      setEvidenceList(res.evidence || []);
      if (!selectedId && res.evidence && res.evidence.length > 0) {
        setSelectedId(res.evidence[0].id);
      }
    }).catch(console.error);

    getIdentities().then(res => setIdentities(res.identities || [])).catch(console.error);
  }, []);

  // Fetch detailed record & timeline when selectedId changes
  useEffect(() => {
    if (!selectedId) return;
    setLoading(true);
    setActionResult(null);
    setActionError(null);
    setVerifyResult(null);

    Promise.all([
      getEvidence(selectedId),
      getEvidenceTimeline(selectedId),
    ])
      .then(([evRes, tmRes]) => {
        setEvidence(evRes.evidence);
        setTimeline(tmRes.timeline || []);
      })
      .catch((err) => {
        console.error('Failed to load passport:', err);
      })
      .finally(() => setLoading(false));
  }, [selectedId]);

  const refreshData = async () => {
    if (!selectedId) return;
    const [evRes, tmRes] = await Promise.all([
      getEvidence(selectedId),
      getEvidenceTimeline(selectedId),
    ]);
    setEvidence(evRes.evidence);
    setTimeline(tmRes.timeline || []);
  };

  const resolveAddress = (addr: string) => {
    const found = identities.find(i => i.address?.toLowerCase() === addr?.toLowerCase());
    return found ? `${found.name} (${found.role})` : `${addr?.slice(0, 6)}…${addr?.slice(-4)}`;
  };

  // Perform lifecycle actions based on current state
  const handleLifecycleAction = async (action: string) => {
    if (!evidence || !activeIdentity) return;
    setActionLoading(true);
    setActionResult(null);
    setActionError(null);

    try {
      let res: CustodyResult;
      if (action === 'assign') {
        res = await assignInitialCustody(evidence.id);
      } else if (action === 'beginAnalysis') {
        res = await beginAnalysis(evidence.id);
      } else if (action === 'completeAnalysis') {
        res = await completeAnalysis(evidence.id);
      } else if (action === 'archive') {
        res = await archiveEvidence(evidence.id);
      } else {
        throw new Error('Unknown action');
      }

      setActionResult(res);
      await refreshData();
    } catch (err: any) {
      setActionError(err);
    } finally {
      setActionLoading(false);
    }
  };

  // File integrity verification handler
  const handleVerifyFile = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0] || !selectedId) return;
    setVerifying(true);
    setVerifyResult(null);

    try {
      const res = await verifyEvidence(selectedId, e.target.files[0]);
      setVerifyResult(res);
    } catch (err: any) {
      setVerifyResult({ match: false, status: 'ERROR', error: err.message || 'Verification failed' });
    } finally {
      setVerifying(false);
    }
  };

  if (!selectedId && evidenceList.length === 0 && !loading) {
    return (
      <div className="text-center py-16 bg-slate-900/50 border border-white/[0.06] rounded-xl p-8">
        <h3 className="text-lg font-bold text-white mb-2">No Evidence Registered Yet</h3>
        <p className="text-sm text-slate-400 mb-6">Register an evidence item first to inspect its Evidence Passport.</p>
        {!isAuditor && (
        <button
          onClick={() => navigate('/register')}
          className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold uppercase tracking-wider"
        >
          Register Evidence Now
        </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Passport Selector & Banner */}
      <div className="bg-slate-900/60 border border-white/[0.06] rounded-xl p-6 backdrop-blur-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] uppercase tracking-[0.2em] font-semibold text-blue-400">HERO PASSPORT</span>
            <span className="text-slate-600">•</span>
            <span className="text-xs text-slate-400">Protocol Cryptographic Evidence Record</span>
          </div>
          <h2 className="text-xl font-bold text-white tracking-wide uppercase">Evidence Passport</h2>
        </div>

        {/* Dropdown item selector */}
        {evidenceList.length > 0 && (
          <div className="flex items-center gap-3">
            <label className="text-xs uppercase tracking-wider font-medium text-slate-400">Select Item:</label>
            <select
              value={selectedId}
              onChange={(e) => {
                setSelectedId(e.target.value);
                navigate(`/evidence/${e.target.value}`);
              }}
              className="bg-slate-800 border border-white/[0.1] rounded-lg px-3.5 py-2 text-xs font-mono text-white focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              {evidenceList.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.caseId} — {item.evidenceType} ({item.state})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {loading || !evidence ? (
        <div className="py-20 text-center text-slate-500 text-sm">
          Loading Evidence Passport from EVM contract...
        </div>
      ) : (
        <>
          {/* Action or Error Results */}
          {actionResult && (
            <TransactionResult
              success={true}
              title={`State Transition: ${actionResult.evidence.state}`}
              transaction={actionResult.transaction}
              onDismiss={() => setActionResult(null)}
            />
          )}

          {actionError && (
            <ProtocolViolation
              result={actionError}
              onDismiss={() => setActionError(null)}
            />
          )}

          {/* 3-Column Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Column 1: Identity & Integrity (4 cols) */}
            <div className="lg:col-span-4 space-y-6">
              {/* Identity Card */}
              <div className="bg-slate-900/50 border border-white/[0.06] rounded-xl p-5 backdrop-blur-sm space-y-4">
                <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-slate-400 border-b border-white/[0.06] pb-2">
                  Identity Metadata
                </h3>

                <div className="space-y-3 text-xs">
                  <div>
                    <span className="text-slate-500 uppercase tracking-wider block mb-1">Evidence ID</span>
                    <span className="font-mono text-sm text-blue-300 font-semibold break-all">{evidence.id}</span>
                  </div>

                  <div className="flex justify-between border-t border-white/[0.04] pt-2">
                    <span className="text-slate-500 uppercase tracking-wider">Case Reference</span>
                    <span className="font-mono text-white font-medium">{evidence.caseId}</span>
                  </div>

                  <div className="flex justify-between border-t border-white/[0.04] pt-2">
                    <span className="text-slate-500 uppercase tracking-wider">Evidence Type</span>
                    <span className="text-slate-300 font-medium">{evidence.evidenceType}</span>
                  </div>

                  <div className="flex justify-between border-t border-white/[0.04] pt-2">
                    <span className="text-slate-500 uppercase tracking-wider">Registration Date</span>
                    <span className="text-slate-400 font-mono">
                      {new Date(evidence.registeredAt * 1000).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Integrity Card */}
              <div className="bg-slate-900/50 border border-white/[0.06] rounded-xl p-5 backdrop-blur-sm space-y-4">
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-2">
                  <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-slate-400">
                    Cryptographic Integrity
                  </h3>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
                    SHA-256
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 text-[10px] uppercase tracking-wider block mb-1">On-Chain Fingerprint</span>
                  <code className="font-mono text-[11px] text-emerald-400 bg-slate-950 p-2.5 rounded border border-white/[0.06] block break-all leading-relaxed">
                    {evidence.evidenceHash}
                  </code>
                </div>

                {/* Interactive Verification */}
                <div className="pt-2 border-t border-white/[0.04] space-y-3">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300 block">
                    Verify File Integrity
                  </span>

                  <label className="block w-full text-center px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-medium cursor-pointer border border-white/[0.06] transition-colors">
                    {verifying ? 'Calculating SHA-256...' : 'Upload File to Compare Fingerprint'}
                    <input type="file" onChange={handleVerifyFile} disabled={verifying} className="hidden" />
                  </label>

                  {verifyResult && (
                    <div className={`p-3 rounded-lg border text-xs space-y-1 ${
                      verifyResult.match
                        ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                        : 'bg-red-500/10 border-red-500/20 text-red-300'
                    }`}>
                      <div className="font-semibold uppercase tracking-wider flex items-center gap-2">
                        {verifyResult.match ? '✓ MATCH DETECTED' : '✗ INTEGRITY VIOLATION'}
                      </div>
                      <p className="text-[11px] opacity-80">
                        {verifyResult.match
                          ? 'Supplied file hash matches the on-chain registered fingerprint exactly.'
                          : 'Supplied file hash differs from on-chain registered fingerprint.'}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Column 2: State Visualization & Custody Controls (4 cols) */}
            <div className="lg:col-span-4 space-y-6">
              <div className="bg-slate-900/50 border border-white/[0.06] rounded-xl p-5 backdrop-blur-sm space-y-6">
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                  <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-slate-400">
                    Custody Lifecycle
                  </h3>
                  <StatusBadge state={evidence.state} size="sm" />
                </div>

                {/* Vertical 7-state pipeline */}
                <div className="px-2">
                  <StateVisualization currentStateIndex={evidence.stateIndex} />
                </div>

                {/* Custodian details */}
                <div className="bg-slate-950/60 p-4 rounded-xl border border-white/[0.04] space-y-2">
                  <span className="text-[10px] uppercase tracking-[0.18em] text-slate-500 font-semibold block">
                    Current Custodian
                  </span>
                  <div className="text-sm font-semibold text-white">
                    {resolveAddress(evidence.currentCustodian)}
                  </div>
                  <div className="font-mono text-[10px] text-slate-500 break-all">
                    {evidence.currentCustodian}
                  </div>
                </div>

                {/* State Transition Actions — hidden for Auditor; contract still rejects Auditor mutations */}
                {!isAuditor && (
                <div className="pt-2 border-t border-white/[0.06] space-y-3">
                  <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-400 block">
                    Protocol Lifecycle Actions
                  </span>

                  {/* Actions according to current state */}
                  {evidence.state === 'REGISTERED' && (
                    <button
                      onClick={() => handleLifecycleAction('assign')}
                      disabled={actionLoading}
                      className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold uppercase tracking-wider shadow-lg shadow-blue-600/20 cursor-pointer"
                    >
                      Assign Initial Custody →
                    </button>
                  )}

                  {evidence.state === 'IN_CUSTODY' && (
                    <button
                      onClick={() => navigate('/transfer')}
                      className="w-full py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold uppercase tracking-wider shadow-lg shadow-amber-600/20 cursor-pointer"
                    >
                      Initiate Custody Transfer →
                    </button>
                  )}

                  {evidence.state === 'TRANSFER_REQUESTED' && (
                    <div className="space-y-2">
                      <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300">
                        Transfer pending recipient acknowledgement.
                      </div>
                      <button
                        onClick={() => navigate('/transfer')}
                        className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold uppercase tracking-wider shadow-lg shadow-emerald-600/20 cursor-pointer"
                      >
                        Accept Custody Transfer →
                      </button>
                    </div>
                  )}

                  {evidence.state === 'RECEIVED' && (
                    <div className="space-y-2">
                      <button
                        onClick={() => navigate('/transfer')}
                        className="w-full py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold uppercase tracking-wider shadow-lg shadow-amber-600/20 cursor-pointer"
                      >
                        Initiate Onward Custody Transfer →
                      </button>
                      <button
                        onClick={() => handleLifecycleAction('beginAnalysis')}
                        disabled={actionLoading}
                        className="w-full py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold uppercase tracking-wider shadow-lg shadow-violet-600/20 cursor-pointer"
                      >
                        Begin Forensic Analysis →
                      </button>
                    </div>
                  )}

                  {evidence.state === 'UNDER_ANALYSIS' && (
                    <button
                      onClick={() => handleLifecycleAction('completeAnalysis')}
                      disabled={actionLoading}
                      className="w-full py-2.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold uppercase tracking-wider shadow-lg shadow-teal-600/20 cursor-pointer"
                    >
                      Complete Forensic Analysis →
                    </button>
                  )}

                  {evidence.state === 'ANALYSIS_COMPLETE' && (
                    <button
                      onClick={() => handleLifecycleAction('archive')}
                      disabled={actionLoading}
                      className="w-full py-2.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
                    >
                      Archive Evidence →
                    </button>
                  )}

                  {evidence.state === 'ARCHIVED' && (
                    <div className="p-3 rounded-lg bg-slate-800 text-center text-xs text-slate-400 font-medium">
                      Evidence lifecycle complete. Item archived on-chain.
                    </div>
                  )}
                </div>
                )}
                {isAuditor && (
                  <div className="pt-2 border-t border-white/[0.06] p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-200">
                    Auditor is read-only. Lifecycle actions are not shown. The contract would reject Auditor mutations even if this UI were bypassed.
                  </div>
                )}
              </div>
            </div>

            {/* Column 3: Complete Provenance Timeline (4 cols) */}
            <div className="lg:col-span-4 space-y-6">
              <div className="bg-slate-900/50 border border-white/[0.06] rounded-xl p-5 backdrop-blur-sm space-y-4">
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                  <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-slate-400">
                    Provenance Audit Log
                  </h3>
                  <span className="text-[10px] font-mono text-slate-500">{timeline.length} events</span>
                </div>

                <div className="text-[11px] text-slate-400 leading-relaxed italic border-b border-white/[0.04] pb-3">
                  "Everything that happened to this evidence is traceable on-chain."
                </div>

                <Timeline events={timeline} identities={identities} />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
