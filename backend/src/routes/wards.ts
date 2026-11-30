import { Router } from 'express';
import { INDORE_WARDS } from '../db';

const router = Router();

router.get('/', (_req, res) => {
  res.json({ wards: INDORE_WARDS });
});

export default router;
