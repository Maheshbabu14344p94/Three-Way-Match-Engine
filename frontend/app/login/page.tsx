'use client';
import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { login } from '../../services/api';
import { setToken } from '../../lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('reviewer');
  const [password, setPassword] = useState('reviewer');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  useEffect(() => { if (localStorage.getItem('match_token')) router.replace('/'); }, [router]);
  async function submit(e: FormEvent) { e.preventDefault(); setLoading(true); setError(''); try { const result = await login(username, password); setToken(result.token); router.replace('/'); } catch (err) { setError(err instanceof Error ? err.message : 'Login failed'); } finally { setLoading(false); } }
  return <main className="min-h-screen grid place-items-center bg-[#f4f7f8] p-6">
    <form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <div className="mb-8"><div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#0d8f82] text-white font-bold">3W</div><h1 className="text-2xl font-bold">Three-Way Match</h1><p className="mt-1 text-sm text-slate-500">Sign in to reconcile procurement documents.</p></div>
      <label className="block text-sm font-semibold">Username<input value={username} onChange={e => setUsername(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-[#0d8f82]" /></label>
      <label className="mt-4 block text-sm font-semibold">Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-[#0d8f82]" /></label>
      {error && <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      <button disabled={loading} className="mt-6 w-full rounded-lg bg-[#0d8f82] px-4 py-3 font-semibold text-white disabled:opacity-60">{loading ? 'Signing in…' : 'Sign in'}</button>
      <p className="mt-4 text-xs text-slate-400">Mock authentication is intentionally used for this assignment.</p>
    </form>
  </main>;
}
