import { CEFRLevel } from './flashcard.entity';

export type ProfileTargetGoal = 'IELTS' | 'TOEIC' | 'Giao tiếp';

export interface UserProfile {
  id: string;
  email: string | null;
  fullName: string | null;
  avatarUrl: string | null;
  role: 'student' | 'admin';
  targetGoal: ProfileTargetGoal;
  currentLevel: CEFRLevel;
  dailyWordGoal: number;
  currentStreak: number;
  longestStreak: number;
  lastStudyDate: string | null; // YYYY-MM-DD
  timezone: string;
}

export interface DailyStudyLog {
  id: string;
  userId: string;
  studyDate: string; // YYYY-MM-DD
  cardsReviewed: number;
  quizzesCompleted: number;
  avgScore: number;
}

export interface MasteryBreakdown {
  newCount: number;
  reviewCount: number;
  masteredCount: number;
  totalCount: number;
}

export interface WeeklyDayStatus {
  label: string;
  date: string;
  completed: boolean;
  isToday: boolean;
}

export interface GoalQuickTarget {
  id: 'exam_prep' | 'communication' | 'vocabulary';
  decksCount: number;
  quizzesCount: number;
  studyHref: string;
  testHref: string;
}

export interface DashboardStats {
  isAuthenticated: boolean;
  userName: string | null;
  streakDays: number;
  bestStreakDays: number;
  masteredWords: number;
  totalTargetWords: number;
  dueCardsToday: number;
  learningWords: number;
  dailyCardsDone: number;
  dailyCardsGoal: number;
  studyDeckHref: string;
  quizHref: string;
  weeklyDays: WeeklyDayStatus[];
  goalTargets: GoalQuickTarget[];
}
