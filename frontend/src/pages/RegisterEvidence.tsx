import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { registerEvidence, type RegisterResult } from '../api/evidence';
import { useIdentity } from '../context/IdentityContext';
import TransactionResult from '../components/TransactionResult';

export default function RegisterEvidence() {
  const { activeIdentity, identities } = useIdentity();
  const navigate = useNavigate();

  if (activeIdentity?.role === 'AUDITOR') {
    return (
      <div className="max-w-2xl mx-auto bg-slate-900/50 border border-amber-500/20 rounded-xl p-8 text-center space-y-3">
        <h2 className="text-lg font-bold text-white uppercase">Registration is not available to Auditor</h2>
        <p className="text-sm text-slate-400">
          Auditor is read-only oversight. The contract rejects `registerEvidence` from this role even if a request is sent.
        </p>
        <button
          onClick={() => navigate('/audit')}
          className="px-4 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold uppercase tracking-wider"
        >
          Open Auditor Oversight
        </button>
      </div>
    );
  }

  const [file, setFile] = useState<File | null>(null);
  const [caseId, setCaseId] = useState('CASE-2026-001');
  const [evidenceLabel, setEvidenceLabel] = useState('CTNX-0001');
  const [evidenceType, setEvidenceType] = useState('Disk Image');
  const [initialCustodian, setInitialCustodian] = useState('Investigator');

  const [step, setStep] = useState<'IDLE' | 'HASHING' | 'REGISTERING' | 'CONFIRMED'>('IDLE');
  const [computedHash, setComputedHash] = useState<string>('');
  const [result, setResult] = useState<RegisterResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const evidenceTypes = [
    'Disk Image',
    'RAM Dump',
    'Mobile Device Backup',
    'Network Packet Capture (PCAP)',
    'Database Export',
    'Log Archives',
    'Encrypted Archive',
  ];

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) {
      setErrorMsg('Please select an evidence file to calculate SHA-256 fingerprint.');
      return;
    }
    if (!activeIdentity) {
      setErrorMsg('No active participant identity selected.');
      return;
    }

    setErrorMsg(null);
    setStep('HASHING');

    // Step 1: Hashing visual delay for demo visibility
    await new Promise(r => setTimeout(r, 600));

    // Calculate SHA-256 client side preview hash
    const arrayBuffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    setComputedHash('0x' + hashHex);

    setStep('REGISTERING');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('caseId', caseId);
      formData.append('evidenceLabel', evidenceLabel);
      formData.append('evidenceType', evidenceType);
      formData.append('initialCustodian', initialCustodian);

      const res = await registerEvidence(formData);
      setResult(res);
      setStep('CONFIRMED');
    } catch (err: any) {
      setStep('IDLE');
      setErrorMsg(err.error || err.message || 'Evidence registration failed on-chain.');
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="border-b border-white/[0.06] pb-6">
        <h2 className="text-2xl font-bold tracking-tight text-white uppercase">Register Digital Evidence</h2>
        <p className="text-sm text-slate-400 mt-1">
          Generate cryptographic SHA-256 fingerprint and register custody state on-chain
        </p>
      </div>

      {/* Registration Status Progression Bar */}
      <div className="bg-slate-900/60 border border-white/[0.06] rounded-xl p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-3 h-3 rounded-full ${
            step === 'HASHING' ? 'bg-amber-400 animate-ping' :
            step === 'REGISTERING' ? 'bg-blue-400 animate-ping' :
            step === 'CONFIRMED' ? 'bg-emerald-400' : 'bg-slate-600'
          }`} />
          <span className="text-xs uppercase tracking-widest font-semibold text-slate-300">
            Registration Status:
          </span>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs">
          <span className={`px-2.5 py-1 rounded ${step === 'HASHING' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'text-slate-600'}`}>
            1. HASHING
          </span>
          <span className="text-slate-700">→</span>
          <span className={`px-2.5 py-1 rounded ${step === 'REGISTERING' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' : 'text-slate-600'}`}>
            2. REGISTERING
          </span>
          <span className="text-slate-700">→</span>
          <span className={`px-2.5 py-1 rounded ${step === 'CONFIRMED' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'text-slate-600'}`}>
            3. CONFIRMED
          </span>
        </div>
      </div>

      {/* Main Registration Form */}
      {step === 'CONFIRMED' && result ? (
        <div className="space-y-6">
          <TransactionResult
            success={true}
            title="Evidence Registered Successfully"
            message={`Evidence ${result.evidenceLabel} has been stored on-chain under initial custody of ${result.initialCustodianName}`}
            transaction={result.transaction}
          />

          <div className="bg-slate-900/50 border border-white/[0.06] rounded-xl p-6 space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider border-b border-white/[0.06] pb-3">
              Generated Passport Summary
            </h3>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-500 uppercase tracking-wider block mb-1">Evidence ID</span>
                <span className="font-mono text-blue-300 font-semibold">{result.evidenceId}</span>
              </div>
              <div>
                <span className="text-slate-500 uppercase tracking-wider block mb-1">Case ID</span>
                <span className="font-mono text-slate-200">{result.caseId}</span>
              </div>
              <div className="col-span-2">
                <span className="text-slate-500 uppercase tracking-wider block mb-1">Cryptographic SHA-256 Fingerprint</span>
                <code className="font-mono text-emerald-400 bg-slate-950 p-2 rounded block break-all border border-emerald-500/20">
                  {result.evidenceHash}
                </code>
              </div>
            </div>

            <div className="pt-4 flex justify-end gap-3">
              <button
                onClick={() => {
                  setStep('IDLE');
                  setResult(null);
                  setFile(null);
                }}
                className="px-4 py-2 rounded bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs font-semibold uppercase tracking-wider"
              >
                Register Another
              </button>
              <button
                onClick={() => navigate(`/evidence/${result.evidenceId}`)}
                className="px-5 py-2 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold uppercase tracking-wider shadow-lg shadow-blue-600/20"
              >
                Go to Evidence Passport →
              </button>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleRegister} className="bg-slate-900/50 border border-white/[0.06] rounded-xl p-6 space-y-6 backdrop-blur-sm">
          {errorMsg && (
            <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-300 text-xs flex items-center gap-3">
              <svg className="w-5 h-5 text-red-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Form Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Case ID */}
            <div>
              <label className="block text-xs uppercase tracking-wider font-semibold text-slate-300 mb-2">
                Case Reference ID
              </label>
              <input
                type="text"
                value={caseId}
                onChange={(e) => setCaseId(e.target.value)}
                required
                className="w-full bg-slate-800/60 border border-white/[0.08] rounded-lg px-3.5 py-2.5 text-sm font-mono text-white focus:outline-none focus:border-blue-500/50"
                placeholder="CASE-2026-001"
              />
            </div>

            {/* Evidence Label */}
            <div>
              <label className="block text-xs uppercase tracking-wider font-semibold text-slate-300 mb-2">
                Evidence Identifier Label
              </label>
              <input
                type="text"
                value={evidenceLabel}
                onChange={(e) => setEvidenceLabel(e.target.value)}
                required
                className="w-full bg-slate-800/60 border border-white/[0.08] rounded-lg px-3.5 py-2.5 text-sm font-mono text-white focus:outline-none focus:border-blue-500/50"
                placeholder="CTNX-0001"
              />
            </div>

            {/* Evidence Type */}
            <div>
              <label className="block text-xs uppercase tracking-wider font-semibold text-slate-300 mb-2">
                Evidence Type
              </label>
              <select
                value={evidenceType}
                onChange={(e) => setEvidenceType(e.target.value)}
                className="w-full bg-slate-800/60 border border-white/[0.08] rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500/50 cursor-pointer"
              >
                {evidenceTypes.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            {/* Initial Custodian */}
            <div>
              <label className="block text-xs uppercase tracking-wider font-semibold text-slate-300 mb-2">
                Designated Initial Custodian
              </label>
              <select
                value={initialCustodian}
                onChange={(e) => setInitialCustodian(e.target.value)}
                className="w-full bg-slate-800/60 border border-white/[0.08] rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500/50 cursor-pointer"
              >
                {identities
                  .filter((i) => i.role !== 'NONE')
                  .map((identity) => (
                    <option key={identity.name} value={identity.name}>
                      {identity.name} ({identity.role})
                    </option>
                  ))}
              </select>
            </div>
          </div>

          {/* File Selector */}
          <div>
            <label className="block text-xs uppercase tracking-wider font-semibold text-slate-300 mb-2">
              Forensic Evidence File (Stays Off-Chain)
            </label>
            <div className="border-2 border-dashed border-slate-700/60 hover:border-blue-500/40 rounded-xl p-6 text-center transition-colors bg-slate-950/30">
              <input
                type="file"
                id="evidence-file"
                onChange={handleFileChange}
                className="hidden"
              />
              <label htmlFor="evidence-file" className="cursor-pointer block space-y-2">
                <div className="w-10 h-10 rounded-full bg-blue-500/10 text-blue-400 mx-auto flex items-center justify-center">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                </div>
                {file ? (
                  <div>
                    <span className="text-sm font-medium text-emerald-400 block">{file.name}</span>
                    <span className="text-xs text-slate-500">{(file.size / 1024).toFixed(1)} KB — Ready to hash</span>
                  </div>
                ) : (
                  <div>
                    <span className="text-sm font-medium text-slate-300 block">Click to select forensic image or file</span>
                    <span className="text-xs text-slate-500">SHA-256 fingerprint will be calculated locally</span>
                  </div>
                )}
              </label>
            </div>
          </div>

          {/* SHA-256 Hash Preview if generated */}
          {computedHash && (
            <div className="bg-slate-950/60 p-4 rounded-lg border border-emerald-500/20">
              <span className="text-[10px] uppercase tracking-widest text-emerald-400 font-semibold block mb-1">
                Calculated SHA-256 Fingerprint:
              </span>
              <code className="font-mono text-xs text-slate-200 break-all">{computedHash}</code>
            </div>
          )}

          {/* Protocol Privacy Notice */}
          <div className="p-3 bg-blue-500/[0.04] rounded-lg border border-blue-500/10 text-[11px] text-slate-400 flex items-center gap-2">
            <svg className="w-4 h-4 text-blue-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>
              <strong>Off-chain Privacy Enforced:</strong> The actual forensic file is stored off-chain. Only the cryptographic hash, metadata, and custody state are committed to the EVM ledger.
            </span>
          </div>

          {/* Submit Action */}
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-4 py-2.5 rounded-lg bg-slate-800 text-slate-400 hover:text-slate-200 text-xs font-semibold uppercase tracking-wider"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={step !== 'IDLE' || !file}
              className="px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-600 text-white text-xs font-semibold uppercase tracking-wider shadow-lg shadow-blue-600/20 transition-all cursor-pointer"
            >
              {step === 'HASHING' ? 'Calculating Hash...' : step === 'REGISTERING' ? 'Broadcasting to EVM...' : 'Calculate Hash & Register →'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
