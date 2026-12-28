import { emptyProgress, normalizeProgress } from './progress.js';
export function isValidTimeZone(value) {
  if (value === 'system') return true;
  if (typeof value !== 'string' || !value) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return true;
  } catch (error) {
    if (error instanceof RangeError) return false;
    throw error;
  }
}

export function timeZoneOptions(selected = 'system') {
  const system = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const zones = typeof Intl.supportedValuesOf === 'function'
    ? Intl.supportedValuesOf('timeZone')
    : ['America/New_York', 'Europe/London', 'Asia/Tokyo', 'Australia/Sydney'];
  return [...new Set(['UTC', system, ...zones, selected].filter(zone => zone !== 'system' && isValidTimeZone(zone)))].sort();
}

export function timeInZone(date = new Date(), timeZone = 'system') {
  const options = timeZone === 'system' ? {} : { timeZone };
  const formatter = new Intl.DateTimeFormat(undefined, { ...options, hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
  const dateText = new Intl.DateTimeFormat(undefined, { ...options, year: 'numeric', month: 'short', day: 'numeric' }).format(date);
  const hour = Number(new Intl.DateTimeFormat('en-GB', { ...options, hour: '2-digit', hourCycle: 'h23' }).format(date));
  return { text: formatter.format(date), dateText, hour };
}

export const avatarOptions = [
  '✦', '🚀', '🤖', '🪐', '🧠', '⚡', '🌙', '🦊',
  '👾', '🛸', '🌟', '🌍', '☄️', '🛰️', '🔭', '🧑‍🚀',
  '🐱', '🐶', '🐼', '🐨', '🐯', '🦁', '🐸', '🐙',
  '🦉', '🐧', '🐬', '🦋', '🐝', '🦄', '🐉', '🦖',
  '🎮', '💻', '🎨', '🎵', '📚', '🔬', '💡', '🧩',
  '🌈', '🌻', '🌵', '🍀', '🍕', '🍓', '🍩', '💎'
];

export function emptyProfile(id = 'profile-default', name = 'Tech Explorer', avatar = '✦') {
  return {
    id,
    name,
    avatar,
    username: '',
    bio: '',
    picture: '',
    avatarFrame: 'default',
    createdAt: null,
    goals: [],
    projects: [],
    savedLessons: [],
    lastAcademyPassAt: null,
    notices: [],
    reminderDays: {},
    country: '',
    email: '',
    profileVisibility: 'profile',
    settings: {
      appearance: 'dark',
      timeZone: 'system',
      themeColor: 'cyan',
      fontSize: 'medium',
      dashboardLayout: 'comfortable',
      animations: true,
      notifications: {
        dailyReminders: true,
        technologyUpdates: true,
        achievements: true,
        learningAlerts: true,
        challengeReminders: true,
        email: false
      },
      privacy: {
        activityVisible: true,
        dataImprovement: false
      },
      accessibility: {
        reducedMotion: false,
        highContrast: false,
        keyboardNavigation: true,
        screenReader: false
      }
    },
    loginHistory: [],
    blockedUsers: [],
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
  const settings = value.settings && typeof value.settings === 'object' ? value.settings : {};
  const notifications = settings.notifications && typeof settings.notifications === 'object' ? settings.notifications : {};
  const privacy = settings.privacy && typeof settings.privacy === 'object' ? settings.privacy : {};
  const accessibility = settings.accessibility && typeof settings.accessibility === 'object' ? settings.accessibility : {};
  return {
    ...fallback,
    username: typeof value.username === 'string' ? value.username.slice(0, 32) : '',
    bio: typeof value.bio === 'string' ? value.bio.slice(0, 240) : '',
    picture: typeof value.picture === 'string' && value.picture.length <= 280000 && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value.picture) ? value.picture : '',
    avatarFrame: ['default', 'cyan', 'gold', 'purple'].includes(value.avatarFrame) ? value.avatarFrame : 'default',
    createdAt: typeof value.createdAt === 'string' && Number.isFinite(Date.parse(value.createdAt)) ? value.createdAt : null,
    goals: Array.isArray(value.goals) ? value.goals.filter(item => item && typeof item.id === 'string' && typeof item.title === 'string' && typeof item.done === 'boolean').map(item => ({ id: item.id, title: item.title.slice(0, 120), done: item.done })) : [],
    projects: Array.isArray(value.projects) ? value.projects.filter(item => item && typeof item.id === 'string' && typeof item.title === 'string').map(item => ({
      id: item.id, title: item.title.slice(0, 80),
      technologies: typeof item.technologies === 'string' ? item.technologies.slice(0, 120) : '',
      github: isGitHubUrl(item.github) ? item.github : ''
    })) : [],
    savedLessons: Array.isArray(value.savedLessons) ? [...new Set(value.savedLessons.filter(item => typeof item === 'string'))] : [],
    lastAcademyPassAt: typeof value.lastAcademyPassAt === 'string' && Number.isFinite(Date.parse(value.lastAcademyPassAt)) ? value.lastAcademyPassAt : null,
    notices: Array.isArray(value.notices) ? value.notices.filter(item => item && typeof item.id === 'string' && typeof item.message === 'string' && typeof item.date === 'string' && Number.isFinite(Date.parse(item.date))).slice(0, 30).map(item => ({ id: item.id, message: item.message.slice(0, 200), date: item.date })) : [],
    reminderDays: {
      dailyReminders: typeof value.reminderDays?.dailyReminders === 'string' ? value.reminderDays.dailyReminders : '',
      challengeReminders: typeof value.reminderDays?.challengeReminders === 'string' ? value.reminderDays.challengeReminders : ''
    },
    country: typeof value.country === 'string' ? value.country.slice(0, 64) : '',
    email: typeof value.email === 'string' ? value.email.slice(0, 120) : '',
    profileVisibility: ['profile', 'private'].includes(value.profileVisibility) ? value.profileVisibility : 'profile',
    settings: {
      appearance: ['light', 'dark', 'colorful', 'system'].includes(settings.appearance) ? settings.appearance : 'dark',
      timeZone: isValidTimeZone(settings.timeZone) ? settings.timeZone : 'system',
      themeColor: ['cyan', 'purple', 'blue', 'green', 'orange'].includes(settings.themeColor) ? settings.themeColor : 'cyan',
      fontSize: ['small', 'medium', 'large'].includes(settings.fontSize) ? settings.fontSize : 'medium',
      dashboardLayout: ['comfortable', 'compact', 'wide'].includes(settings.dashboardLayout) ? settings.dashboardLayout : 'comfortable',
      animations: typeof settings.animations === 'boolean' ? settings.animations : true,
      notifications: {
        dailyReminders: typeof notifications.dailyReminders === 'boolean' ? notifications.dailyReminders : true,
        technologyUpdates: typeof notifications.technologyUpdates === 'boolean' ? notifications.technologyUpdates : true,
        achievements: typeof notifications.achievements === 'boolean' ? notifications.achievements : true,
        learningAlerts: typeof notifications.learningAlerts === 'boolean' ? notifications.learningAlerts : true,
        challengeReminders: typeof notifications.challengeReminders === 'boolean' ? notifications.challengeReminders : true,
        email: typeof notifications.email === 'boolean' ? notifications.email : false
      },
      privacy: {
        activityVisible: typeof privacy.activityVisible === 'boolean' ? privacy.activityVisible : true,
        dataImprovement: typeof privacy.dataImprovement === 'boolean' ? privacy.dataImprovement : false
      },
      accessibility: {
        reducedMotion: typeof accessibility.reducedMotion === 'boolean' ? accessibility.reducedMotion : false,
        highContrast: typeof accessibility.highContrast === 'boolean' ? accessibility.highContrast : false,
        keyboardNavigation: typeof accessibility.keyboardNavigation === 'boolean' ? accessibility.keyboardNavigation : true,
        screenReader: typeof accessibility.screenReader === 'boolean' ? accessibility.screenReader : false
      }
    },
    loginHistory: Array.isArray(value.loginHistory)
      ? value.loginHistory.filter(item => item && typeof item === 'object').slice(0, 10)
      : [],
    blockedUsers: Array.isArray(value.blockedUsers) ? [...new Set(value.blockedUsers.filter(item => typeof item === 'string'))] : [],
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
  profile.createdAt = new Date().toISOString();
  next.profiles.push(profile);
  next.activeProfileId = id;
  return { state: next, created: true };
}

export function isGitHubUrl(value) {
  if (typeof value !== 'string' || !value) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname.toLowerCase() === 'github.com' && !url.username && !url.password;
  } catch {
    return false;
  }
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

export function addNotice(profile, type, message, date = new Date()) {
  const next = normalizeProfile(profile);
  if (!['dailyReminders', 'challengeReminders', 'achievements', 'learningAlerts'].includes(type)) {
    throw new Error('Unknown notification type.');
  }
  if (!next.settings.notifications[type]) return next;
  next.notices = [{ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, message, date: date.toISOString() }, ...next.notices].slice(0, 30);
  return next;
}

export function queueDailyReminders(profile, date = new Date()) {
  let next = normalizeProfile(profile);
  const today = dateKey(date);
  const reminders = [
    ['dailyReminders', 'Take a moment to learn something today.'],
    ['challengeReminders', 'Try a challenge in Tech Games.']
  ];
  for (const [type, message] of reminders) {
    if (next.settings.notifications[type] && next.reminderDays[type] !== today &&
      (type !== 'dailyReminders' || next.streak.lastActive !== today)) {
      next = addNotice(next, type, message, date);
      next.reminderDays[type] = today;
    }
  }
  return next;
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
