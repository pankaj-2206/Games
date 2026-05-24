// Profile & Streak Storage (TypeScript)

export interface GameHistory {
  id: string;
  difficulty: 'easy' | 'medium' | 'hard' | 'custom';
  startTime: number;
  endTime: number;
  solved: boolean;
  timeSpent: number; // in seconds
}

export interface UserProfile {
  name: string;
  isGuest: boolean;
  history: GameHistory[];
  currentStreak: number;
  longestStreak: number;
  lastSolvedDate: string | null; // Format: YYYY-MM-DD
  achievements: string[]; // Array of achievement IDs
}

export interface Achievement {
  id: string;
  title: string;
  desc: string;
  icon: string;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_win', title: 'Sudoku Novice', desc: 'Solve your first Sudoku puzzle', icon: 'Award' },
  { id: 'speed_demon', title: 'Speed Demon', desc: 'Solve a puzzle in less than 5 minutes', icon: 'Zap' },
  { id: 'master_solver', title: 'Grandmaster', desc: 'Solve a Hard difficulty puzzle', icon: 'ShieldAlert' },
  { id: 'streak_3', title: 'Streak Starter', desc: 'Solve puzzles 3 days in a row', icon: 'Flame' },
  { id: 'streak_7', title: 'Zen Champion', desc: 'Solve puzzles 7 days in a row', icon: 'Trophy' }
];

const LOCAL_STORAGE_KEY = 'family_sudoku_profile';

// Get current date string in local timezone (YYYY-MM-DD)
export function getLocalDateString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Generate a default profile
export function createDefaultProfile(name: string = 'Guest', isGuest: boolean = true): UserProfile {
  return {
    name,
    isGuest,
    history: [],
    currentStreak: 0,
    longestStreak: 0,
    lastSolvedDate: null,
    achievements: []
  };
}

// Load profile from local storage
export function loadProfile(): UserProfile {
  try {
    const data = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (data) {
      return JSON.parse(data);
    }
  } catch (e) {
    console.error('Failed to load profile from localStorage:', e);
  }
  return createDefaultProfile();
}

// Save profile to local storage
export function saveProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(profile));
  } catch (e) {
    console.error('Failed to save profile to localStorage:', e);
  }
}

// Record a completed game and update streaks/achievements
export function recordGame(
  profile: UserProfile,
  difficulty: 'easy' | 'medium' | 'hard' | 'custom',
  timeSpent: number,
  solved: boolean
): { updatedProfile: UserProfile; newAchievements: Achievement[] } {
  const newHistory: GameHistory = {
    id: Math.random().toString(36).substring(2, 9),
    difficulty,
    startTime: Date.now() - timeSpent * 1000,
    endTime: Date.now(),
    solved,
    timeSpent
  };

  const updatedHistory = [newHistory, ...profile.history];
  let currentStreak = profile.currentStreak;
  let longestStreak = profile.longestStreak;
  let lastSolvedDate = profile.lastSolvedDate;
  const newAchievements: Achievement[] = [];

  if (solved) {
    const today = getLocalDateString();
    
    if (lastSolvedDate === null) {
      // First solve ever
      currentStreak = 1;
    } else if (lastSolvedDate === today) {
      // Already solved today, streak remains same
    } else {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
      
      if (lastSolvedDate === yesterdayStr) {
        // Solved yesterday, streak increment
        currentStreak += 1;
      } else {
        // Streak broken
        currentStreak = 1;
      }
    }

    lastSolvedDate = today;
    if (currentStreak > longestStreak) {
      longestStreak = currentStreak;
    }

    // Check Achievements
    const earnedSet = new Set(profile.achievements);

    // 1. First Win
    if (!earnedSet.has('first_win')) {
      earnedSet.add('first_win');
      newAchievements.push(ACHIEVEMENTS.find(a => a.id === 'first_win')!);
    }

    // 2. Speed Demon (< 5 mins)
    if (!earnedSet.has('speed_demon') && timeSpent < 300) {
      earnedSet.add('speed_demon');
      newAchievements.push(ACHIEVEMENTS.find(a => a.id === 'speed_demon')!);
    }

    // 3. Grandmaster (Hard difficulty win)
    if (!earnedSet.has('master_solver') && difficulty === 'hard') {
      earnedSet.add('master_solver');
      newAchievements.push(ACHIEVEMENTS.find(a => a.id === 'master_solver')!);
    }

    // 4. Streak 3
    if (!earnedSet.has('streak_3') && currentStreak >= 3) {
      earnedSet.add('streak_3');
      newAchievements.push(ACHIEVEMENTS.find(a => a.id === 'streak_3')!);
    }

    // 5. Streak 7
    if (!earnedSet.has('streak_7') && currentStreak >= 7) {
      earnedSet.add('streak_7');
      newAchievements.push(ACHIEVEMENTS.find(a => a.id === 'streak_7')!);
    }

    profile.achievements = Array.from(earnedSet);
  }

  const updatedProfile: UserProfile = {
    ...profile,
    history: updatedHistory,
    currentStreak,
    longestStreak,
    lastSolvedDate,
    achievements: profile.achievements
  };

  saveProfile(updatedProfile);
  return { updatedProfile, newAchievements };
}
