import { Router } from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import db from '../db';
import { AuthRequest, requireAuth } from '../middleware/auth';

const router = Router();

const DAILY_CAP = 4;
const COOLDOWN_MINUTES = 10;

const SYSTEM_PROMPT = `Verify if these sequential frames show an Indian household water-saving action (RO reject collection, bucket bath, wet-cloth vehicle wash, tap/leak fix, greywater reuse).
Estimate litresSaved (10-35L typical) and points (10-40). Reject selfies, blank screens, or unrelated scenes. Keep reason under 12 words.`;

interface VerificationResult {
  isValid: boolean;
  actionName: string;
  litresSaved: number;
  points: number;
  reason: string;
}

function getISTDateString(date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function getYesterdayISTDateString(): string {
  const d = new Date(Date.now() - 24 * 60 * 60 * 1000);
  return getISTDateString(d);
}

router.post('/verify-frames', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { sha256Hash, frames } = req.body as {
      sha256Hash?: string;
      frames?: string[];
    };

    if (!sha256Hash || typeof sha256Hash !== 'string' || sha256Hash.length < 32) {
      res.status(400).json({ error: 'Valid sha256Hash is required.' });
      return;
    }

    if (!Array.isArray(frames) || frames.length === 0 || frames.length > 6) {
      res.status(400).json({ error: 'Between 1 and 6 base64 JPEG frames are required.' });
      return;
    }

    const existing = db
      .prepare('SELECT id FROM verified_hashes WHERE sha256_hash = ?')
      .get(sha256Hash);

    if (existing) {
      res.status(409).json({
        error: 'Duplicate video detected. This recording was already verified.',
      });
      return;
    }

    // Daily rate cap (IST calendar day)
    const todayIST = getISTDateString();
    const dailyCountRow = db
      .prepare(
        `SELECT COUNT(*) as cnt FROM water_logs
         WHERE user_id = ? AND date(datetime(created_at, '+5 hours', '+30 minutes')) = ?`
      )
      .get(req.userId, todayIST) as { cnt: number };

    if (dailyCountRow && dailyCountRow.cnt >= DAILY_CAP) {
      res.status(429).json({
        error: `Daily limit reached (${DAILY_CAP} verified submissions per day). Try again tomorrow.`,
      });
      return;
    }

    // Cooldown window (10 minutes)
    const lastLog = db
      .prepare(
        `SELECT created_at FROM water_logs
         WHERE user_id = ?
         ORDER BY created_at DESC LIMIT 1`
      )
      .get(req.userId) as { created_at: string } | undefined;

    if (lastLog?.created_at) {
      const lastTimeMs = new Date(lastLog.created_at + 'Z').getTime();
      const diffMinutes = (Date.now() - lastTimeMs) / (1000 * 60);
      if (diffMinutes < COOLDOWN_MINUTES) {
        const waitMins = Math.ceil(COOLDOWN_MINUTES - diffMinutes);
        res.status(429).json({
          error: `Cooldown active. Please wait ${waitMins} minute(s) before your next verification.`,
        });
        return;
      }
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'your_gemini_api_key_here') {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
      return;
    }

    const ai = new GoogleGenAI({ apiKey });

    const imageParts = frames.map((frame) => {
      const cleaned = frame.replace(/^data:image\/\w+;base64,/, '');
      return {
        inlineData: {
          mimeType: 'image/jpeg',
          data: cleaned,
        },
      };
    });

    const modelsToTry = [
      'gemini-3.1-flash-lite',
      'gemini-3.5-flash-lite',
      'gemini-3.5-flash',
      'gemini-3.8-flash',
    ];
    let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
    let lastErr: unknown = null;

    for (const modelName of modelsToTry) {
      try {
        response = await ai.models.generateContent({
          model: modelName,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: 'Inspect these 4 sequential keyframes from a 10-second recording and verify the water-saving action.',
                },
                ...imageParts,
              ],
            },
          ],
          config: {
            systemInstruction: SYSTEM_PROMPT,
            maxOutputTokens: 120,
            thinkingConfig: { thinkingBudget: 0 },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                isValid: { type: Type.BOOLEAN },
                actionName: { type: Type.STRING },
                litresSaved: { type: Type.INTEGER },
                points: { type: Type.INTEGER },
                reason: { type: Type.STRING },
              },
              required: ['isValid', 'actionName', 'litresSaved', 'points', 'reason'],
            },
          },
        });
        break;
      } catch (err) {
        lastErr = err;
        console.warn(`Model ${modelName} failed, trying fallback:`, err instanceof Error ? err.message : err);
      }
    }

    if (!response) {
      throw lastErr || new Error('All Gemini models failed.');
    }

    const rawText = response.text;
    if (!rawText) {
      res.status(502).json({ error: 'Empty response from Gemini Vision API.' });
      return;
    }

    const result = JSON.parse(rawText) as VerificationResult;
    let streakBonus = 0;

    if (result.isValid) {
      // Server-side bounds validation
      const litres = Math.max(5, Math.min(250, Math.round(result.litresSaved || 0)));
      const basePoints = Math.max(10, Math.min(300, Math.round(result.points || 0)));
      const yesterdayIST = getYesterdayISTDateString();

      const insertAndUpdate = db.transaction(() => {
        const dup = db
          .prepare('SELECT id FROM verified_hashes WHERE sha256_hash = ?')
          .get(sha256Hash);
        if (dup) {
          throw new Error('DUPLICATE_HASH');
        }

        const userRow = db
          .prepare('SELECT current_streak, longest_streak, last_verified_date FROM users WHERE id = ?')
          .get(req.userId) as {
          current_streak: number;
          longest_streak: number;
          last_verified_date: string | null;
        };

        let newStreak = userRow.current_streak || 0;
        if (userRow.last_verified_date === todayIST) {
          // Same day: keep streak unchanged
        } else if (userRow.last_verified_date === yesterdayIST) {
          newStreak += 1;
          if (newStreak % 7 === 0) {
            streakBonus = 25;
          }
        } else {
          newStreak = 1;
        }

        const newLongest = Math.max(userRow.longest_streak || 0, newStreak);
        const totalAwardedPoints = basePoints + streakBonus;

        db.prepare(
          `INSERT INTO verified_hashes (user_id, sha256_hash, action_name, litres_saved, points)
           VALUES (?, ?, ?, ?, ?)`
        ).run(req.userId, sha256Hash, result.actionName, litres, totalAwardedPoints);

        db.prepare(
          `INSERT INTO water_logs (user_id, action_name, litres_saved, points, sha256_hash)
           VALUES (?, ?, ?, ?, ?)`
        ).run(req.userId, result.actionName, litres, totalAwardedPoints, sha256Hash);

        db.prepare(
          `UPDATE users
           SET total_litres = total_litres + ?,
               total_points = total_points + ?,
               current_streak = ?,
               longest_streak = ?,
               last_verified_date = ?,
               verified_count = verified_count + 1
           WHERE id = ?`
        ).run(litres, totalAwardedPoints, newStreak, newLongest, todayIST, req.userId);

        result.litresSaved = litres;
        result.points = totalAwardedPoints;
      });

      try {
        insertAndUpdate();
      } catch (txErr) {
        if (txErr instanceof Error && txErr.message === 'DUPLICATE_HASH') {
          res.status(409).json({
            error: 'Duplicate video detected. This recording was already verified.',
          });
          return;
        }
        throw txErr;
      }
    }

    const updatedUser = db
      .prepare(
        `SELECT id, name, profile_pic_url, indore_ward, total_litres, total_points,
                current_streak, longest_streak, last_verified_date, verified_count, created_at
         FROM users WHERE id = ?`
      )
      .get(req.userId);

    res.json({
      verification: result,
      streakBonus,
      user: updatedUser,
    });
  } catch (err) {
    console.error('AI verification error:', err);
    const msg = err instanceof Error ? err.message : 'Failed to verify frames with AI.';
    res.status(500).json({ error: msg });
  }
});

export default router;
