import { describe, expect, it } from 'vitest';
import {
  getDailyCardsForMinutes,
  getOnboardingGoalMeta,
  ONBOARDING_FEATURED_WORLDS,
  ONBOARDING_GOAL_OPTIONS,
  ONBOARDING_TIME_OPTIONS,
  parseOnboardingFromUserMetadata,
} from '@/shared/constants/onboarding';
import { BACKGROUND_WORLDS } from '@/shared/constants/background-worlds';
import { DEFAULT_SITE_URL, getSiteUrl } from '@/shared/seo/site-config';

describe('Onboarding Preferences & SEO Site Config', () => {
  it('maps 5 / 12 / 25 minute budgets to 10 / 20 / 35 daily cards accurately', () => {
    expect(ONBOARDING_TIME_OPTIONS).toHaveLength(3);
    expect(getDailyCardsForMinutes(5)).toBe(10);
    expect(getDailyCardsForMinutes(12)).toBe(20);
    expect(getDailyCardsForMinutes(25)).toBe(35);
  });

  it('references only real background worlds and valid goal options', () => {
    expect(ONBOARDING_GOAL_OPTIONS).toHaveLength(4);
    for (const worldId of ONBOARDING_FEATURED_WORLDS) {
      expect(BACKGROUND_WORLDS[worldId]).toBeDefined();
    }
    expect(getOnboardingGoalMeta('ielts').recommendedCefr).toBe('B2');
    expect(getOnboardingGoalMeta('foundation_a1_a2').recommendedCefr).toBe('A2');
  });

  it('parses Supabase user_metadata safely for onboarding state', () => {
    expect(parseOnboardingFromUserMetadata(null)).toBeNull();
    expect(parseOnboardingFromUserMetadata({})).toBeNull();

    const parsed = parseOnboardingFromUserMetadata({
      onboarding_completed: true,
      learning_goal: 'work_toeic',
      daily_minutes: 25,
      preferred_cefr: 'b1',
    });
    expect(parsed).toEqual({
      onboarding_completed: true,
      learning_goal: 'work_toeic',
      daily_minutes: 25,
      daily_word_goal: 35,
      preferred_cefr: 'B1',
    });
  });

  it('resolves valid origin from getSiteUrl()', () => {
    const url = getSiteUrl();
    expect(url.startsWith('http://') || url.startsWith('https://')).toBe(true);
    expect(DEFAULT_SITE_URL).toContain('https://');
  });
});
