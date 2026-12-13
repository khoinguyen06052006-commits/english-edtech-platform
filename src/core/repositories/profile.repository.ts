import {
  DailyStudyLog,
  DashboardStats,
  MasteryBreakdown,
  UserProfile,
} from '@/core/entities/profile.entity';

export interface ProfileAnalyticsData {
  profile: UserProfile;
  logs: DailyStudyLog[];
  mastery: MasteryBreakdown;
  todayDateStr: string;
}

export interface IProfileRepository {
  getDashboardStats(user: {
    id: string;
    email?: string | null;
    fullName?: string | null;
  } | null): Promise<DashboardStats>;
  getProfileAnalytics(user: {
    id: string;
    email?: string | null;
    fullName?: string | null;
  }): Promise<ProfileAnalyticsData>;
  resetLearningProgress(userId: string): Promise<void>;
}
