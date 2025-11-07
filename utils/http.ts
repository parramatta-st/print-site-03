export async function fetchJson(url: string, options: RequestInit & { timeoutMs?: number } = {}) {
  const { timeoutMs = 10000, ...rest } = options;
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...rest, signal: ac.signal });
    const text = await res.text();
    let data: any = {};
    try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text }; }
    if (!res.ok) {
      const err = new Error(`HTTP ${res.status}`);
      (err as any).status = res.status;
      (err as any).body = data;
      throw err;
    }
    return data;
  } finally {
    clearTimeout(t);
  }
}
