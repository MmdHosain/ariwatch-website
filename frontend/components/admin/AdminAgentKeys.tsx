"use client";
import { FormEvent, useEffect, useState } from 'react';
import { apiRequest, getPublicApiBaseUrl } from '../../services/api';

interface AgentKey {
  id: string; name: string; keyPrefix: string; role: string;
  lastUsedAt: string | null; expiresAt: string | null; revokedAt: string | null; createdAt: string;
}

export function AdminAgentKeys({ lang }: { lang: string }) {
  const fa = lang === 'fa';
  const [keys, setKeys] = useState<AgentKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [expiresInDays, setExpiresInDays] = useState('90');
  const [creating, setCreating] = useState(false);
  const [revoking, setRevoking] = useState('');
  const [createdToken, setCreatedToken] = useState('');
  const [copied, setCopied] = useState<'token' | 'mcp' | ''>('');

  useEffect(() => {
    apiRequest<AgentKey[]>('/api/admin/agent-keys', { authenticated: true })
      .then(setKeys).catch(cause => setError(cause.message)).finally(() => setLoading(false));
  }, []);

  const createKey = async (event: FormEvent) => {
    event.preventDefault();
    setCreating(true); setError(''); setCreatedToken('');
    try {
      const res = await apiRequest<{ key: AgentKey; token: string }>('/api/admin/agent-keys', {
        method: 'POST', authenticated: true, body: { name: name.trim(), expiresInDays: expiresInDays ? Number(expiresInDays) : null },
      });
      setCreatedToken(res.token);
      setKeys(current => [res.key, ...current]);
      setName('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create agent key');
    } finally { setCreating(false); }
  };

  const revokeKey = async (item: AgentKey) => {
    if (!window.confirm(fa ? `کلید «${item.name}» باطل شود؟` : `Revoke key "${item.name}"?`)) return;
    setRevoking(item.id); setError('');
    try {
      const updated = await apiRequest<AgentKey>(`/api/admin/agent-keys/${item.id}`, { method: 'DELETE', authenticated: true });
      setKeys(current => current.map(k => (k.id === item.id ? updated : k)));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not revoke key');
    } finally { setRevoking(''); }
  };

  const mcpEndpoint = `${getPublicApiBaseUrl().replace(/\/+$/, '')}/mcp`;
  const mcpSnippet = createdToken ? JSON.stringify({
    mcpServers: {
      'ariwatch-catalog': {
        url: mcpEndpoint,
        headers: { Authorization: `Bearer ${createdToken}` },
      },
    },
  }, null, 2) : '';

  const copyText = async (value: string, kind: 'token' | 'mcp') => {
    await navigator.clipboard.writeText(value);
    setCopied(kind);
    setTimeout(() => setCopied(''), 2500);
  };

  const statusOf = (item: AgentKey) => {
    if (item.revokedAt) return { label: fa ? 'باطل‌شده' : 'Revoked', cls: 'bg-red-100 text-red-800' };
    if (item.expiresAt && new Date(item.expiresAt).getTime() <= Date.now()) return { label: fa ? 'منقضی' : 'Expired', cls: 'bg-amber-100 text-amber-800' };
    return { label: fa ? 'فعال' : 'Active', cls: 'bg-emerald-100 text-emerald-800' };
  };
  const fmt = (value: string | null) => value ? new Date(value).toLocaleString(fa ? 'fa-IR' : 'en-US') : (fa ? '—' : 'Never');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl mb-2">{fa ? 'کلیدهای دسترسی ایجنت هوش مصنوعی' : 'AI Agent API Keys'}</h1>
        <p className="text-sm text-gray-600">
          {fa
            ? 'کلیدهای ساخته‌شده فقط دسترسی مدیریت محصولات و کاتالوگ (staff_catalog) دارند و امکان مشاهده یا تغییر سفارش‌ها، کاربران و تنظیمات فروشگاه را ندارند.'
            : 'Keys are strictly scoped to catalog management (staff_catalog). Agents can add, update, and remove products/prices, with no access to orders, users, or store settings.'}
        </p>
      </div>
      {error && <p role="alert" className="bg-red-50 border border-red-200 text-red-800 p-4 text-sm">{error}</p>}
      {createdToken && (
        <div className="bg-emerald-50 border border-emerald-300 p-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <strong className="text-emerald-900 text-sm">
              {fa ? 'کلید با موفقیت ساخته شد (فقط همین یک‌بار نمایش داده می‌شود):' : 'API Key created (shown only once — copy it now):'}
            </strong>
            <button type="button" onClick={() => setCreatedToken('')} className="text-xs underline text-emerald-900">{fa ? 'بستن' : 'Dismiss'}</button>
          </div>
          <div className="flex items-center gap-2">
            <code dir="ltr" className="flex-1 bg-white border px-3 py-2 text-xs font-mono break-all">{createdToken}</code>
            <button type="button" onClick={() => void copyText(createdToken, 'token')} className="bg-black text-white px-3 py-2 text-xs">
              {copied === 'token' ? (fa ? 'کپی شد' : 'Copied') : (fa ? 'کپی کلید' : 'Copy Key')}
            </button>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-emerald-900 font-medium">
                {fa
                  ? 'تنظیم آماده MCP از راه دور (بدون نیاز به فایل یا کد سایت — مناسب Antigravity / Claude / Cursor):'
                  : 'Ready-to-use Remote MCP config (HTTPS — no local files or codebase needed):'}
              </span>
              <button type="button" onClick={() => void copyText(mcpSnippet, 'mcp')} className="text-xs underline text-emerald-900">
                {copied === 'mcp' ? (fa ? 'کپی شد' : 'Copied') : (fa ? 'کپی JSON' : 'Copy JSON')}
              </button>
            </div>
            <pre dir="ltr" className="bg-white border p-3 text-xs font-mono overflow-x-auto">{mcpSnippet}</pre>
          </div>
        </div>
      )}
      <form onSubmit={e => void createKey(e)} className="bg-white border p-5 flex flex-wrap items-end gap-4">
        <div className="flex-1 min-w-[220px]">
          <label className="block text-xs font-medium mb-1">{fa ? 'نام ایجنت / کلید' : 'Agent / Key Name'}</label>
          <input value={name} onChange={e => setName(e.target.value)} required minLength={2} maxLength={100}
            placeholder={fa ? 'مثلاً: Antigravity Catalog Agent' : 'e.g. Antigravity Catalog Agent'} className="w-full border px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">{fa ? 'انقضا' : 'Expiration'}</label>
          <select value={expiresInDays} onChange={e => setExpiresInDays(e.target.value)} className="border px-3 py-2 text-sm bg-white">
            <option value="30">{fa ? '۳۰ روز' : '30 days'}</option>
            <option value="90">{fa ? '۹۰ روز' : '90 days'}</option>
            <option value="365">{fa ? '۱ سال' : '1 year'}</option>
            <option value="">{fa ? 'بدون انقضا' : 'Never expires'}</option>
          </select>
        </div>
        <button type="submit" disabled={creating} className="bg-black text-white px-5 py-2 text-sm disabled:opacity-50">
          {creating ? (fa ? 'در حال ساخت…' : 'Creating…') : (fa ? 'ساخت کلید جدید' : 'Create Agent Key')}
        </button>
      </form>
      {loading ? <p className="text-sm">{fa ? 'در حال بارگذاری…' : 'Loading…'}</p> : (
        <div className="overflow-x-auto bg-white border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="text-start p-3">{fa ? 'نام' : 'Name'}</th>
                <th className="text-start p-3">{fa ? 'پیشوند کلید' : 'Prefix'}</th>
                <th className="text-start p-3">{fa ? 'دسترسی' : 'Scope'}</th>
                <th className="text-start p-3">{fa ? 'آخرین استفاده' : 'Last used'}</th>
                <th className="text-start p-3">{fa ? 'انقضا' : 'Expires'}</th>
                <th className="text-start p-3">{fa ? 'وضعیت' : 'Status'}</th>
                <th className="text-end p-3">{fa ? 'عملیات' : 'Action'}</th>
              </tr>
            </thead>
            <tbody>
              {!keys.length && <tr><td colSpan={7} className="p-6 text-center text-gray-500">{fa ? 'هنوز کلیدی ساخته نشده است.' : 'No agent keys created yet.'}</td></tr>}
              {keys.map(item => {
                const st = statusOf(item);
                return (
                  <tr key={item.id} className="border-b">
                    <td className="p-3 font-medium">{item.name}</td>
                    <td className="p-3 font-mono text-xs" dir="ltr">{item.keyPrefix}…</td>
                    <td className="p-3 font-mono text-xs" dir="ltr">{item.role}</td>
                    <td className="p-3 text-xs text-gray-600">{fmt(item.lastUsedAt)}</td>
                    <td className="p-3 text-xs text-gray-600">{item.expiresAt ? fmt(item.expiresAt) : (fa ? 'ندارد' : 'Never')}</td>
                    <td className="p-3"><span className={`px-2 py-0.5 text-xs rounded ${st.cls}`}>{st.label}</span></td>
                    <td className="p-3 text-end">
                      {!item.revokedAt && (
                        <button type="button" disabled={revoking === item.id} onClick={() => void revokeKey(item)}
                          className="text-xs text-red-700 hover:underline disabled:opacity-50">{fa ? 'ابطال کلید' : 'Revoke'}</button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
