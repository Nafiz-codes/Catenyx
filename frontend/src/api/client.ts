const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const SESSION_KEY = 'catenyx-session';
const OPERATOR_KEY = 'catenyx-operator-token';

export function getSessionToken(): string {
  return sessionStorage.getItem(SESSION_KEY) || '';
}

export function setSessionToken(token: string) {
  if (token) sessionStorage.setItem(SESSION_KEY, token);
  else sessionStorage.removeItem(SESSION_KEY);
}

export function getOperatorToken(): string {
  return sessionStorage.getItem(OPERATOR_KEY) || '';
}

export function setOperatorToken(token: string) {
  if (token) sessionStorage.setItem(OPERATOR_KEY, token);
  else sessionStorage.removeItem(OPERATOR_KEY);
}

function sessionHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = { ...extra };
  const session = getSessionToken();
  if (session) headers['X-Catenyx-Session'] = session;
  const operator = getOperatorToken();
  if (operator) headers['X-Catenyx-Operator'] = operator;
  return headers;
}

export async function apiGet<T = any>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, { headers: sessionHeaders() });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw body;
  }
  return res.json();
}

export async function apiPost<T = any>(path: string, body?: any): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: sessionHeaders({ 'Content-Type': 'application/json' }),
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok && !data.success) throw data;
  return data;
}

export async function apiPostForm<T = any>(path: string, formData: FormData): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: sessionHeaders(),
    body: formData,
  });
  const data = await res.json();
  if (!res.ok && !data.success) throw data;
  return data;
}
