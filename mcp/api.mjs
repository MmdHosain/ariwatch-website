import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootEnvPath = resolve(dirname(fileURLToPath(import.meta.url)), '../.env');

function loadRootEnv() {
  let content;
  try {
    content = readFileSync(rootEnvPath, 'utf8');
  } catch {
    return;
  }
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    if (!['ARIWATCH_API_URL', 'ARIWATCH_AGENT_KEY'].includes(key)) continue;
    if (process.env[key] !== undefined && process.env[key] !== '') continue;
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

loadRootEnv();

const apiUrl = () => (process.env.ARIWATCH_API_URL || 'http://localhost:4000').replace(/\/+$/, '');
const agentKey = () => (process.env.ARIWATCH_AGENT_KEY || '').trim();

export async function callApi(path, { method = 'GET', body } = {}) {
  const key = agentKey();
  if (!key) {
    throw new Error('ARIWATCH_AGENT_KEY environment variable is not set');
  }
  const headers = {
    Authorization: `Bearer ${key}`,
    Accept: 'application/json',
  };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  const response = await fetch(`${apiUrl()}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  });
  if (response.status === 204) {
    return { success: true };
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = data?.error || `HTTP ${response.status} ${response.statusText}`;
    throw new Error(message);
  }
  return data;
}
