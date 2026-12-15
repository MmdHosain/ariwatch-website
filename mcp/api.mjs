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
