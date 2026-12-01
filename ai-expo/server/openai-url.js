export function responsesEndpoint() {
  const base = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
  return base + (base.endsWith('/v1') ? '/responses' : '/v1/responses');
}
