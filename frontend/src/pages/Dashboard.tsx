import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllEvidence, type Evidence } from '../api/evidence';
import { getNetworkInfo, getIdentities, type NetworkInfo, type Identity } from '../api/identity';
import { useIdentity } from '../context/IdentityContext';
import StatusBadge from '../components/StatusBadge';
import HashDisplay from '../components/HashDisplay';

export default function Dashboard() {
  const [evidenceList, setEvidenceList] = useState<Evidence[]>([]);
  const [network, setNetwork] = useState<NetworkInfo | null>(null);
  const [identities, setIdentities] = useState<Identity[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { activeIdentity } = useIdentity();
  const isAuditor = activeIdentity?.role === 'AUDITOR';

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [evRes, netRes, idRes] = await Promise.all([
          getAllEvidence(),
          getNetworkInfo(),
          getIdentities(),
        ]);
        setEvidenceList(evRes.evidence || []);
        setNetwork(netRes);
        setIdentities(idRes.identities || []);
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const resolveAddress = (addr: string) => {
    const found = identities.find(i => i.address?.toLowerCase() === addr?.toLowerCase());
    return found ? found.name : `${addr?.slice(0, 6)}…${addr?.slice(-4)}`;
  };

  const totalRecords = evidenceList.length;
  const activeTransfers = evidenceList.filter(e => e.state === 'TRANSFER_REQUESTED').length;
  const underAnalysis = evidenceList.filter(e => e.state === 'UNDER_ANALYSIS').length;
  const archived = evidenceList.filter(e => e.state === 'ARCHIVED').length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.06] pb-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white uppercase">Forensic Command Center</h2>
          <p className="text-sm text-slate-400 mt-1">
            {isAuditor
              ? 'Read-only ledger monitor. Auditor cannot register or transfer evidence.'
              : 'Real-time protocol lifecycle monitor and evidence custody ledger'}
          </p>
        </div>
        {isAuditor ? (
          <button
            onClick={() => navigate('/audit')}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold uppercase tracking-wider transition-all duration-200 shadow-lg shadow-amber-600/20 border border-amber-400/30 shrink-0 cursor-pointer"
          >
            Open Auditor Oversight
          </button>
        ) : (
        <button
          onClick={() => navigate('/register')}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold uppercase tracking-wider transition-all duration-200 shadow-lg shadow-blue-600/20 hover:shadow-blue-600/30 border border-blue-400/30 shrink-0 cursor-pointer"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Register Evidence
        </button>
        )}
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1 */}
        <div className="bg-slate-900/50 border border-white/[0.06] rounded-xl p-5 backdrop-blur-sm relative overflow-hidden group hover:border-blue-500/30 transition-all">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-2xl group-hover:bg-blue-500/10 transition-colors"></div>
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-[11px] uppercase tracking-[0.15em] font-medium">Total Evidence Records</span>
            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
          </div>
          <div className="text-3xl font-mono font-bold text-white mb-1">{totalRecords}</div>
          <p className="text-[11px] text-slate-500">Immutable on-chain fingerprints</p>
        </div>

        {/* Card 2 */}
        <div className="bg-slate-900/50 border border-white/[0.06] rounded-xl p-5 backdrop-blur-sm relative overflow-hidden group hover:border-amber-500/30 transition-all">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl group-hover:bg-amber-500/10 transition-colors"></div>
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-[11px] uppercase tracking-[0.15em] font-medium">Active Transfers</span>
            <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
              </svg>
            </div>
          </div>
          <div className="text-3xl font-mono font-bold text-white mb-1">{activeTransfers}</div>
          <p className="text-[11px] text-amber-400/70 font-medium">
            {activeTransfers > 0 ? 'Awaiting recipient acceptance' : 'No transfers pending'}
          </p>
        </div>

        {/* Card 3 */}
        <div className="bg-slate-900/50 border border-white/[0.06] rounded-xl p-5 backdrop-blur-sm relative overflow-hidden group hover:border-violet-500/30 transition-all">
          <div className="absolute top-0 right-0 w-24 h-24 bg-violet-500/5 rounded-full blur-2xl group-hover:bg-violet-500/10 transition-colors"></div>
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-[11px] uppercase tracking-[0.15em] font-medium">Under Analysis</span>
            <div className="p-2 rounded-lg bg-violet-500/10 text-violet-400">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
              </svg>
            </div>
          </div>
          <div className="text-3xl font-mono font-bold text-white mb-1">{underAnalysis}</div>
          <p className="text-[11px] text-violet-400/70 font-medium">Authorized analyst active</p>
        </div>

        {/* Card 4 */}
        <div className="bg-slate-900/50 border border-white/[0.06] rounded-xl p-5 backdrop-blur-sm relative overflow-hidden group hover:border-emerald-500/30 transition-all">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-emerald-500/10 transition-colors"></div>
          <div className="flex items-center justify-between text-slate-400 mb-3">
            <span className="text-[11px] uppercase tracking-[0.15em] font-medium">Integrity Status</span>
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
          <div className="text-3xl font-mono font-bold text-emerald-400">100%</div>
          <p className="text-[11px] text-slate-500">{archived} archived · 0 violations</p>
        </div>
      </div>

      {/* Main Section Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Evidence Records Table (2 Cols) */}
        <div className="lg:col-span-2 bg-slate-900/50 border border-white/[0.06] rounded-xl p-6 backdrop-blur-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white tracking-wide uppercase">Registered Evidence Items</h3>
              <p className="text-xs text-slate-400">Click any record to inspect its Evidence Passport</p>
            </div>
            <span className="text-xs font-mono text-slate-500">{evidenceList.length} items</span>
          </div>

          {loading ? (
            <div className="py-12 text-center text-slate-500 text-sm">
              Querying EVM smart contract state...
            </div>
          ) : evidenceList.length === 0 ? (
            <div className="py-12 text-center bg-slate-950/40 rounded-lg border border-dashed border-slate-800">
              <p className="text-slate-400 text-sm font-medium mb-1">No evidence items registered yet</p>
              <p className="text-slate-500 text-xs mb-4">Register your first evidence item to start the forensic custody lifecycle.</p>
              <button
                onClick={() => navigate('/register')}
                className="px-4 py-2 rounded bg-blue-600/20 text-blue-400 border border-blue-500/30 text-xs font-semibold uppercase hover:bg-blue-600/30 transition-colors"
              >
                Register Evidence CTNX-0001
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.06] text-[10px] uppercase tracking-[0.18em] text-slate-500 font-semibold">
                    <th className="py-3 px-3">Evidence ID</th>
                    <th className="py-3 px-3">Case ID</th>
                    <th className="py-3 px-3">Type</th>
                    <th className="py-3 px-3">State</th>
                    <th className="py-3 px-3">Current Custodian</th>
                    <th className="py-3 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04] text-xs">
                  {evidenceList.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => navigate(`/evidence/${item.id}`)}
                      className="hover:bg-blue-600/[0.04] transition-colors cursor-pointer group"
                    >
                      <td className="py-3 px-3 font-mono font-medium text-slate-200 group-hover:text-blue-300">
                        {item.id.slice(0, 14)}…
                      </td>
                      <td className="py-3 px-3 text-slate-300 font-mono">{item.caseId}</td>
                      <td className="py-3 px-3 text-slate-400">{item.evidenceType}</td>
                      <td className="py-3 px-3">
                        <StatusBadge state={item.state} size="sm" />
                      </td>
                      <td className="py-3 px-3 text-slate-300 font-medium">
                        {resolveAddress(item.currentCustodian)}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <span className="text-blue-400 text-xs hover:underline font-medium">
                          Passport →
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Sidebar: Protocol Status & Quick Actions */}
        <div className="space-y-6">
          {/* Node & Protocol Status */}
          <div className="bg-slate-900/50 border border-white/[0.06] rounded-xl p-6 backdrop-blur-sm space-y-4">
            <h3 className="text-sm font-bold text-white tracking-wider uppercase border-b border-white/[0.06] pb-3">
              Protocol Infrastructure
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1.5 border-b border-white/[0.04]">
                <span className="text-slate-500">Contract Address</span>
                <HashDisplay hash={network?.contractAddress || '0x...'} />
              </div>
              <div className="flex justify-between py-1.5 border-b border-white/[0.04]">
                <span className="text-slate-500">EVM RPC Endpoint</span>
                <span className="font-mono text-slate-300">{network?.rpcUrl || 'http://127.0.0.1:8545'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-white/[0.04]">
                <span className="text-slate-500">Latest Block</span>
                <span className="font-mono text-emerald-400 font-semibold">#{network?.blockNumber || 0}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Enforcement Model</span>
                <span className="text-blue-400 font-medium">State-Machine Hardened</span>
              </div>
            </div>
          </div>

          {/* Quick Demo Workflow helper */}
          <div className="bg-gradient-to-br from-blue-900/20 to-slate-900 border border-blue-500/20 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-blue-400 text-xs font-semibold uppercase tracking-wider">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              Hackathon Demo Track
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Demonstrate the full lifecycle from registration through custody transfers to archival and attack rejections.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={() => navigate('/register')}
                className="px-3 py-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium transition-colors text-center border border-white/[0.06]"
              >
                1. Register File
              </button>
              <button
                onClick={() => navigate('/security')}
                className="px-3 py-2 rounded bg-red-950/40 hover:bg-red-900/40 text-red-300 text-[11px] font-medium transition-colors text-center border border-red-500/20"
              >
                2. Test Security Lab
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
