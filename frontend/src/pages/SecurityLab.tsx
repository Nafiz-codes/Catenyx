import { useState, useEffect } from 'react';
import { getAllEvidence, type Evidence } from '../api/evidence';
import {
  unauthorizedTransfer,
  wrongRecipient,
  invalidTransition,
  tamperedEvidence,
  type SecurityResult,
} from '../api/security';
import ProtocolViolation from '../components/ProtocolViolation';

export default function SecurityLab() {
  const [evidenceList, setEvidenceList] = useState<Evidence[]>([]);
  const [selectedEvidenceId, setSelectedEvidenceId] = useState<string>('');
  const [loading, setLoading] = useState(true);

  // Attack results state
  const [attackResults, setAttackResults] = useState<Record<string, SecurityResult | null>>({});
  const [attacking, setAttacking] = useState<Record<string, boolean>>({});

  useEffect(() => {
    getAllEvidence()
      .then((res) => {
        const list = res.evidence || [];
        setEvidenceList(list);
        if (list.length > 0) setSelectedEvidenceId(list[0].id);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const runAttack = async (attackKey: string, runner: () => Promise<SecurityResult>) => {
    setAttacking((prev) => ({ ...prev, [attackKey]: true }));
    setAttackResults((prev) => ({ ...prev, [attackKey]: null }));

    try {
      const res = await runner();
      setAttackResults((prev) => ({ ...prev, [attackKey]: res }));
    } catch (err: any) {
      setAttackResults((prev) => ({
        ...prev,
        [attackKey]: {
          success: false,
          rejected: true,
          attack: attackKey,
          description: 'Attack invocation failed',
          message: err.message || 'Execution error',
        },
      }));
    } finally {
      setAttacking((prev) => ({ ...prev, [attackKey]: false }));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-white/[0.06] pb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] uppercase tracking-[0.2em] font-semibold text-red-400">HACKATHON DEMO</span>
            <span className="text-slate-600">•</span>
            <span className="text-xs text-slate-400">Smart Contract Rejection Bench</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white uppercase">Security Demonstration Lab</h2>
          <p className="text-sm text-slate-400 mt-1">
            Attempt malicious transactions directly against the EVM smart contract to verify protocol-layer enforcement.
          </p>
        </div>

        {/* Evidence selector */}
        {evidenceList.length > 0 && (
          <div className="flex items-center gap-3">
            <span className="text-xs uppercase tracking-wider text-slate-400 font-medium">Target Evidence:</span>
            <select
              value={selectedEvidenceId}
              onChange={(e) => setSelectedEvidenceId(e.target.value)}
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

      {/* Protocol Enforcement Banner */}
      <div className="bg-red-500/[0.03] border border-red-500/20 rounded-xl p-5 backdrop-blur-sm flex items-start gap-4">
        <div className="p-3 rounded-xl bg-red-500/10 text-red-400 shrink-0">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-red-200 uppercase tracking-wider">
            Smart Contract Is The Enforcement Boundary
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            The frontend does not simulate these rejections. Every button below broadcasts a live transaction to the Hardhat EVM node using an unauthorized account or invalid state parameter. The smart contract reverts with Solidity custom errors.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-500 text-sm">Loading security testbench...</div>
      ) : !selectedEvidenceId ? (
        <div className="py-12 text-center text-slate-400">Please register evidence first to test attacks.</div>
      ) : (
        /* Grid of 4 Attack Demonstration Cards */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Attack 1: Unauthorized Transfer */}
          <div className="bg-slate-900/50 border border-white/[0.06] rounded-xl p-6 backdrop-blur-sm space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <span className="text-xs uppercase tracking-[0.2em] font-bold text-slate-300">Attack 1</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono text-red-400 bg-red-500/10 border border-red-500/20">
                  Unauthorized()
                </span>
              </div>
              <h4 className="text-base font-bold text-white">Unauthorized Custody Transfer</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                An account that does NOT currently hold custody attempts to call <code className="text-red-300">requestTransfer()</code>.
              </p>
              <div className="bg-slate-950/60 p-3 rounded-lg border border-white/[0.04] text-[11px] font-mono text-slate-400 space-y-1">
                <div>Caller: Unauthorized Actor (0x8b3a...ffba)</div>
                <div>Target: {selectedEvidenceId.slice(0, 16)}…</div>
              </div>
            </div>

            <div className="space-y-4 pt-2">
              <button
                onClick={() => runAttack('unauthorized', () => unauthorizedTransfer(selectedEvidenceId))}
                disabled={attacking['unauthorized']}
                className="w-full py-2.5 rounded-lg bg-red-950/50 hover:bg-red-900/50 border border-red-500/30 text-red-300 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
              >
                {attacking['unauthorized'] ? 'Broadcasting Malicious Tx...' : 'Execute Unauthorized Transfer Attack'}
              </button>

              {attackResults['unauthorized'] && (
                <ProtocolViolation
                  result={attackResults['unauthorized']}
                  onDismiss={() => setAttackResults((prev) => ({ ...prev, unauthorized: null }))}
                />
              )}
            </div>
          </div>

          {/* Attack 2: Wrong Recipient Acceptance */}
          <div className="bg-slate-900/50 border border-white/[0.06] rounded-xl p-6 backdrop-blur-sm space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <span className="text-xs uppercase tracking-[0.2em] font-bold text-slate-300">Attack 2</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono text-red-400 bg-red-500/10 border border-red-500/20">
                  NotDesignatedRecipient()
                </span>
              </div>
              <h4 className="text-base font-bold text-white">Wrong Recipient Acceptance</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                An account other than the designated recipient attempts to call <code className="text-red-300">acceptTransfer()</code> for a pending transfer.
              </p>
              <div className="bg-slate-950/60 p-3 rounded-lg border border-white/[0.04] text-[11px] font-mono text-slate-400 space-y-1">
                <div>Caller: Forensic Analyst (Not recipient)</div>
                <div>Action: Intercept & accept transfer</div>
              </div>
            </div>

            <div className="space-y-4 pt-2">
              <button
                onClick={() => runAttack('wrongRecipient', () => wrongRecipient(1, 'Forensic Analyst'))}
                disabled={attacking['wrongRecipient']}
                className="w-full py-2.5 rounded-lg bg-red-950/50 hover:bg-red-900/50 border border-red-500/30 text-red-300 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
              >
                {attacking['wrongRecipient'] ? 'Broadcasting Malicious Tx...' : 'Execute Wrong Recipient Attack'}
              </button>

              {attackResults['wrongRecipient'] && (
                <ProtocolViolation
                  result={attackResults['wrongRecipient']}
                  onDismiss={() => setAttackResults((prev) => ({ ...prev, wrongRecipient: null }))}
                />
              )}
            </div>
          </div>

          {/* Attack 3: Invalid State Transition */}
          <div className="bg-slate-900/50 border border-white/[0.06] rounded-xl p-6 backdrop-blur-sm space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <span className="text-xs uppercase tracking-[0.2em] font-bold text-slate-300">Attack 3</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono text-red-400 bg-red-500/10 border border-red-500/20">
                  InvalidState()
                </span>
              </div>
              <h4 className="text-base font-bold text-white">Lifecycle State Transition Bypass</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Attempts to jump directly to <code className="text-red-300">completeAnalysis()</code> before the evidence has entered the required precursor state.
              </p>
              <div className="bg-slate-950/60 p-3 rounded-lg border border-white/[0.04] text-[11px] font-mono text-slate-400 space-y-1">
                <div>Attempted: completeAnalysis()</div>
                <div>Bypass: REGISTERED → ANALYSIS_COMPLETE</div>
              </div>
            </div>

            <div className="space-y-4 pt-2">
              <button
                onClick={() => runAttack('invalidState', () => invalidTransition(selectedEvidenceId, 'completeAnalysis'))}
                disabled={attacking['invalidState']}
                className="w-full py-2.5 rounded-lg bg-red-950/50 hover:bg-red-900/50 border border-red-500/30 text-red-300 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
              >
                {attacking['invalidState'] ? 'Broadcasting Malicious Tx...' : 'Execute Invalid State Attack'}
              </button>

              {attackResults['invalidState'] && (
                <ProtocolViolation
                  result={attackResults['invalidState']}
                  onDismiss={() => setAttackResults((prev) => ({ ...prev, invalidState: null }))}
                />
              )}
            </div>
          </div>

          {/* Attack 4: Tampered Evidence Detection */}
          <div className="bg-slate-900/50 border border-white/[0.06] rounded-xl p-6 backdrop-blur-sm space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <span className="text-xs uppercase tracking-[0.2em] font-bold text-slate-300">Attack 4</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono text-amber-400 bg-amber-500/10 border border-amber-500/20">
                  verifyIntegrity() == false
                </span>
              </div>
              <h4 className="text-base font-bold text-white">Modified Evidence Detection</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Calculates hash of altered evidence content and compares it against the registered fingerprint via smart contract view function.
              </p>
              <div className="bg-slate-950/60 p-3 rounded-lg border border-white/[0.04] text-[11px] font-mono text-slate-400 space-y-1">
                <div>Hash: SHA-256("TAMPERED_EVIDENCE_...")</div>
                <div>Contract Call: verifyIntegrity(id, tamperedHash)</div>
              </div>
            </div>

            <div className="space-y-4 pt-2">
              <button
                onClick={() => runAttack('tamperedEvidence', () => tamperedEvidence(selectedEvidenceId))}
                disabled={attacking['tamperedEvidence']}
                className="w-full py-2.5 rounded-lg bg-amber-950/50 hover:bg-amber-900/50 border border-amber-500/30 text-amber-300 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
              >
                {attacking['tamperedEvidence'] ? 'Evaluating Integrity...' : 'Execute Tampered Evidence Check'}
              </button>

              {attackResults['tamperedEvidence'] && (
                <ProtocolViolation
                  result={attackResults['tamperedEvidence']}
                  onDismiss={() => setAttackResults((prev) => ({ ...prev, tamperedEvidence: null }))}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
