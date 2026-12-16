import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, test, expect } from '@jest/globals';

const workflows = ['wf01', 'wf02', 'wf03'].map((key) =>
  JSON.parse(readFileSync(fileURLToPath(new URL(`../../n8n/${key}.json`, import.meta.url)), 'utf8'))
);

describe('n8n workflow exports', () => {
  test.each(workflows)('$name has connected nodes, no embedded credentials and is inactive', (flow) => {
    expect(flow.active).toBe(false);
    expect(flow.nodes.length).toBeGreaterThanOrEqual(3);
    expect(flow.settings.timezone).toBe('America/Costa_Rica');
    const names = new Set(flow.nodes.map((node) => node.name));
    expect(names.size).toBe(flow.nodes.length);
    for (const node of flow.nodes) {
      expect(node.credentials).toBeUndefined();
      if (node.type === 'n8n-nodes-base.code') expect(() => new Function(node.parameters.jsCode)).not.toThrow();
      if (node.type === 'n8n-nodes-base.httpRequest') {
        expect(node.parameters.authentication).toBe('genericCredentialType');
        expect(node.parameters.genericAuthType).toBe('httpHeaderAuth');
      }
    }
    for (const [source, output] of Object.entries(flow.connections)) {
      expect(names.has(source)).toBe(true);
      for (const connection of output.main.flat()) expect(names.has(connection.node)).toBe(true);
    }
    expect(JSON.stringify(flow)).not.toMatch(/N8N_WEBHOOK_SECRET\s*[:=]\s*[^",}\s]+/);
  });

  test('WF-01 validates input before the real backend endpoint', () => {
    const flow = workflows[0];
    expect(flow.nodes[0].type).toBe('n8n-nodes-base.webhook');
    expect(flow.nodes[0].parameters.authentication).toBe('headerAuth');
    expect(flow.nodes.at(-1).parameters.url).toContain('/wf01/prospecto');
  });

  test('WF-02 and WF-03 register success or failure only after the email attempt', () => {
    for (const flow of workflows.slice(1)) {
      const email = flow.nodes.find((node) => node.type === 'n8n-nodes-base.emailSend');
      expect(email).toBeDefined();
      expect(email.onError).toBe('continueErrorOutput');
      const outputs = flow.connections[email.name].main;
      expect(outputs).toHaveLength(2);
      for (const [index, state] of ['completada', 'fallida'].entries()) {
        const target = flow.nodes.find((node) => node.name === outputs[index][0].node);
        expect(target.type).toBe('n8n-nodes-base.httpRequest');
        expect(target.parameters.url).toMatch(/\/resultado$/);
        expect(target.parameters.jsonBody).toContain(`estado: '${state}'`);
      }
    }
  });

  test('WF-03 prepares readable lines for the actual weekly email', () => {
    const code = workflows[2].nodes.find((node) => node.name === 'Preparar resumen').parameters.jsCode;
    const run = new Function('$input', code);
    const result = run({ first: () => ({ json: { ok: true, data: {
      destinatarios: ['gerencia@example.com'], actividad_semana: 1, ya_enviado: false,
      campanas_activas: 1, prospectos: 1, oportunidades: 1, ventas_semana: 1,
      ingresos_semana_crc: 1000
    } } }) });
    expect(result[0].json.texto).toContain('\n');
    expect(result[0].json.texto).not.toContain('\\n');
  });
});
