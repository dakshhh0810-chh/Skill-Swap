/**
 * Edit this constant to display your own roll number on the SkillSwap landing page.
 */
export const STUDENT_ROLL_NUMBER = '2601010043';

export const INITIAL_MEMBER_CREDITS = 10;
export const MIN_CREDIT_COST = 1;
export const MAX_CREDIT_COST = 5;
export const MAX_ACTIVE_BOOKINGS = 3;
export const TWO_HOURS_MS = 2 * 60 * 60 * 1000; // 7,200,000 ms
export const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export const STORAGE_KEY = 'skillswap_platform_state_v1';

export const SKILL_CATEGORIES = [
  'Programming',
  'Design',
  'Music',
  'Languages',
  'Academics',
  'Data & AI',
] as const;

export const SKILL_LEVELS = ['Beginner', 'Intermediate', 'Advanced'] as const;
