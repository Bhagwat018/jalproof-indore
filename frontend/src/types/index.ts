export interface User {
  id: number;
  name: string;
  profile_pic_url: string | null;
  indore_ward: string;
  total_litres: number;
  total_points: number;
  current_streak?: number;
  longest_streak?: number;
  last_verified_date?: string | null;
  verified_count?: number;
  created_at: string;
}

export interface LeaderboardEntry {
  rank: number;
  id: number;
  name: string;
  profile_pic_url: string | null;
  indore_ward: string;
  total_litres: number;
  total_points: number;
  current_streak: number;
  verified_count: number;
}

export interface WardBattleEntry {
  rank: number;
  wardId: string;
  wardName: string;
  zone: string;
  total_litres: number;
  total_points: number;
  active_citizens: number;
}

export interface ActivityFeedItem {
  id: number;
  userName: string;
  profilePicUrl: string | null;
  indoreWard: string;
  actionName: string;
  litresSaved: number;
  points: number;
  createdAt: string;
}

export interface LocalStorageStats {
  videoCount: number;
  totalBytes: number;
  formattedSize: string;
}

export interface IndoreWard {
  id: string;
  number: number;
  name: string;
  zone: string;
}

export type VideoStatus = 'pending' | 'verified' | 'rejected';

export interface LocalVideoRecord {
  id: string;
  localUri: string;
  thumbnailUri: string;
  sha256Hash: string;
  durationSec: number;
  createdAt: string;
  status: VideoStatus;
  actionName?: string;
  litresSaved?: number;
  pointsEarned?: number;
  reason?: string;
  isFileDeleted?: boolean;
}

export interface VerificationResult {
  isValid: boolean;
  actionName: string;
  litresSaved: number;
  points: number;
  reason: string;
}
