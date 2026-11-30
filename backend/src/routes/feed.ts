import { Router } from 'express';
import db from '../db';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.get('/activity', requireAuth, (req, res) => {
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

  const rows = db
    .prepare(
      `SELECT w.id,
              u.name as userName,
              u.profile_pic_url as profilePicUrl,
              u.indore_ward as indoreWard,
              w.action_name as actionName,
              w.litres_saved as litresSaved,
              w.points as points,
              w.created_at as createdAt
       FROM water_logs w
       JOIN users u ON u.id = w.user_id
       ORDER BY w.created_at DESC
       LIMIT ?`
    )
    .all(limit);

  res.json({ feed: rows });
});

export default router;
