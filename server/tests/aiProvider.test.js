import { jest, describe, test, expect, afterEach } from '@jest/globals';
import { runAgentProvider, AiProviderConfigurationError } from '../src/services/aiProvider.js';

const agent = { code: 'AG-04' };
const user = { sub: 2, role: 'Ventas' };

afterEach(() => {
  delete process.env.AI_PROVIDER_URL;
  delete process.env.AI_PROVIDER_API_KEY;
  delete process.env.AI_PROVIDER_FORMAT;
  delete process.env.AI_PROVIDER_MODEL;
  delete process.env.GROQ_API_KEY;
  delete process.env.OPENROUTER_API_KEY;
  delete process.env.GEMINI_API_KEY;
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
    expect(global.fetch.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
    expect(result.output.agent).toBe('AG-04');
    expect(result.output.summary).toBe('Seguimiento recomendado');
    expect(result.tokens).toBe(42);
  });

  test('routes the eight agents across the four supported providers', async () => {
    process.env.GROQ_API_KEY = 'groq-test';
    process.env.OPENROUTER_API_KEY = 'openrouter-test';
    process.env.GEMINI_API_KEY = 'gemini-test';
    global.fetch = jest.fn().mockImplementation(async (url) => {
      if (url.includes('generativelanguage.googleapis.com')) {
        return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: '{"summary":"Resultado Gemini"}' }] } }], usageMetadata: { totalTokenCount: 7 } }) };
      }
      return { ok: true, json: async () => ({ choices: [{ message: { content: '{"summary":"Resultado compatible"}' } }], usage: { total_tokens: 8 } }) };
    });

    const expectedProviders = ['gemini', 'groq', 'openrouter', 'groq', 'ollama', 'gemini', 'openrouter', 'ollama'];
    const results = await Promise.all(expectedProviders.map((_, index) => runAgentProvider({ agent: { code: `AG-0${index + 1}` }, input: 'Contexto comercial de prueba vÃ¡lido.', user })));

    expect(results.map((result) => result.provider)).toEqual(expectedProviders);
    expect(global.fetch).toHaveBeenCalledTimes(8);
    expect(results.every((result) => result.output.summary)).toBe(true);
    const ollamaCalls = global.fetch.mock.calls.filter(([url]) => url.includes('localhost:11434'));
    expect(ollamaCalls).toHaveLength(2);
    for (const [, options] of ollamaCalls) expect(JSON.parse(options.body).max_tokens).toBe(512);
  });
});
