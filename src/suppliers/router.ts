import { Router } from 'express';
import { config } from '../config';
import { logger } from '../logger';
import { SUPPLIERS, type SupplierId } from '../types';
import { MOCK_HOTELS } from './mockData';

const down = new Set<SupplierId>(
  (Object.keys(SUPPLIERS) as SupplierId[]).filter(
    (id) => process.env[`${id === 'supplierA' ? 'SUPPLIER_A' : 'SUPPLIER_B'}_DOWN`] === 'true',
  ),
);

export function supplierRouter(): Router {
  const router = Router();

  for (const id of Object.keys(SUPPLIERS) as SupplierId[]) {
    router.get(`/${id}/hotels`, (req, res) => {
      if (down.has(id)) {
        res.status(503).json({ error: `${SUPPLIERS[id]} is unavailable` });
        return;
      }
      const city = typeof req.query.city === 'string' ? req.query.city.trim().toLowerCase() : undefined;
      res.json(city ? MOCK_HOTELS[id].filter((h) => h.city === city) : MOCK_HOTELS[id]);
    });

    if (config.faultInjection) {
      // POST /supplierA/status {"up": false}
      router.post(`/${id}/status`, (req, res) => {
        const up: unknown = req.body?.up;
        if (typeof up !== 'boolean') {
          res.status(400).json({ error: 'Body must be {"up": true|false}' });
          return;
        }
        if (up) down.delete(id);
        else down.add(id);
        logger.warn('Mock supplier status changed', { supplier: SUPPLIERS[id], up });
        res.json({ supplier: SUPPLIERS[id], up });
      });
    }
  }

  return router;
}
