import { apiGet } from './client';

export interface Identity {
  name: string;
  role: string;
  roleIndex: number;
  address: string;
}

export interface NetworkInfo {
  success: boolean;
  chainId: number;
  blockNumber: number;
  rpcUrl: string;
  contractAddress: string;
}

export function getIdentities(): Promise<{ success: boolean; identities: Identity[] }> {
  return apiGet('/api/identities');
}

export function getNetworkInfo(): Promise<NetworkInfo> {
  return apiGet('/api/network');
}
