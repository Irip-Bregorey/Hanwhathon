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
      const { answer, source } = await response.json();
      if (typeof answer === 'string' && answer.trim()) return { ...local, answer: answer.trim(), ...(source ? { source } : {}) };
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

export async function guideSynthesis(local, question, { previousQuestion, previousAnswer, type, signal, fetchReply = fetch } = {}) {
  if (signal?.aborted) return local;
  try {
    const timeout = AbortSignal.timeout(15000);
    const response = await fetchReply(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'synthesis', question, previousQuestion, previousAnswer, type }),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    if (response.ok) {
      const { answer, source } = await response.json();
      if (typeof answer === 'string' && answer.trim()) return { ...local, answer: answer.trim(), ...(source ? { source } : {}) };
    }
  } catch { /* Keep the original guide answer available. */ }
  return { answer: 'AI 답변을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.', retry: !signal?.aborted };
}
