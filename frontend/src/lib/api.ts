import { supabase } from './supabase';
const API = (process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api').replace(/\/$/, '');
export async function api(path: string, options: RequestInit = {}) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  const response = await fetch(`${API}/${path}`, {
    ...options,
    signal: controller.signal,
    headers: {'Content-Type':'application/json', ...(token ? {Authorization:`Bearer ${token}`} : {}), ...(options.headers || {})}
  }).finally(() => clearTimeout(timer));
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof body === 'object' ? JSON.stringify(body) : 'Request failed');
  return body;
}
