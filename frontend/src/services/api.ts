import {
  ActivityFeedItem,
  IndoreWard,
  LeaderboardEntry,
  User,
  VerificationResult,
  WardBattleEntry,
} from '../types';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function fetchWards(): Promise<IndoreWard[]> {
  const data = await request<{ wards: IndoreWard[] }>('/api/wards');
  return data.wards;
}

export async function signupUser(params: {
  name: string;
  password: string;
  indore_ward: string;
  avatarUri?: string | null;
}): Promise<{ token: string; user: User }> {
  const form = new FormData();
  form.append('name', params.name);
  form.append('password', params.password);
  form.append('indore_ward', params.indore_ward);

  if (params.avatarUri) {
    if (params.avatarUri.startsWith('data:') || params.avatarUri.startsWith('blob:')) {
      const resp = await fetch(params.avatarUri);
      const blob = await resp.blob();
      form.append('profile_pic', blob, 'avatar.jpg');
    } else {
      form.append('profile_pic', {
        uri: params.avatarUri,
        name: 'avatar.jpg',
        type: 'image/jpeg',
      } as unknown as Blob);
    }
  }

  return request<{ token: string; user: User }>('/api/auth/signup', {
    method: 'POST',
    body: form,
  });
}

export async function loginUser(params: {
  name: string;
  password: string;
}): Promise<{ token: string; user: User }> {
  return request<{ token: string; user: User }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function fetchMe(token: string): Promise<{ user: User }> {
  return request<{ user: User }>('/api/auth/me', {}, token);
}

export async function verifyFramesWithAI(
  token: string,
  sha256Hash: string,
  frames: string[]
): Promise<{ verification: VerificationResult; streakBonus?: number; user: User }> {
  return request<{ verification: VerificationResult; streakBonus?: number; user: User }>(
    '/api/ai/verify-frames',
    {
      method: 'POST',
      body: JSON.stringify({ sha256Hash, frames }),
    },
    token
  );
}

export async function fetchIndoreLeaderboard(
  token: string,
  limit = 50,
  offset = 0
): Promise<{
  leaderboard: LeaderboardEntry[];
  myRank: {
    rank: number;
    total_points: number;
    total_litres: number;
    indore_ward: string;
  } | null;
}> {
  return request(`/api/leaderboard/indore?limit=${limit}&offset=${offset}`, {}, token);
}

export async function fetchMyWardLeaderboard(token: string): Promise<{
  wardId: string;
  wardName: string;
  totalWardLitres: number;
  totalWardPoints: number;
  activeContributors: number;
  leaderboard: LeaderboardEntry[];
}> {
  return request('/api/leaderboard/my-ward', {}, token);
}

export async function fetchWardsBattle(token: string): Promise<{
  wards: WardBattleEntry[];
}> {
  return request('/api/leaderboard/wards-battle', {}, token);
}

export async function fetchActivityFeed(
  token: string,
  limit = 20
): Promise<{ feed: ActivityFeedItem[] }> {
  return request(`/api/feed/activity?limit=${limit}`, {}, token);
}
