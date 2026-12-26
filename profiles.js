import { emptyProgress, normalizeProgress } from './progress.js';

export const avatarOptions = ['✦', '🚀', '🤖', '🪐', '🧠', '⚡', '🌙', '🦊'];

export function emptyProfile(id = 'profile-default', name = 'Tech Explorer', avatar = '✦') {
  return {
    id,
    name,
    avatar,
    progress: emptyProgress(),
    savedDiscoveries: [],
    completedCourses: [],
    recentGames: [],
    streak: { days: 0, lastActive: null }
  };
}

export function normalizeProfile(value, index = 0) {
  if (!value || typeof value !== 'object') return emptyProfile(`profile-${index + 1}`, `Explorer ${index + 1}`);
  const fallback = emptyProfile(
    typeof value.id === 'string' && value.id ? value.id : `profile-${index + 1}`,
    typeof value.name === 'string' && value.name.trim() ? value.name.trim().slice(0, 32) : `Explorer ${index + 1}`,
    avatarOptions.includes(value.avatar) ? value.avatar : '✦'
  );
  const streak = value.streak && typeof value.streak === 'object' ? value.streak : {};
  return {
    ...fallback,
    progress: normalizeProgress(value.progress),
    savedDiscoveries: Array.isArray(value.savedDiscoveries) ? [...new Set(value.savedDiscoveries.filter(item => typeof item === 'string'))] : [],
    completedCourses: Array.isArray(value.completedCourses) ? [...new Set(value.completedCourses.filter(item => typeof item === 'string'))] : [],
    recentGames: Array.isArray(value.recentGames) ? [...new Set(value.recentGames.filter(item => typeof item === 'string'))].slice(0, 5) : [],
    streak: {
      days: Number.isSafeInteger(streak.days) && streak.days > 0 ? streak.days : 0,
      lastActive: typeof streak.lastActive === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(streak.lastActive) ? streak.lastActive : null
    }
  };
}

export function normalizeUserState(value) {
  const profiles = value && Array.isArray(value.profiles) && value.profiles.length
    ? value.profiles.map(normalizeProfile)
    : [emptyProfile()];
  const activeProfileId = profiles.some(profile => profile.id === value?.activeProfileId)
    ? value.activeProfileId
    : profiles[0].id;
  return { activeProfileId, profiles };
}

export function activeProfile(state) {
  const normalized = normalizeUserState(state);
  return normalized.profiles.find(profile => profile.id === normalized.activeProfileId);
}

export function createProfile(state, name, avatar = '✦') {
  const next = normalizeUserState(state);
  const cleanName = typeof name === 'string' ? name.trim().slice(0, 32) : '';
  if (!cleanName) return { state: next, created: false };
  const id = `profile-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const profile = emptyProfile(id, cleanName, avatarOptions.includes(avatar) ? avatar : '✦');
  next.profiles.push(profile);
  next.activeProfileId = id;
  return { state: next, created: true };
}

export function updateProfile(state, profileId, name, avatar) {
  const next = normalizeUserState(state);
  const cleanName = typeof name === 'string' ? name.trim().slice(0, 32) : '';
  const profile = next.profiles.find(item => item.id === profileId);
  if (!profile || !cleanName) return next;
  profile.name = cleanName;
  profile.avatar = avatarOptions.includes(avatar) ? avatar : profile.avatar;
  return next;
}

export function switchProfile(state, profileId) {
  const next = normalizeUserState(state);
  if (next.profiles.some(profile => profile.id === profileId)) next.activeProfileId = profileId;
  return next;
}

export function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function recordLearningDay(profile, date = new Date()) {
  const next = normalizeProfile(profile);
  const today = dateKey(date);
  const yesterday = dateKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1));
  if (next.streak.lastActive === today) return next;
  next.streak.days = next.streak.lastActive === yesterday ? next.streak.days + 1 : 1;
  next.streak.lastActive = today;
  return next;
}

export function currentStreak(profile, date = new Date()) {
  const normalized = normalizeProfile(profile);
  const today = dateKey(date);
  const yesterday = dateKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1));
  return normalized.streak.lastActive === today || normalized.streak.lastActive === yesterday ? normalized.streak.days : 0;
}

export function toggleSavedDiscovery(profile, discoveryId) {
  const next = normalizeProfile(profile);
  if (next.savedDiscoveries.includes(discoveryId)) {
    next.savedDiscoveries = next.savedDiscoveries.filter(id => id !== discoveryId);
  } else {
    next.savedDiscoveries.push(discoveryId);
  }
  return next;
}

export function completeCourse(profile, courseId, date = new Date()) {
  const next = normalizeProfile(profile);
  const firstTime = !next.completedCourses.includes(courseId);
  if (firstTime) {
    next.completedCourses.push(courseId);
    next.progress.points += 50;
  }
  return { profile: recordLearningDay(next, date), firstTime };
}

export function recordPlayedGame(profile, gameId, date = new Date()) {
  const next = recordLearningDay(profile, date);
  next.recentGames = [gameId, ...next.recentGames.filter(id => id !== gameId)].slice(0, 5);
  return next;
}

export function xpLevel(xp) {
  const safeXp = Number.isSafeInteger(xp) && xp > 0 ? xp : 0;
  const level = Math.floor(safeXp / 100) + 1;
  return { level, current: safeXp % 100, next: 100, percent: safeXp % 100 };
}
