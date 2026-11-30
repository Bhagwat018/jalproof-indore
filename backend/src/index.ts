import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import path from 'path';
import wardsRouter from './routes/wards';
import authRouter from './routes/auth';
import aiRouter from './routes/ai';
import leaderboardRouter from './routes/leaderboard';
import feedRouter from './routes/feed';

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '5mb' }));
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'jalproof-indore-backend' });
});

app.use('/api/wards', wardsRouter);
app.use('/api/auth', authRouter);
app.use('/api/ai', aiRouter);
app.use('/api/leaderboard', leaderboardRouter);
app.use('/api/feed', feedRouter);

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled error:', err.message);
  res.status(400).json({ error: err.message || 'Bad request' });
});

app.listen(PORT, () => {
  console.log(`JalProof Indore backend listening on http://localhost:${PORT}`);
});
