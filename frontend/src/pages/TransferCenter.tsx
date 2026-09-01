import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllEvidence, type Evidence } from '../api/evidence';
import { requestTransfer, acceptTransfer, cancelTransfer, beginAnalysis, getTransferDetails, type CustodyResult, type TransferRecord } from '../api/custody';
import { getIdentities, type Identity } from '../api/identity';
import { useIdentity } from '../context/IdentityContext';
import StatusBadge from '../components/StatusBadge';
import TransactionResult from '../components/TransactionResult';
import ProtocolViolation from '../components/ProtocolViolation';

export default function TransferCenter() {
  const { activeIdentity } = useIdentity();
  const navigate = useNavigate();
  const isAuditor = activeIdentity?.role === 'AUDITOR';

  const [evidenceList, setEvidenceList] = useState<Evidence[]>([]);
  const [identities, setIdentities] = useState<Identity[]>([]);
  const [selectedEvidenceId, setSelectedEvidenceId] = useState<string>('');
  const [recipientName, setRecipientName] = useState<string>('Forensic Analyst');
  const [pendingTransfer, setPendingTransfer] = useState<TransferRecord | null>(null);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [result, setResult] = useState<CustodyResult | null>(null);
  const [resultKind, setResultKind] = useState<'request' | 'accept' | 'cancel' | 'analysis' | null>(null);
  const [errorInfo, setErrorInfo] = useState<any>(null);

  const loadData = async () => {
    try {
      const [evRes, idRes] = await Promise.all([getAllEvidence(), getIdentities()]);
      const list = evRes.evidence || [];
      setEvidenceList(list);
      const ids = idRes.identities || [];
      setIdentities(ids);

      if (list.length > 0 && !selectedEvidenceId) {
        const pending = list.find(e => e.state === 'TRANSFER_REQUESTED') || list.find(e => e.state === 'IN_CUSTODY') || list[0];
        setSelectedEvidenceId(pending.id);
      }
    } catch (err) {
      console.error('Failed to load transfer center data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const selectedEvidence = evidenceList.find(e => e.id === selectedEvidenceId);

  // Fetch pending transfer record if evidence is in TRANSFER_REQUESTED state
  useEffect(() => {
    if (selectedEvidence && selectedEvidence.state === 'TRANSFER_REQUESTED' && selectedEvidence.pendingTransferId > 0) {
      getTransferDetails(selectedEvidence.pendingTransferId)
        .then(res => setPendingTransfer(res.transfer))
        .catch(err => console.error('Failed to fetch pending transfer:', err));
    } else {
      setPendingTransfer(null);
    }
  }, [selectedEvidenceId, selectedEvidence?.state, selectedEvidence?.pendingTransferId]);

  // Valid recipients exclude NONE role and current custodian
  const validRecipients = identities.filter(
    (i) => i.role !== 'NONE' && i.address?.toLowerCase() !== selectedEvidence?.currentCustodian?.toLowerCase()
  );

  // Synchronize recipientName to a valid candidate
  useEffect(() => {
    if (validRecipients.length > 0) {
      const isValid = validRecipients.some((r) => r.name === recipientName);
      if (!isValid) {
        const preferred = validRecipients.find((r) => r.role === 'FORENSIC_ANALYST') || validRecipients[0];
        setRecipientName(preferred.name);
      }
    }
  }, [selectedEvidenceId, selectedEvidence?.currentCustodian, identities]);

  const resolveAddress = (addr: string) => {
    if (!addr) return '—';
    const found = identities.find(i => i.address?.toLowerCase() === addr?.toLowerCase());
    return found ? `${found.name} (${found.role})` : `${addr.slice(0, 6)}…${addr.slice(-4)}`;
  };

  // Solidity guards mirroring:
  // 1. requestTransfer() requires state IN_CUSTODY or RECEIVED AND msg.sender == currentCustodian
  const canRequestTransferFromState = Boolean(
    selectedEvidence &&
    (selectedEvidence.state === 'IN_CUSTODY' || selectedEvidence.state === 'RECEIVED')
  );

  const isCurrentCustodianActive = Boolean(
    activeIdentity &&
    selectedEvidence &&
    activeIdentity.address?.toLowerCase() === selectedEvidence.currentCustodian?.toLowerCase()
  );

  const isStage1Enabled = Boolean(
    selectedEvidence &&
    canRequestTransferFromState &&
    selectedEvidence.pendingTransferId === 0 &&
    isCurrentCustodianActive &&
    !actionLoading
  );

  // 2. acceptTransfer() requires state == TRANSFER_REQUESTED AND msg.sender == designatedRecipient
  const isDesignatedRecipientActive = Boolean(
    activeIdentity &&
    pendingTransfer &&
    activeIdentity.address?.toLowerCase() === pendingTransfer.recipient?.toLowerCase()
  );

  const isStage2Enabled = Boolean(
    selectedEvidence &&
    selectedEvidence.state === 'TRANSFER_REQUESTED' &&
    selectedEvidence.pendingTransferId > 0 &&
    isDesignatedRecipientActive &&
    !actionLoading
  );

  const isCancelEnabled = Boolean(
    selectedEvidence &&
    selectedEvidence.state === 'TRANSFER_REQUESTED' &&
    selectedEvidence.pendingTransferId > 0 &&
    isCurrentCustodianActive &&
    pendingTransfer &&
    !pendingTransfer.cancelled &&
    !pendingTransfer.accepted &&
    !actionLoading
  );

  // 3. beginAnalysis() requires state == RECEIVED AND msg.sender == currentCustodian AND hasRole(FORENSIC_ANALYST)
  const canBeginAnalysisInReceived = Boolean(
    selectedEvidence &&
    selectedEvidence.state === 'RECEIVED' &&
    isCurrentCustodianActive &&
    activeIdentity?.role === 'FORENSIC_ANALYST' &&
    !actionLoading
  );

  // Stage 1: Request Transfer
  const handleRequestTransfer = async () => {
    if (!selectedEvidence || !activeIdentity) return;
    setActionLoading(true);
    setResult(null);
    setResultKind(null);
    setErrorInfo(null);

    try {
      const res = await requestTransfer(selectedEvidence.id, recipientName);
      setResult(res);
      setResultKind('request');
      await loadData();
    } catch (err: any) {
      setErrorInfo(err);
    } finally {
      setActionLoading(false);
    }
  };

  // Stage 2: Accept Transfer
  const handleAcceptTransfer = async () => {
    if (!selectedEvidence || !activeIdentity || selectedEvidence.pendingTransferId === 0) return;
    setActionLoading(true);
    setResult(null);
    setResultKind(null);
    setErrorInfo(null);

    try {
      const res = await acceptTransfer(selectedEvidence.pendingTransferId);
      setResult(res);
      setResultKind('accept');
      await loadData();
    } catch (err: any) {
      setErrorInfo(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelTransfer = async () => {
    if (!selectedEvidence || !activeIdentity || selectedEvidence.pendingTransferId === 0) return;
    const confirmed = window.confirm(
      'Cancel this pending transfer? Custody stays with you. The original request remains on the ledger and cannot later be accepted.'
    );
    if (!confirmed) return;
    setActionLoading(true);
    setResult(null);
    setResultKind(null);
    setErrorInfo(null);

    try {
      const res = await cancelTransfer(selectedEvidence.pendingTransferId);
      setResult(res);
      setResultKind('cancel');
      await loadData();
    } catch (err: any) {
      setErrorInfo(err);
    } finally {
      setActionLoading(false);
    }
  };

  // Action: Begin Analysis from RECEIVED state
  const handleBeginAnalysis = async () => {
    if (!selectedEvidence || !activeIdentity) return;
    setActionLoading(true);
    setResult(null);
    setResultKind(null);
    setErrorInfo(null);

    try {
      const res = await beginAnalysis(selectedEvidence.id);
      setResult(res);
      setResultKind('analysis');
      await loadData();
    } catch (err: any) {
      setErrorInfo(err);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="border-b border-white/[0.06] pb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white uppercase">Custody Transfer Center</h2>
          <p className="text-sm text-slate-400 mt-1">
            Bilateral custody transfer protocol requiring outgoing request and incoming acknowledgement
          </p>
        </div>

        {/* Evidence selector */}
        {evidenceList.length > 0 && (
          <div className="flex items-center gap-3">
            <span className="text-xs uppercase tracking-wider text-slate-400 font-medium">Evidence Item:</span>
            <select
              value={selectedEvidenceId}
              onChange={(e) => {
                setSelectedEvidenceId(e.target.value);
                setResult(null);
                setResultKind(null);
                setErrorInfo(null);
              }}
              className="bg-slate-800 border border-white/[0.1] rounded-lg px-3.5 py-2 text-xs font-mono text-white focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              {evidenceList.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.caseId} ({item.state})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {isAuditor && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-200 text-xs">
          Auditor — Read-Only Oversight. Transfer request, accept, and cancel controls are hidden.
          The contract rejects Auditor transfer mutations even if invoked directly.
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center text-slate-500 text-sm">Loading custody state...</div>
      ) : !selectedEvidence ? (
        <div className="py-12 text-center text-slate-400">No evidence items registered.</div>
      ) : (
        <>
          {/* Transaction Result */}
          {result && (
            <TransactionResult
              success={true}
              title={
                resultKind === 'cancel'
                  ? 'Pending transfer cancelled'
                  : `Operation Confirmed: ${result.evidence.state}`
              }
              message={
                resultKind === 'cancel'
                  ? `Custody remains with ${resolveAddress(result.evidence.currentCustodian)}. State restored to ${result.evidence.state}. The cancelled request cannot be accepted.`
                  : `Current Custodian is now: ${resolveAddress(result.evidence.currentCustodian)}`
              }
              transaction={result.transaction}
              onDismiss={() => {
                setResult(null);
                setResultKind(null);
              }}
            />
          )}

          {/* Error / Protocol Rejection */}
          {errorInfo && (
            <ProtocolViolation
              result={errorInfo}
              onDismiss={() => setErrorInfo(null)}
            />
          )}

          {/* Transfer Visual Pipeline Header */}
          <div className="bg-slate-900/60 border border-white/[0.06] rounded-xl p-6 backdrop-blur-sm space-y-6">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
              <div className="space-y-1">
                <div className="text-[10px] uppercase tracking-[0.2em] font-semibold text-blue-400">
                  Custody Transfer Workflow
                </div>
                <div className="text-base font-bold text-white font-mono">{selectedEvidence.id}</div>
              </div>
              <StatusBadge state={selectedEvidence.state} />
            </div>

            {/* Visual 3-Stage Transfer Flow Diagram */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
              {/* Box 1: Current Custodian */}
              <div className="bg-slate-950/60 border border-blue-500/20 rounded-xl p-4 space-y-2">
                <span className="text-[10px] uppercase tracking-widest font-semibold text-blue-400 block">
                  CURRENT CUSTODIAN
                </span>
                <div className="text-sm font-semibold text-white">
                  {resolveAddress(selectedEvidence.currentCustodian)}
                </div>
                <div className="text-[10px] font-mono text-slate-500 truncate">
                  {selectedEvidence.currentCustodian}
                </div>
              </div>

              {/* Arrow 1 & Status */}
              <div className="flex flex-col items-center justify-center p-2 space-y-2">
                <div className={`text-xs uppercase tracking-widest font-semibold ${
                  selectedEvidence.state === 'TRANSFER_REQUESTED' ? 'text-amber-400' :
                  selectedEvidence.state === 'IN_CUSTODY' ? 'text-blue-400' :
                  selectedEvidence.state === 'RECEIVED' ? 'text-emerald-400' : 'text-slate-500'
                }`}>
                  {selectedEvidence.state === 'TRANSFER_REQUESTED' ? 'TRANSFER REQUESTED' :
                   selectedEvidence.state === 'IN_CUSTODY' ? 'READY FOR TRANSFER' :
                   selectedEvidence.state === 'RECEIVED' ? 'CUSTODY RECEIVED' : selectedEvidence.state}
                </div>
                <div className="w-full flex items-center justify-center">
                  <div className={`h-0.5 flex-1 ${
                    selectedEvidence.state === 'TRANSFER_REQUESTED' ? 'bg-gradient-to-r from-blue-500 to-amber-500' :
                    selectedEvidence.state === 'RECEIVED' ? 'bg-emerald-500' : 'bg-slate-700'
                  }`}></div>
                  <svg className={`w-6 h-6 -ml-1 shrink-0 ${
                    selectedEvidence.state === 'TRANSFER_REQUESTED' ? 'text-amber-400' :
                    selectedEvidence.state === 'RECEIVED' ? 'text-emerald-400' : 'text-slate-600'
                  }`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </div>
                <span className="text-[10px] text-slate-400">
                  {selectedEvidence.pendingTransferId > 0 ? `Transfer ID #${selectedEvidence.pendingTransferId}` : 'Protocol State Machine'}
                </span>
              </div>

              {/* Box 3: Designated Recipient */}
              <div className={`border rounded-xl p-4 space-y-2 ${
                selectedEvidence.state === 'TRANSFER_REQUESTED'
                  ? 'bg-amber-500/[0.05] border-amber-500/30'
                  : 'bg-slate-950/30 border-white/[0.04]'
              }`}>
                <span className="text-[10px] uppercase tracking-widest font-semibold text-slate-400 block">
                  DESIGNATED RECIPIENT
                </span>
                <div className="text-sm font-semibold text-white">
                  {selectedEvidence.state === 'TRANSFER_REQUESTED'
                    ? (pendingTransfer ? resolveAddress(pendingTransfer.recipient) : 'Awaiting Acknowledgement')
                    : canRequestTransferFromState
                    ? recipientName
                    : '—'}
                </div>
                <div className="text-[10px] text-slate-500">
                  {selectedEvidence.state === 'TRANSFER_REQUESTED' ? 'Must call acceptTransfer()' :
                   canRequestTransferFromState ? 'Nominated for Stage 1' : 'No active transfer'}
                </div>
              </div>
            </div>

            {/* Protocol State Guidance Banners */}
            {selectedEvidence.state === 'TRANSFER_REQUESTED' && (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                <svg className="w-6 h-6 text-amber-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                <div>
                  <div className="font-bold uppercase tracking-wider text-amber-200">
                    CUSTODY HAS NOT CHANGED
                  </div>
                  <div className="text-slate-300 text-[11px] mt-0.5">
                    Custody remains with <strong>{resolveAddress(selectedEvidence.currentCustodian)}</strong> until designated recipient <strong>{pendingTransfer ? resolveAddress(pendingTransfer.recipient) : 'designated participant'}</strong> accepts on-chain.
                  </div>
                </div>
                </div>
                {isCancelEnabled ? (
                  <button
                    onClick={handleCancelTransfer}
                    disabled={actionLoading}
                    className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold uppercase tracking-wider shadow-lg shadow-orange-600/20 shrink-0 cursor-pointer"
                  >
                    {actionLoading ? 'Broadcasting...' : 'Cancel pending transfer'}
                  </button>
                ) : isCurrentCustodianActive ? null : (
                  <span className="text-[11px] text-slate-500 italic shrink-0">
                    Only the current custodian may cancel
                  </span>
                )}
              </div>
            )}

            {selectedEvidence.state === 'RECEIVED' && (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <svg className="w-6 h-6 text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <div className="font-bold uppercase tracking-wider text-emerald-200">
                      CUSTODY RECEIVED BY {resolveAddress(selectedEvidence.currentCustodian)}
                    </div>
                    <div className="text-slate-300 text-[11px] mt-0.5">
                      Current custodian may request an onward transfer (Lab → Analyst) or, if the custodian is a Forensic Analyst, begin analysis.
                    </div>
                  </div>
                </div>

                {canBeginAnalysisInReceived ? (
                  <button
                    onClick={handleBeginAnalysis}
                    disabled={actionLoading}
                    className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold uppercase tracking-wider shadow-lg shadow-violet-600/20 shrink-0 cursor-pointer"
                  >
                    {actionLoading ? 'Broadcasting...' : 'Begin Forensic Analysis →'}
                  </button>
                ) : isCurrentCustodianActive ? (
                  <span className="text-[11px] text-amber-300 italic shrink-0">
                    (Onward transfer to Forensic Analyst, then begin analysis)
                  </span>
                ) : null}
              </div>
            )}

            {selectedEvidence.state === 'REGISTERED' && (
              <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700 text-slate-300 text-xs flex items-center justify-between gap-4">
                <span>Evidence is REGISTERED. Initial custody must be assigned on Evidence Passport before transfers can be requested.</span>
                <button
                  onClick={() => navigate(`/evidence/${selectedEvidence.id}`)}
                  className="px-3 py-1.5 rounded bg-blue-600/30 text-blue-300 border border-blue-500/30 text-xs font-medium shrink-0"
                >
                  Go to Evidence Passport →
                </button>
              </div>
            )}
          </div>

          {!isAuditor && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Card 1: Request Transfer */}
            <div className={`bg-slate-900/50 border rounded-xl p-6 backdrop-blur-sm space-y-4 ${
              isStage1Enabled ? 'border-blue-500/30' : 'border-white/[0.06] opacity-50'
            }`}>
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-slate-300">
                  Stage 1: Request Transfer
                </h3>
                <span className="text-[10px] text-slate-500 font-mono">Requires IN_CUSTODY or RECEIVED</span>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                The current custodian initiates a custody transfer by nominating an authorized recipient participant.
              </p>

              {/* Status explanation when Stage 1 is disabled */}
              {!isStage1Enabled && (
                <div className="p-2.5 rounded-lg bg-slate-950/60 border border-white/[0.04] text-[11px] text-slate-400 space-y-1">
                  <div className="font-semibold text-slate-300 uppercase tracking-wider text-[10px]">
                    Stage 1 Unavailable
                  </div>
                  <div>
                    {!canRequestTransferFromState ? (
                      <span>Current state <strong>{selectedEvidence.state}</strong> does not permit transfer requests. Contract requires <strong>IN_CUSTODY</strong> or <strong>RECEIVED</strong>.</span>
                    ) : !isCurrentCustodianActive ? (
                      <span>Active identity <strong>({activeIdentity?.name})</strong> is not the current custodian <strong>({resolveAddress(selectedEvidence.currentCustodian)})</strong>.</span>
                    ) : (
                      <span>Transfer request is already pending.</span>
                    )}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs uppercase tracking-wider text-slate-400 font-medium mb-2">
                  Select Recipient Participant
                </label>
                <select
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  disabled={!isStage1Enabled}
                  className="w-full bg-slate-800 border border-white/[0.08] rounded-lg px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {validRecipients.map((id) => (
                    <option key={id.name} value={id.name}>
                      {id.name} ({id.role})
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={handleRequestTransfer}
                disabled={!isStage1Enabled}
                className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-600 text-white text-xs font-semibold uppercase tracking-wider shadow-lg shadow-blue-600/20 cursor-pointer transition-colors disabled:cursor-not-allowed"
              >
                {actionLoading ? 'Broadcasting to EVM...' : 'Submit Transfer Request →'}
              </button>
            </div>

            {/* Card 2: Accept Transfer */}
            <div className={`bg-slate-900/50 border rounded-xl p-6 backdrop-blur-sm space-y-4 ${
              isStage2Enabled ? 'border-emerald-500/30' : 'border-white/[0.06] opacity-50'
            }`}>
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <h3 className="text-xs uppercase tracking-[0.2em] font-bold text-slate-300">
                  Stage 2: Accept Custody
                </h3>
                <span className="text-[10px] text-slate-500 font-mono">Requires TRANSFER_REQUESTED State</span>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                The designated recipient confirms receipt of evidence. Custody will transition to RECEIVED on-chain.
              </p>

              {/* Status explanation when Stage 2 is disabled */}
              {!isStage2Enabled && (
                <div className="p-2.5 rounded-lg bg-slate-950/60 border border-white/[0.04] text-[11px] text-slate-400 space-y-1">
                  <div className="font-semibold text-slate-300 uppercase tracking-wider text-[10px]">
                    Stage 2 Unavailable
                  </div>
                  <div>
                    {selectedEvidence.state !== 'TRANSFER_REQUESTED' ? (
                      <span>Current state <strong>{selectedEvidence.state}</strong> does not have an active pending transfer request.</span>
                    ) : !isDesignatedRecipientActive ? (
                      <span>Active identity <strong>({activeIdentity?.name})</strong> is not the designated recipient <strong>({pendingTransfer ? resolveAddress(pendingTransfer.recipient) : 'recipient'})</strong>. Switch identity to accept.</span>
                    ) : (
                      <span>No transfer pending.</span>
                    )}
                  </div>
                </div>
              )}

              <div className="bg-slate-950/60 p-3 rounded-lg border border-white/[0.04] text-xs space-y-1">
                <div className="text-slate-500">Active Identity Sending Transaction:</div>
                <div className="font-semibold text-emerald-400">
                  {activeIdentity?.name} ({activeIdentity?.role})
                </div>
              </div>

              <button
                onClick={handleAcceptTransfer}
                disabled={!isStage2Enabled}
                className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-600 text-white text-xs font-semibold uppercase tracking-wider shadow-lg shadow-emerald-600/20 cursor-pointer transition-colors disabled:cursor-not-allowed"
              >
                {actionLoading ? 'Broadcasting Acknowledgement...' : 'ACCEPT CUSTODY NOW →'}
              </button>
            </div>
          </div>
          )}
        </>
      )}
    </div>
  );
}
