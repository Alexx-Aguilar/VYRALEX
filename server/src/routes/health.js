import { Router } from 'express';
import { query } from '../config/db.js';

const router = Router();

router.get('/health', async (req, res, next) => {
  try {
    await query('SELECT 1');
    res.json({ ok: true, service: 'vyralex-api', database: 'connected' });
  } catch (error) {
    next(error);
  }
});

export default router;

