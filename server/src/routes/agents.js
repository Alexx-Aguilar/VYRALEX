import { Router } from 'express';
import { authenticate } from '../middlewares/auth.js';

const router = Router();

const agents = [
  { code: 'AG-01', name: 'Marketing Strategist', roles: ['Marketing'], shape: 'Octaedro facetado', material: 'Cristal violeta', description: 'Propone estrategias de marketing según objetivos, presupuesto y canal.' },
  { code: 'AG-02', name: 'Content Creator', roles: ['Marketing'], shape: 'Dos anillos entrelazados', material: 'Metal líquido plata', description: 'Genera borradores de texto y variantes para contenido.' },
  { code: 'AG-03', name: 'Content Planner', roles: ['Marketing'], shape: 'Prisma triangular', material: 'Cristal cian translúcido', description: 'Propone un calendario editorial según fechas y frecuencia.' },
  { code: 'AG-04', name: 'Sales Assistant', roles: ['Ventas'], shape: 'Espiral ascendente', material: 'Metal violeta pulido', description: 'Analiza oportunidades y sugiere acciones de seguimiento.' },
  { code: 'AG-05', name: 'Customer Assistant', roles: ['Ventas', 'Administrador'], shape: 'Celda hexagonal isométrica', material: 'Vidrio esmerilado', description: 'Clasifica consultas y prepara borradores de respuesta.' },
  { code: 'AG-06', name: 'Campaign Analyst', roles: ['Marketing', 'Gerencia'], shape: 'Estrella de ocho rayos', material: 'Filamentos de luz cian', description: 'Detecta hallazgos y recomendaciones desde métricas.' },
  { code: 'AG-07', name: 'Reputation Analyst', roles: ['Ventas', 'Gerencia'], shape: 'Constelación de nodos', material: 'Partículas plata', description: 'Identifica tendencias, temas y oportunidades de mejora.' },
  { code: 'AG-08', name: 'Privacy & Compliance', roles: ['Administrador'], shape: 'Escudo de cristal', material: 'Cristal oscuro con borde cian', description: 'Señala riesgos y preguntas abiertas sobre privacidad.' }
];

router.use(authenticate);

router.get('/', (req, res) => {
  const visible = agents.filter((agent) => agent.roles.includes(req.user.role));
  res.json({ ok: true, data: visible });
});

router.get('/:code', (req, res) => {
  const agent = agents.find((item) => item.code.toLowerCase() === req.params.code.toLowerCase());
  if (!agent) return res.status(404).json({ ok: false, code: 'AGENT_NOT_FOUND', message: 'Agente no encontrado' });
  if (!agent.roles.includes(req.user.role)) return res.status(403).json({ ok: false, code: 'FORBIDDEN', message: 'El rol no tiene acceso a este agente' });
  res.json({ ok: true, data: agent });
});

export { agents };
export default router;
