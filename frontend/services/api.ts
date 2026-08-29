import { apiFetch } from '../lib/api';
import type { Document, MatchResult, SkuMaster, Summary } from '../types';

export const getMatch = (po: string) => apiFetch<{ success: boolean; data: MatchResult }>(`/match/${encodeURIComponent(po)}`);
export const getSummary = (po: string) => apiFetch<{ success: boolean; data: Summary }>(`/summary/${encodeURIComponent(po)}`);
export const getDocuments = (po: string) => apiFetch<{ success: boolean; data: Document[] }>(`/documents?poNumber=${encodeURIComponent(po)}`);
export const getSkus = () => apiFetch<{ success: boolean; data: SkuMaster[] }>('/masters/sku');
export const login = (username: string, password: string) => apiFetch<{ token: string; user: { username: string } }>('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) });
export async function uploadDocument(file: File, documentType: string) {
  const form = new FormData(); form.append('file', file); form.append('documentType', documentType);
  return apiFetch('/documents/upload', { method: 'POST', body: form });
}
export const createSku = (payload: Partial<SkuMaster>) => apiFetch('/masters/sku', { method: 'POST', body: JSON.stringify(payload) });
export const updateSku = (id: string, payload: Partial<SkuMaster>) => apiFetch(`/masters/sku/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
export const deleteSku = (id: string) => apiFetch(`/masters/sku/${id}`, { method: 'DELETE' });
