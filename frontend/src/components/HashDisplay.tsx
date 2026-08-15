import { useState } from 'react';

interface Props {
  hash: string;
  label?: string;
  full?: boolean;
}

export default function HashDisplay({ hash, label, full = false }: Props) {
  const [copied, setCopied] = useState(false);

  const displayHash = full ? hash : hash.length > 18 ? `${hash.slice(0, 10)}…${hash.slice(-8)}` : hash;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(hash);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="group">
      {label && (
        <span className="text-[10px] uppercase tracking-[0.15em] text-slate-500 font-medium block mb-1">
          {label}
        </span>
      )}
      <div className="flex items-center gap-2">
        <code className="font-mono text-sm text-slate-300 bg-slate-800/50 px-2.5 py-1 rounded border border-white/[0.04] select-all">
          {displayHash}
        </code>
        <button
          onClick={handleCopy}
          className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-500 hover:text-slate-300 p-1"
          title="Copy full hash"
        >
          {copied ? (
            <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}
