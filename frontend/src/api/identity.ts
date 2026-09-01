import { apiGet, apiPost, setSessionToken, getOperatorToken } from './client';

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

export function bindSession(identity: string): Promise<{
  success: boolean;
  sessionId: string;
  identity: string;
  role: string;
  address: string;
}> {
  return apiPost('/api/session', { identity, operatorToken: getOperatorToken() || undefined }).then((res) => {
    if (res.sessionId) setSessionToken(res.sessionId);
    return res;
  });
}
