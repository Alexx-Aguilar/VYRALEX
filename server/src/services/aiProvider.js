export class AiProviderConfigurationError extends Error {
  constructor() {
    super('El proveedor de IA no está configurado. Define AI_PROVIDER_URL en .env.');
    this.code = 'AI_PROVIDER_NOT_CONFIGURED';
  }
}

export async function runAgentProvider({ agent, input, user }) {
  const endpoint = process.env.AI_PROVIDER_URL;
  if (!endpoint) throw new AiProviderConfigurationError();

  const headers = { 'Content-Type': 'application/json' };
  if (process.env.AI_PROVIDER_API_KEY) headers.Authorization = `Bearer ${process.env.AI_PROVIDER_API_KEY}`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({ agent: agent.code, input, user: { id: user.sub, role: user.role } })
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`El proveedor de IA respondió con HTTP ${response.status}`);
  return body;
}
