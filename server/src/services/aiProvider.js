export class AiProviderConfigurationError extends Error {
  constructor() {
    super('El proveedor de IA no está configurado. Define AI_PROVIDER_URL en .env.');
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

function normalizeOutput(content, agent) {
  let parsed = content;
  if (typeof content === 'string') {
    try { parsed = JSON.parse(content); } catch { parsed = { text: content }; }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) parsed = { text: String(content ?? '') };
  return { agent: agent.code, summary: parsed.summary || parsed.resumen || parsed.text || '', recommendations: parsed.recommendations || parsed.recomendaciones || [], risks: parsed.risks || parsed.riesgos || [], draft: parsed.draft || parsed.borrador || null, raw: parsed };
}

export async function runAgentProvider({ agent, input, user }) {
  const endpoint = process.env.AI_PROVIDER_URL;
  if (!endpoint) throw new AiProviderConfigurationError();
  const headers = { 'Content-Type': 'application/json' };
  if (process.env.AI_PROVIDER_API_KEY) headers.Authorization = `Bearer ${process.env.AI_PROVIDER_API_KEY}`;
  const systemPrompt = `${agentInstructions[agent.code]} Responde en español. Devuelve JSON con las propiedades summary, recommendations, risks y draft. No inventes datos que no estén en el contexto.`;
  const format = process.env.AI_PROVIDER_FORMAT || 'openai-chat';
  const requestBody = format === 'generic'
    ? { agent: agent.code, input, user: { id: user.sub, role: user.role }, instructions: systemPrompt }
    : { model: process.env.AI_PROVIDER_MODEL || 'gpt-4o-mini', temperature: 0.2, messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: input }] };
  const response = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify(requestBody) });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`El proveedor de IA respondió con HTTP ${response.status}`);
  const content = format === 'generic' ? body.output ?? body.result ?? body : body.choices?.[0]?.message?.content;
  if (!content) throw new Error('El proveedor de IA no devolvió contenido utilizable');
  return { output: normalizeOutput(content, agent), tokens: body.usage?.total_tokens || null };
}
