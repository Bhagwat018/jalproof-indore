import { Router } from 'express';
import db, { INDORE_WARDS } from '../db';
import { AuthRequest, requireAuth } from '../middleware/auth';

const router = Router();

interface RankedUserRow {
  id: number;
  name: string;
  profile_pic_url: string | null;
  indore_ward: string;
  total_litres: number;
  total_points: number;
  current_streak: number;
  verified_count: number;
}

router.get('/indore', requireAuth, (req: AuthRequest, res) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const offset = Math.max(0, Number(req.query.offset) || 0);

  const rows = db
    .prepare(
      `SELECT id, name, profile_pic_url, indore_ward, total_litres, total_points, current_streak, verified_count
       FROM users
       ORDER BY total_points DESC, total_litres DESC, id ASC
       LIMIT ? OFFSET ?`
    )
    .all(limit, offset) as RankedUserRow[];

  const leaderboard = rows.map((row, idx) => ({
    rank: offset + idx + 1,
    ...row,
  }));

  const me = db
    .prepare('SELECT id, total_points, total_litres, indore_ward FROM users WHERE id = ?')
    .get(req.userId) as
    | { id: number; total_points: number; total_litres: number; indore_ward: string }
    | undefined;

  let myRank = null;
  if (me) {
    const higher = db
      .prepare(
        `SELECT COUNT(*) as cnt FROM users
         WHERE total_points > ?
            OR (total_points = ? AND total_litres > ?)
            OR (total_points = ? AND total_litres = ? AND id < ?)`
      )
      .get(
        me.total_points,
        me.total_points,
        me.total_litres,
        me.total_points,
        me.total_litres,
        me.id
      ) as { cnt: number };

    myRank = {
      rank: higher.cnt + 1,
      total_points: me.total_points,
      total_litres: me.total_litres,
      indore_ward: me.indore_ward,
    };
  }

  res.json({ leaderboard, myRank });
});

router.get('/my-ward', requireAuth, (req: AuthRequest, res) => {
  const me = db
    .prepare('SELECT indore_ward FROM users WHERE id = ?')
    .get(req.userId) as { indore_ward: string } | undefined;

  if (!me) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  const rows = db
    .prepare(
      `SELECT id, name, profile_pic_url, indore_ward, total_litres, total_points, current_streak, verified_count
       FROM users
       WHERE indore_ward = ?
       ORDER BY total_points DESC, total_litres DESC, id ASC`
    )
    .all(me.indore_ward) as RankedUserRow[];

  const leaderboard = rows.map((row, idx) => ({
    rank: idx + 1,
    ...row,
  }));

  const wardMeta = INDORE_WARDS.find((w) => w.id === me.indore_ward);
  const totalWardLitres = rows.reduce((sum, r) => sum + r.total_litres, 0);
  const totalWardPoints = rows.reduce((sum, r) => sum + r.total_points, 0);

  res.json({
    wardId: me.indore_ward,
    wardName: wardMeta ? `Ward ${wardMeta.number} — ${wardMeta.name}` : me.indore_ward,
    totalWardLitres,
    totalWardPoints,
    activeContributors: rows.length,
    leaderboard,
  });
});

router.get('/wards-battle', requireAuth, (_req: AuthRequest, res) => {
  const rows = db
    .prepare(
      `SELECT indore_ward,
              SUM(total_litres) as total_litres,
              SUM(total_points) as total_points,
              COUNT(id) as active_citizens
       FROM users
       GROUP BY indore_ward
       ORDER BY total_litres DESC, total_points DESC`
    )
    .all() as Array<{
    indore_ward: string;
    total_litres: number;
    total_points: number;
    active_citizens: number;
  }>;

  const wardMap = new Map(INDORE_WARDS.map((w) => [w.id, w]));

  const wards = rows.map((r, idx) => {
    const meta = wardMap.get(r.indore_ward);
    return {
      rank: idx + 1,
      wardId: r.indore_ward,
      wardName: meta ? `Ward ${meta.number} — ${meta.name}` : r.indore_ward,
      zone: meta?.zone || '',
      total_litres: r.total_litres || 0,
      total_points: r.total_points || 0,
      active_citizens: r.active_citizens || 0,
    };
  });

  res.json({ wards });
});

export default router;
