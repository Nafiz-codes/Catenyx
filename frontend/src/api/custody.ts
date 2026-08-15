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
}

export function assignInitialCustody(identity: string, evidenceId: string): Promise<CustodyResult> {
  return apiPost('/api/custody/assign', { identity, evidenceId });
}

export function requestTransfer(identity: string, evidenceId: string, recipientName: string): Promise<CustodyResult> {
  return apiPost('/api/custody/transfer/request', { identity, evidenceId, recipientName });
}

export function getTransferDetails(transferId: number): Promise<{ success: boolean; transfer: TransferRecord }> {
  return apiGet(`/api/custody/transfer/${transferId}`);
}

export function acceptTransfer(identity: string, transferId: number): Promise<CustodyResult> {
  return apiPost('/api/custody/transfer/accept', { identity, transferId });
}

export function beginAnalysis(identity: string, evidenceId: string): Promise<CustodyResult> {
  return apiPost('/api/custody/analysis/begin', { identity, evidenceId });
}

export function completeAnalysis(identity: string, evidenceId: string): Promise<CustodyResult> {
  return apiPost('/api/custody/analysis/complete', { identity, evidenceId });
}

export function archiveEvidence(identity: string, evidenceId: string): Promise<CustodyResult> {
  return apiPost('/api/custody/archive', { identity, evidenceId });
}
