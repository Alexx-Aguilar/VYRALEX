export class AiProviderConfigurationError extends Error {
  constructor(provider = 'seleccionado') {
    super(`El proveedor de IA ${provider} no está configurado.`);
    this.code = 'AI_PROVIDER_NOT_CONFIGURED';
  }
}

const agentInstructions = {
  'AG-01': 'Eres estratega de marketing. Analiza objetivos, audiencia, canales y presupuesto. Entrega prioridades accionables.',
  'AG-02': 'Eres creador de contenido. Propón variantes de copy alineadas con la marca y el canal solicitado.',
  'AG-03': 'Eres planificador editorial. Organiza temas, frecuencia, formatos y fechas en un plan claro.',
  'AG-04': 'Eres asistente comercial. Analiza la oportunidad, identifica el siguiente paso y riesgos de seguimiento.',
  'AG-05': 'Eres asistente de atención. Clasifica la consulta, propone una respuesta y señala información faltante.',
  'AG-06': 'Eres analista de campañas. Interpreta métricas, detecta hallazgos y propone experimentos medibles.',
  'AG-07': 'Eres analista de reputación. Identifica temas, sentimiento, riesgos y acciones de mejora.',
  'AG-08': 'Eres analista de privacidad y cumplimiento. Señala riesgos, datos involucrados y controles recomendados sin dar asesoría legal.'
};

const defaultRouting = { 'AG-01': 'gemini', 'AG-02': 'groq', 'AG-03': 'openrouter', 'AG-04': 'groq', 'AG-05': 'ollama', 'AG-06': 'gemini', 'AG-07': 'openrouter', 'AG-08': 'ollama' };
const CLOUD_TIMEOUT_MS = 20000;
const OLLAMA_TIMEOUT_MS = 90000;

function providerConfig(provider) {
  if (provider === 'ollama') return { provider, endpoint: process.env.OLLAMA_URL || 'http://localhost:11434/v1/chat/completions', key: process.env.OLLAMA_API_KEY || '', model: process.env.OLLAMA_MODEL || 'llama3.2', format: 'openai-chat' };
  if (provider === 'groq') return { provider, endpoint: process.env.GROQ_API_URL || 'https://api.groq.com/openai/v1/chat/completions', key: process.env.GROQ_API_KEY, model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b', format: 'openai-chat' };
  if (provider === 'openrouter') return { provider, endpoint: process.env.OPENROUTER_API_URL || 'https://openrouter.ai/api/v1/chat/completions', key: process.env.OPENROUTER_API_KEY, model: process.env.OPENROUTER_MODEL || 'openrouter/free', format: 'openai-chat' };
  if (provider === 'gemini') return { provider, endpoint: process.env.GEMINI_API_URL || 'https://generativelanguage.googleapis.com/v1beta/models', key: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL || 'gemini-2.5-flash', format: 'gemini' };
  if (process.env.AI_PROVIDER_URL) return { provider: 'custom', endpoint: process.env.AI_PROVIDER_URL, key: process.env.AI_PROVIDER_API_KEY, model: process.env.AI_PROVIDER_MODEL || 'gpt-4o-mini', format: process.env.AI_PROVIDER_FORMAT || 'openai-chat' };
  throw new AiProviderConfigurationError(provider);
}

function normalizeOutput(content, agent) {
  let parsed = content;
  if (typeof content === 'string') { try { parsed = JSON.parse(content); } catch { parsed = { text: content }; } }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) parsed = { text: String(content ?? '') };
  return { agent: agent.code, summary: parsed.summary || parsed.resumen || parsed.text || '', recommendations: parsed.recommendations || parsed.recomendaciones || [], risks: parsed.risks || parsed.riesgos || [], draft: parsed.draft || parsed.borrador || null, raw: parsed };
}

function buildPrompt(agent, input) { return `${agentInstructions[agent.code]} Responde en español. Devuelve JSON con las propiedades summary, recommendations, risks y draft. No inventes datos que no estén en el contexto.\n\nContexto:\n${input}`; }

async function callGemini(config, prompt) {
  const response = await fetch(`${config.endpoint}/${config.model}:generateContent?key=${encodeURIComponent(config.key)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.2, responseMimeType: 'application/json' } }), signal: AbortSignal.timeout(CLOUD_TIMEOUT_MS) });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Gemini respondió con HTTP ${response.status}`);
  return { body, content: body.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('') };
}

export async function runAgentProvider({ agent, input, user }) {
  let provider = process.env[`AI_PROVIDER_${agent.code.replace('-', '')}`] || defaultRouting[agent.code] || 'custom';
  let config = providerConfig(provider);
  if (provider !== 'ollama' && !config.key && process.env.AI_PROVIDER_URL) {
    config = providerConfig('custom');
    provider = config.provider;
  }
  if (config.format === 'gemini') {
    if (!config.key) throw new AiProviderConfigurationError(provider);
    const result = await callGemini(config, buildPrompt(agent, input));
    if (!result.content) throw new Error('Gemini no devolvió contenido utilizable');
    return { provider, model: config.model, output: normalizeOutput(result.content, agent), tokens: result.body.usageMetadata?.totalTokenCount || null };
  }
  if (config.provider !== 'ollama' && !config.key) throw new AiProviderConfigurationError(provider);
  const headers = { 'Content-Type': 'application/json' };
  if (config.key) headers.Authorization = `Bearer ${config.key}`;
  const requestBody = config.format === 'generic'
    ? { agent: agent.code, input, user: { id: user.sub, role: user.role }, instructions: buildPrompt(agent, input) }
    : { model: config.model, temperature: 0.2,
      ...(config.provider === 'ollama' ? { max_tokens: 512 } : {}),
      messages: [{ role: 'system', content: agentInstructions[agent.code] }, { role: 'user', content: buildPrompt(agent, input) }] };
  const timeout = config.provider === 'ollama' ? OLLAMA_TIMEOUT_MS : CLOUD_TIMEOUT_MS;
  const response = await fetch(config.endpoint, { method: 'POST', headers, body: JSON.stringify(requestBody), signal: AbortSignal.timeout(timeout) });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`${provider} respondió con HTTP ${response.status}`);
  const content = config.format === 'generic' ? body.output ?? body.result ?? body : body.choices?.[0]?.message?.content;
  if (!content) throw new Error(`${provider} no devolvió contenido utilizable`);
  return { provider, model: config.model, output: normalizeOutput(content, agent), tokens: body.usage?.total_tokens || null };
}
