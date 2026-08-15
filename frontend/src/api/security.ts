import { apiPost } from './client';

export interface SecurityResult {
  success: boolean;
  rejected: boolean;
  attack: string;
  description: string;
  errorName?: string;
  message: string;
  rule?: string;
  registeredHash?: string;
  tamperedHash?: string;
  status?: string;
  match?: boolean;
}

export function unauthorizedTransfer(evidenceId: string): Promise<SecurityResult> {
  return apiPost('/api/security/unauthorized-transfer', { evidenceId });
}

export function wrongRecipient(transferId: number, wrongIdentity?: string): Promise<SecurityResult> {
  return apiPost('/api/security/wrong-recipient', { transferId, wrongIdentity });
}

export function invalidTransition(evidenceId: string, action?: string, identity?: string): Promise<SecurityResult> {
  return apiPost('/api/security/invalid-transition', { evidenceId, action, identity });
}

export function tamperedEvidence(evidenceId: string): Promise<SecurityResult> {
  return apiPost('/api/security/tampered-evidence', { evidenceId });
}
