import { Router } from 'express';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import db, { INDORE_WARDS } from '../db';
import { AuthRequest, requireAuth, signToken } from '../middleware/auth';

const router = Router();

const avatarDir = path.join(process.cwd(), 'uploads', 'avatars');
fs.mkdirSync(avatarDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, avatarDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `avatar-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed for profile_pic'));
    }
  },
});

interface UserRow {
  id: number;
  name: string;
  password_hash: string;
  profile_pic_url: string | null;
  indore_ward: string;
  total_litres: number;
  total_points: number;
  current_streak: number;
  longest_streak: number;
  last_verified_date: string | null;
  verified_count: number;
  created_at: string;
}

function sanitizeUser(user: UserRow) {
  return {
    id: user.id,
    name: user.name,
    profile_pic_url: user.profile_pic_url,
    indore_ward: user.indore_ward,
    total_litres: user.total_litres,
    total_points: user.total_points,
    current_streak: user.current_streak ?? 0,
    longest_streak: user.longest_streak ?? 0,
    last_verified_date: user.last_verified_date ?? null,
    verified_count: user.verified_count ?? 0,
    created_at: user.created_at,
  };
}

router.post('/signup', upload.single('profile_pic'), async (req, res) => {
  try {
    const { name, password, indore_ward } = req.body as {
      name?: string;
      password?: string;
      indore_ward?: string;
    };

    if (!name || !name.trim() || !password || password.length < 4 || !indore_ward) {
      res.status(400).json({
        error: 'Name, password (min 4 chars), and indore_ward are required.',
      });
      return;
    }

    const validWard = INDORE_WARDS.some(
      (w) => w.id === indore_ward || w.name.toLowerCase() === indore_ward.toLowerCase()
    );
    if (!validWard) {
      res.status(400).json({ error: 'Invalid Indore ward selected.' });
      return;
    }

    const existing = db.prepare('SELECT id FROM users WHERE LOWER(name) = LOWER(?)').get(name.trim());
    if (existing) {
      res.status(409).json({ error: 'An account with this name already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const profilePicUrl = req.file ? `/uploads/avatars/${req.file.filename}` : null;

    const result = db
      .prepare(
        `INSERT INTO users (name, password_hash, profile_pic_url, indore_ward)
         VALUES (?, ?, ?, ?)`
      )
      .run(name.trim(), passwordHash, profilePicUrl, indore_ward);

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid) as UserRow;
    const token = signToken(user.id);

    res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ error: 'Failed to create account.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { name, password } = req.body as { name?: string; password?: string };
    if (!name || !password) {
      res.status(400).json({ error: 'Name and password are required.' });
      return;
    }

    const user = db
      .prepare('SELECT * FROM users WHERE LOWER(name) = LOWER(?)')
      .get(name.trim()) as UserRow | undefined;

    if (!user) {
      res.status(401).json({ error: 'Invalid name or password.' });
      return;
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      res.status(401).json({ error: 'Invalid name or password.' });
      return;
    }

    const token = signToken(user.id);
    res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Failed to sign in.' });
  }
});

router.get('/me', requireAuth, (req: AuthRequest, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId) as UserRow | undefined;
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  res.json({ user: sanitizeUser(user) });
});

export default router;
