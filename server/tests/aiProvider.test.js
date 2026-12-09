import { jest, describe, test, expect, afterEach } from '@jest/globals';
import { runAgentProvider, AiProviderConfigurationError } from '../src/services/aiProvider.js';

const agent = { code: 'AG-04' };
const user = { sub: 2, role: 'Ventas' };

afterEach(() => {
  delete process.env.AI_PROVIDER_URL;
  delete process.env.AI_PROVIDER_API_KEY;
  delete process.env.AI_PROVIDER_FORMAT;
  delete process.env.AI_PROVIDER_MODEL;
  jest.restoreAllMocks();
});

describe('AI provider integration', () => {
  test('requires an explicit provider endpoint', async () => {
    await expect(runAgentProvider({ agent, input: 'Contexto comercial válido', user })).rejects.toBeInstanceOf(AiProviderConfigurationError);
  });

  test('sends an agent-specific OpenAI-compatible request and normalizes output', async () => {
    process.env.AI_PROVIDER_URL = 'https://provider.test/v1/chat/completions';
    process.env.AI_PROVIDER_API_KEY = 'test-only';
    process.env.AI_PROVIDER_MODEL = 'test-model';
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ choices: [{ message: { content: '{"summary":"Seguimiento recomendado","recommendations":["Llamar hoy"],"risks":[]}' } }], usage: { total_tokens: 42 } }) });
    const result = await runAgentProvider({ agent, input: 'La oportunidad no responde desde hace siete días.', user });
    expect(global.fetch).toHaveBeenCalledWith('https://provider.test/v1/chat/completions', expect.objectContaining({ method: 'POST', headers: expect.objectContaining({ Authorization: 'Bearer test-only' }) }));
    expect(result.output.agent).toBe('AG-04');
    expect(result.output.summary).toBe('Seguimiento recomendado');
    expect(result.tokens).toBe(42);
  });
});
