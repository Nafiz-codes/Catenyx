import { useIdentity } from '../context/IdentityContext';
import { getOperatorToken, setOperatorToken } from '../api/client';
import { bindSession } from '../api/identity';
import { useState } from 'react';

const ROLE_COLORS: Record<string, string> = {
  INVESTIGATOR: 'text-blue-400',
  FORENSIC_LAB: 'text-emerald-400',
  FORENSIC_ANALYST: 'text-violet-400',
  AUDITOR: 'text-amber-400',
  NONE: 'text-red-400',
};

const ROLE_BG: Record<string, string> = {
  INVESTIGATOR: 'bg-blue-500/10 border-blue-500/20',
  FORENSIC_LAB: 'bg-emerald-500/10 border-emerald-500/20',
  FORENSIC_ANALYST: 'bg-violet-500/10 border-violet-500/20',
  AUDITOR: 'bg-amber-500/10 border-amber-500/20',
  NONE: 'bg-red-500/10 border-red-500/20',
};

export default function IdentitySelector() {
  const { identities, activeIdentity, setActiveIdentity, sessionError } = useIdentity();
  const [operatorToken, setOperatorTokenField] = useState(getOperatorToken());

  if (!activeIdentity) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 mb-2">
        <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        <span className="text-[11px] uppercase tracking-[0.15em] text-slate-500 font-medium">
          Active Identity
        </span>
      </div>

      <select
        value={activeIdentity.name}
        onChange={(e) => {
          const id = identities.find(i => i.name === e.target.value);
          if (id) setActiveIdentity(id);
        }}
        className="w-full bg-slate-800/50 border border-white/[0.06] rounded-lg px-3 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-blue-500/50 transition-colors cursor-pointer appearance-none"
      >
        {identities.map(id => (
          <option key={id.name} value={id.name}>{id.name}</option>
        ))}
      </select>

      <div className={`rounded-lg border p-3 ${ROLE_BG[activeIdentity.role]}`}>
        <div className="flex items-center justify-between mb-2">
          <span className={`text-xs font-semibold uppercase tracking-wider ${ROLE_COLORS[activeIdentity.role]}`}>
            {activeIdentity.role === 'NONE' ? 'NO ROLE' : activeIdentity.role.replace('_', ' ')}
          </span>
        </div>
        <div className="font-mono text-[11px] text-slate-400 break-all leading-relaxed">
          {activeIdentity.address}
        </div>
      </div>

      <p className="text-[10px] text-slate-600 leading-relaxed">
        Server session is bound to this identity. Write APIs ignore a client <code>identity</code> field. Keys stay on the backend.
      </p>
      {sessionError && (
        <p className="text-[10px] text-red-400 leading-relaxed">{sessionError}</p>
      )}
      <input
        type="password"
        value={operatorToken}
        placeholder="Operator token (optional)"
        onChange={(e) => {
          setOperatorTokenField(e.target.value);
          setOperatorToken(e.target.value);
        }}
        onBlur={() => {
          if (activeIdentity) bindSession(activeIdentity.name).catch(() => {});
        }}
        className="w-full bg-slate-800/50 border border-white/[0.06] rounded-lg px-3 py-1.5 text-[11px] text-slate-300 focus:outline-none focus:border-blue-500/50"
      />
    </div>
  );
}
