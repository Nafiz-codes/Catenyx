import { useState, useEffect, type ChangeEvent } from 'react';
import { getAllEvidence, getEvidence, getEvidenceTimeline, verifyEvidence, type Evidence, type TimelineEvent } from '../api/evidence';
import { getTransferDetails, type TransferRecord } from '../api/custody';
import { getIdentities, type Identity } from '../api/identity';
import { useIdentity } from '../context/IdentityContext';
import StatusBadge from '../components/StatusBadge';
import Timeline from '../components/Timeline';
import HashDisplay from '../components/HashDisplay';

export default function AuditorOversight() {
  const { activeIdentity } = useIdentity();
  const isAuditor = activeIdentity?.role === 'AUDITOR';

  const [evidenceList, setEvidenceList] = useState<Evidence[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [evidence, setEvidence] = useState<Evidence | null>(null);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [pendingTransfer, setPendingTransfer] = useState<TransferRecord | null>(null);
  const [identities, setIdentities] = useState<Identity[]>([]);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<any>(null);

  useEffect(() => {
    Promise.all([getAllEvidence(), getIdentities()])
      .then(([evRes, idRes]) => {
        const list = evRes.evidence || [];
        setEvidenceList(list);
        setIdentities(idRes.identities || []);
        if (list.length > 0 && !selectedId) setSelectedId(list[0].id);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    setVerifyResult(null);
    setPendingTransfer(null);
    Promise.all([getEvidence(selectedId), getEvidenceTimeline(selectedId)])
      .then(([evRes, tmRes]) => {
        setEvidence(evRes.evidence);
        setTimeline(tmRes.timeline || []);
        const pendingId = evRes.evidence?.pendingTransferId;
        if (pendingId > 0) {
          getTransferDetails(pendingId)
            .then((res) => setPendingTransfer(res.transfer))
            .catch(() => setPendingTransfer(null));
        }
      })
      .catch(console.error);
  }, [selectedId]);

  const resolveAddress = (addr: string) => {
    const found = identities.find((i) => i.address?.toLowerCase() === addr?.toLowerCase());
    return found ? `${found.name} (${found.role})` : `${addr?.slice(0, 6)}…${addr?.slice(-4)}`;
  };

  const handleVerifyFile = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0] || !selectedId) return;
    setVerifying(true);
    setVerifyResult(null);
    try {
      setVerifyResult(await verifyEvidence(selectedId, e.target.files[0]));
    } catch (err: any) {
      setVerifyResult({ match: false, status: 'ERROR', error: err.message || 'Verification failed' });
    } finally {
      setVerifying(false);
      e.target.value = '';
    }
  };

  if (!isAuditor) {
    return (
      <div className="max-w-2xl mx-auto bg-slate-900/50 border border-white/[0.06] rounded-xl p-8 text-center space-y-3">
        <h2 className="text-lg font-bold text-white uppercase tracking-wide">Auditor — Read-Only Oversight</h2>
        <p className="text-sm text-slate-400">
          Switch the active identity to <strong className="text-amber-300">Auditor</strong> to open this workflow.
          Oversight does not grant custody or state-changing authority.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-white/[0.06] pb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-[10px] uppercase tracking-[0.2em] font-semibold text-amber-400 mb-1">
            Auditor — Read-Only Oversight
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white uppercase">Custody Record Inspection</h2>
          <p className="text-sm text-slate-400 mt-2 max-w-2xl">
            The Auditor can inspect the immutable custody record and verify evidence they are legitimately given.
            This role cannot register, transfer, analyze, archive, or administer participants. Hiding controls in the UI
            is not authorization — the contract rejects Auditor mutations.
          </p>
        </div>
        {evidenceList.length > 0 && (
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="bg-slate-800 border border-white/[0.1] rounded-lg px-3.5 py-2 text-xs font-mono text-white focus:outline-none focus:border-amber-500 cursor-pointer"
          >
            {evidenceList.map((item) => (
              <option key={item.id} value={item.id}>
                {item.caseId} ({item.state})
              </option>
            ))}
          </select>
        )}
      </div>

      {loading ? (
        <div className="py-16 text-center text-slate-500 text-sm">Loading on-chain records…</div>
      ) : !evidence ? (
        <div className="py-12 text-center text-slate-400 text-sm">No evidence registered on-chain yet.</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-900/50 border border-emerald-500/20 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
              <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-emerald-400">On-chain facts</h3>
              <StatusBadge state={evidence.state} size="sm" />
            </div>
            <p className="text-[11px] text-slate-500">
              Ledger metadata only. These fields come from the contract and event logs, not from the evidence file.
            </p>
            <dl className="space-y-3 text-xs">
              <div>
                <dt className="text-slate-500 uppercase tracking-wider mb-1">Evidence ID</dt>
                <dd className="font-mono text-blue-300 break-all">{evidence.id}</dd>
              </div>
              <div className="flex justify-between border-t border-white/[0.04] pt-2">
                <dt className="text-slate-500 uppercase tracking-wider">Case ID</dt>
                <dd className="font-mono text-white">{evidence.caseId}</dd>
              </div>
              <div className="flex justify-between border-t border-white/[0.04] pt-2">
                <dt className="text-slate-500 uppercase tracking-wider">Evidence type</dt>
                <dd className="text-slate-300">{evidence.evidenceType}</dd>
              </div>
              <div className="border-t border-white/[0.04] pt-2">
                <dt className="text-slate-500 uppercase tracking-wider mb-1">SHA-256 fingerprint</dt>
                <dd><HashDisplay hash={evidence.evidenceHash} full /></dd>
              </div>
              <div className="flex justify-between border-t border-white/[0.04] pt-2">
                <dt className="text-slate-500 uppercase tracking-wider">Current state</dt>
                <dd className="text-white font-medium">{evidence.state}</dd>
              </div>
              <div className="border-t border-white/[0.04] pt-2">
                <dt className="text-slate-500 uppercase tracking-wider mb-1">Current custodian</dt>
                <dd className="text-white">{resolveAddress(evidence.currentCustodian)}</dd>
                <dd className="font-mono text-[10px] text-slate-500 break-all mt-1">{evidence.currentCustodian}</dd>
              </div>
              <div className="flex justify-between border-t border-white/[0.04] pt-2">
                <dt className="text-slate-500 uppercase tracking-wider">Registered</dt>
                <dd className="font-mono text-slate-300">{new Date(evidence.registeredAt * 1000).toLocaleString()}</dd>
              </div>
            </dl>
            {pendingTransfer && (
              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-200">
                Pending transfer #{pendingTransfer.id}: {resolveAddress(pendingTransfer.sender)} → {resolveAddress(pendingTransfer.recipient)}
                {pendingTransfer.cancelled ? ' (cancelled)' : pendingTransfer.accepted ? ' (accepted)' : ' (awaiting accept)'}
              </div>
            )}
          </div>

          <div className="bg-slate-900/50 border border-slate-600/40 rounded-xl p-6 space-y-4">
            <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-slate-400 border-b border-white/[0.06] pb-3">
              Off-chain evidence
            </h3>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Actual evidence bytes are <strong className="text-slate-300">not</strong> stored on-chain and are{' '}
              <strong className="text-slate-300">not</strong> issued to the Auditor by this role. The Auditor may only
              hash a file they were separately given and compare it to the registered fingerprint.
            </p>
            <label className="block w-full text-center px-3 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-medium cursor-pointer border border-white/[0.06]">
              {verifying ? 'Hashing supplied file…' : 'Supply a file you were given — compare SHA-256'}
              <input type="file" onChange={handleVerifyFile} disabled={verifying} className="hidden" />
            </label>
            {verifyResult && (
              <div className={`p-3 rounded-lg border text-xs space-y-1 ${
                verifyResult.match
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                  : 'bg-red-500/10 border-red-500/20 text-red-300'
              }`}>
                <div className="font-semibold uppercase tracking-wider">
                  {verifyResult.match ? 'Integrity verified' : 'Integrity mismatch'}
                </div>
                <p className="text-[11px] opacity-80">
                  {verifyResult.match
                    ? 'The supplied file’s SHA-256 matches the on-chain fingerprint.'
                    : verifyResult.error || 'The supplied file’s SHA-256 differs from the on-chain fingerprint.'}
                </p>
              </div>
            )}
          </div>

          <div className="lg:col-span-2 bg-slate-900/50 border border-white/[0.06] rounded-xl p-6 space-y-3">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
              <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-slate-400">
                Custody and transfer history
              </h3>
              <span className="text-[10px] font-mono text-slate-500">{timeline.length} on-chain events</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Includes registration, state transitions, transfer requested / accepted / cancelled, analysis, and archive.
            </p>
            <Timeline events={timeline} identities={identities} />
          </div>
        </div>
      )}
    </div>
  );
}
