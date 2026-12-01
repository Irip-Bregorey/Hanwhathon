export function openAIEndpoint(endpoint) {
  const base = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
  return base + (base.endsWith('/v1') ? '/' : '/v1/') + endpoint;
}

export function responsesEndpoint() {
  return openAIEndpoint('responses');
}
