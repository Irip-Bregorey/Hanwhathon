export const endpoint = '/api/robot-guide';

export async function guideReply(local, question, { enabled, fetchReply = fetch, signal } = {}) {
  if (!enabled || !local.topic || signal?.aborted) return local;
  try {
    const timeout = AbortSignal.timeout(8000);
    const response = await fetchReply(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question }),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    if (response.ok) {
      const { answer } = await response.json();
      if (typeof answer === 'string' && answer.trim()) return { ...local, answer: answer.trim() };
    }
  } catch {
    // The local answer remains available if the server is unreachable.
  }
  return local;
}

export async function guidePreferences(question, { signal, fetchReply = fetch } = {}) {
  try {
    const timeout = AbortSignal.timeout(8000);
    const response = await fetchReply(endpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, mode: 'preferences' }),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    if (response.ok) return { preferences: (await response.json()).preferences };
  } catch { /* The local recommendation is still available. */ }
  return { failed: true };
}
