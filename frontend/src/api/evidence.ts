import { apiGet, apiPostForm } from './client';

export interface Evidence {
  id: string;
  caseId: string;
  evidenceHash: string;
  evidenceType: string;
  state: string;
  stateIndex: number;
  currentCustodian: string;
  registeredAt: number;
  exists: boolean;
  pendingTransferId: number;
}

export interface TimelineEvent {
  type: string;
  evidenceId: string;
  timestamp: number;
  blockNumber: number;
  txHash: string;
  fromState?: string;
  toState?: string;
  actor?: string;
  sender?: string;
  recipient?: string;
  transferId?: number;
  caseId?: string;
  evidenceHash?: string;
  evidenceType?: string;
  initialCustodian?: string;
  analyst?: string;
  custodian?: string;
}

export interface RegisterResult {
  success: boolean;
  evidenceId: string;
  evidenceLabel: string;
  caseId: string;
  evidenceType: string;
  sha256: string;
  evidenceHash: string;
  initialCustodian: string;
  initialCustodianName: string;
  transaction: { hash: string; blockNumber: number; gasUsed: string };
}

export interface VerifyResult {
  success: boolean;
  match: boolean;
  suppliedHash: string;
  registeredHash: string;
  status: string;
}

export function registerEvidence(formData: FormData): Promise<RegisterResult> {
  return apiPostForm('/api/evidence/register', formData);
}

export function getEvidence(evidenceId: string): Promise<{ success: boolean; evidence: Evidence }> {
  return apiGet(`/api/evidence/${evidenceId}`);
}

export function getEvidenceTimeline(evidenceId: string): Promise<{ success: boolean; timeline: TimelineEvent[] }> {
  return apiGet(`/api/evidence/${evidenceId}/timeline`);
}

export function verifyEvidence(evidenceId: string, file: File): Promise<VerifyResult> {
  const formData = new FormData();
  formData.append('file', file);
  return apiPostForm(`/api/evidence/${evidenceId}/verify`, formData);
}

export function getAllEvidence(): Promise<{ success: boolean; evidence: Evidence[] }> {
  return apiGet('/api/evidence-list');
}
