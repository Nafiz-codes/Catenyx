import { apiGet, apiPost } from './client';
import type { Evidence } from './evidence';

export interface CustodyResult {
  success: boolean;
  evidence: Evidence;
  transfer?: any;
  transaction: { hash: string; blockNumber: number; gasUsed: string };
  error?: string;
  errorName?: string;
  rule?: string;
}

export interface TransferRecord {
  id: number;
  evidenceId: string;
  sender: string;
  recipient: string;
  requestedAt: number;
  acceptedAt: number;
  accepted: boolean;
  cancelled: boolean;
}

export function assignInitialCustody(evidenceId: string): Promise<CustodyResult> {
  return apiPost('/api/custody/assign', { evidenceId });
}

export function requestTransfer(evidenceId: string, recipientName: string): Promise<CustodyResult> {
  return apiPost('/api/custody/transfer/request', { evidenceId, recipientName });
}

export function getTransferDetails(transferId: number): Promise<{ success: boolean; transfer: TransferRecord }> {
  return apiGet(`/api/custody/transfer/${transferId}`);
}

export function acceptTransfer(transferId: number): Promise<CustodyResult> {
  return apiPost('/api/custody/transfer/accept', { transferId });
}

export function cancelTransfer(transferId: number): Promise<CustodyResult> {
  return apiPost('/api/custody/transfer/cancel', { transferId });
}

export function beginAnalysis(evidenceId: string): Promise<CustodyResult> {
  return apiPost('/api/custody/analysis/begin', { evidenceId });
}

export function completeAnalysis(evidenceId: string): Promise<CustodyResult> {
  return apiPost('/api/custody/analysis/complete', { evidenceId });
}

export function archiveEvidence(evidenceId: string): Promise<CustodyResult> {
  return apiPost('/api/custody/archive', { evidenceId });
}
