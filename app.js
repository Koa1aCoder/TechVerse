import { topics, trivia, codingQuiz, facts, badges } from './data.js';
import { normalizeProgress, completeActivity, scoreAnswers, recordAcademyAttempt } from './progress.js';
import { academyLanguages, academyDifficulties, academyLessons, createAcademyQuiz, highlightAcademyCode, searchAcademyLessons } from './academy.js';
import { renderWelcomeCenter, timeGreeting } from './welcome.js';
import { readProfilePicture } from './profile-picture.js';
import {
  activeProfile, addNotice, avatarOptions, completeCourse, createProfile, currentStreak, isGitHubUrl, isValidTimeZone, normalizeUserState,
  queueDailyReminders, recordLearningDay, recordPlayedGame, switchProfile, timeInZone, timeZoneOptions, toggleSavedDiscovery, updateProfile, xpLevel
} from './profiles.js';

const app = document.querySelector('#app');
const storageKey = 'techverse-users-v1';
const legacyStorageKey = 'techverse-progress-v1';
const navigation = [
  ['home', '⌂', 'Dashboard'], ['academy', '⌨', 'Coding Academy'], ['ai', '✳', 'AI Discovery'], ['coding', '⌨', 'Coding Playground'],
  ['robotics', '⌘', 'Robotics Lab'], ['cyber', '◇', 'Cybersecurity'], ['future', '✦', 'Future Tech'],
  ['games', '♧', 'Tech Games'], ['achievements', '★', 'Achievements'], ['settings', '⚙', 'Settings'], ['account', '👤', 'Account']
];
const resources = [
  ...topics.map(t => ({ id: t.id, title: t.short, category: t.category, icon: t.icon, color: t.color, description: t.description })),
  { id: 'coding', title: 'Coding Playground', category: 'Coding', icon: '⌨', color: 'blue', description: 'Write real HTML, CSS, and JavaScript and see what you create.' },
  { id: 'games', title: 'Tech Games', category: 'Games', icon: '♧', color: 'gold', description: 'Play trivia, solve coding puzzles, and put your memory to the test.' }
];
let userState = normalizeUserState(null);
let profile = activeProfile(userState);
let progress = profile.progress;
let storageWarning = '';
try {
  const savedUsers = localStorage.getItem(storageKey);
  if (savedUsers) {
    userState = normalizeUserState(JSON.parse(savedUsers));
  } else {
    const savedProgress = localStorage.getItem(legacyStorageKey);
    if (savedProgress) {
      profile = { ...profile, progress: normalizeProgress(JSON.parse(savedProgress)) };
      userState.profiles[0] = profile;
    } else {
      profile = { ...profile, createdAt: new Date().toISOString() };
      userState.profiles[0] = profile;
    }
  }
  profile = activeProfile(userState);
  progress = profile.progress;
} catch {
  storageWarning = 'Profiles could not be loaded or saved in this browser. You can still explore and play.';
}
let search = '';
let category = 'All';
let quizState = null;
let memory = null;
let academyLanguage = 'javascript';
let academyDifficulty = 'Beginner';
let academySearch = '';
let academySearchDifficulty = 'All';
let academyQuizState = null;
let lastAcademyQuestions = {};
let editingProjectId = null;
let certificateLanguage = null;
let welcomeMessage = '';
let welcomeError = false;
let focusPortfolio = false;
let controlMessage = '';
let editorCode = `<!doctype html>
<html>
<head>
  <style>
    body { font-family: sans-serif; background: #e8faff; color: #172554; padding: 24px; }
    button { padding: 10px; cursor: pointer; }
  </style>
</head>
<body>
  <!-- Add your heading here -->
  <p>Welcome to my first creation.</p>
  <button onclick="this.textContent = 'You clicked me!'">Click me</button>
</body>
</html>`;

const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const avatarContent = item => item.picture ? `<img src="${escapeHTML(item.picture)}" alt="">` : escapeHTML(item.avatar);
const route = () => {
  const id = location.hash.slice(1) || 'home';
  return navigation.some(item => item[0] === id) ? id : 'home';
};
const topicById = id => topics.find(topic => topic.id === id);
const cardIcon = (icon, color = '') => `<div class="card-icon ${color}" aria-hidden="true">${icon}</div>`;
const button = (label, action, style = 'primary') => `<button class="button ${style}" data-action="${action}">${label}</button>`;

function saveActivity(id, points, score) {
  const previous = progress;
  const result = completeActivity(progress, id, points, score);
  progress = result.progress;
  profile = recordLearningDay({ ...profile, progress });
  profile = notifyAchievements(profile, previous);
  if (Number.isFinite(score)) {
    profile = addNotice(profile, 'learningAlerts', `Completed ${quizDetails(id)?.title || 'a quiz'} with a score of ${score}.`);
  }
  saveUserState();
  return result.firstTime;
}

function notifyAchievements(current, previousProgress) {
  return badges.filter(badge => !badge.earned(previousProgress) && badge.earned(current.progress))
    .reduce((next, badge) => addNotice(next, 'achievements', `Achievement unlocked: ${badge.title}.`), current);
}

function refreshReminders() {
  if (storageWarning) return;
  const next = queueDailyReminders(profile);
  if (next.reminderDays.dailyReminders !== profile.reminderDays.dailyReminders ||
      next.reminderDays.challengeReminders !== profile.reminderDays.challengeReminders) {
    profile = next;
    saveUserState();
  }
}

function academyLessonUnlocked(lesson) {
  const languageLessons = academyLessons.filter(item => item.language === lesson.language);
  const index = languageLessons.findIndex(item => item.id === lesson.id);
  if (index <= 0) return true;
  return progress.academyCompleted.includes(languageLessons[index - 1].id);
}

function prepareAcademyQuiz(lesson) {
  const lastAttempt = progress.academyHistory.find(item => item.lessonId === lesson.id && Array.isArray(item.questionIds));
  const questions = createAcademyQuiz(lesson, lastAcademyQuestions[lesson.id] || lastAttempt?.questionIds || []);
  lastAcademyQuestions[lesson.id] = questions.map(question => question.q);
  return { lessonId: lesson.id, questions, answers: Array(5).fill(null), submitted: false, score: 0 };
}

function saveAcademyQuiz(lesson, score, questions) {
  const previous = progress;
  const result = recordAcademyAttempt(progress, lesson, score, questions.map(question => question.q));
  progress = result.progress;
  profile = recordLearningDay({ ...profile, progress, lastAcademyPassAt: score >= 4 ? progress.academyHistory[0].date : profile.lastAcademyPassAt });
  profile = notifyAchievements(profile, previous);
  profile = addNotice(profile, 'learningAlerts', `${lesson.title}: ${score}/5. ${score >= 4 ? 'Lesson passed!' : 'Review and try again.'}`);
  saveUserState();
  return result.firstPass;
}

function saveUserState() {
  userState = normalizeUserState({
    ...userState,
    profiles: userState.profiles.map(item => item.id === profile.id ? profile : item)
  });
  profile = activeProfile(userState);
  progress = profile.progress;
  try {
    localStorage.setItem(storageKey, JSON.stringify(userState));
    storageWarning = '';
  } catch {
    storageWarning = 'Profiles could not be saved in this browser. You can still explore and play.';
  }
  updateChrome();
  applyPreferences();
  return !storageWarning;
}

function applyPreferences(settings = profile.settings) {
  const body = document.body;
  const dark = settings.appearance === 'dark' || (settings.appearance === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  body.dataset.theme = settings.appearance === 'colorful' ? 'colorful' : settings.appearance === 'light' || (settings.appearance === 'system' && !dark) ? 'light' : 'dark';
  body.dataset.color = settings.themeColor;
  body.dataset.fontSize = settings.fontSize;
  body.dataset.layout = settings.dashboardLayout;
  body.classList.toggle('reduced-motion', !settings.animations || settings.accessibility.reducedMotion);
  body.classList.toggle('high-contrast', settings.accessibility.highContrast);
  body.classList.toggle('screen-reader-support', settings.accessibility.screenReader);
}

function updateChrome() {
  document.querySelectorAll('[data-points]').forEach(node => { node.textContent = progress.points; });
  document.querySelectorAll('[data-profile-name]').forEach(node => { node.textContent = profile.name; });
  document.querySelectorAll('[data-profile-avatar]').forEach(node => { node.innerHTML = avatarContent(profile); });
  document.querySelectorAll('[data-profile-level]').forEach(node => { node.textContent = xpLevel(progress.points).level; });
  document.querySelectorAll('[data-notification-count]').forEach(node => { node.textContent = profile.notices.length; });
  updateClock();
  const notice = document.querySelector('#storage-notice');
  if (notice) {
    notice.textContent = storageWarning;
    notice.hidden = !storageWarning;
  }
}

function updateClock() {
  const date = new Date();
  const clock = document.querySelector('[data-world-clock]');
  if (clock) {
    const localTime = timeInZone(date, profile.settings.timeZone);
    clock.textContent = `${localTime.dateText}\n${localTime.text}`;
    clock.dateTime = date.toISOString();
    clock.title = profile.settings.timeZone === 'system' ? `Device time zone: ${Intl.DateTimeFormat().resolvedOptions().timeZone}` : profile.settings.timeZone;
  }
  const greeting = document.querySelector('[data-time-greeting]');
  if (greeting) greeting.textContent = `${timeGreeting(date, profile.settings.timeZone)}, ${profile.name}.`;
}

function renderProfileDialog() {
  const root = document.querySelector('#profile-dialog-root');
  if (!root) return;
  root.innerHTML = `<div class="dialog-backdrop"><section class="profile-dialog" role="dialog" aria-modal="true" aria-labelledby="profile-title">
    <div class="dialog-heading"><div><span class="eyebrow">Your account on this device</span><h2 id="profile-title">Profiles</h2></div><button class="icon-button" data-action="close-profile" aria-label="Close profiles">×</button></div>
    <p class="dialog-note">Each profile keeps its own XP, streak, courses, and saved discoveries in this browser.</p>
    <div class="profile-list">${userState.profiles.map(item => `<div class="profile-row"><span class="avatar">${avatarContent(item)}</span><span class="profile-row-name"><strong>${escapeHTML(item.name)}</strong><small>Level ${xpLevel(item.progress.points).level} · ${item.progress.points} XP</small></span>${item.id === profile.id ? '<span class="current-profile">Current</span>' : `<button class="button secondary compact-button" data-action="switch-profile:${escapeHTML(item.id)}">Switch</button>`}</div>`).join('')}</div>
    <form id="edit-profile-form" class="profile-form"><h3>Edit current profile</h3><label for="profile-name">Display name</label><input id="profile-name" name="name" maxlength="32" required value="${escapeHTML(profile.name)}"><label for="profile-avatar">Fallback avatar (shown without a picture)</label><select id="profile-avatar" name="avatar">${avatarOptions.map(avatar => `<option value="${escapeHTML(avatar)}" ${profile.avatar === avatar ? 'selected' : ''}>${escapeHTML(avatar)}</option>`).join('')}</select><button class="button primary" type="submit">Save profile</button></form>
    <form id="create-profile-form" class="profile-form"><h3>Add another profile</h3><label for="new-profile-name">Display name</label><input id="new-profile-name" name="name" maxlength="32" required placeholder="e.g. Alex"><label for="new-profile-avatar">Choose an avatar</label><select id="new-profile-avatar" name="avatar">${avatarOptions.map(avatar => `<option value="${escapeHTML(avatar)}">${escapeHTML(avatar)}</option>`).join('')}</select><button class="button secondary" type="submit">Create profile</button><p class="form-feedback" role="status"></p></form>
  </section></div>`;
  root.querySelector('#profile-name')?.focus();
}

function renderShell() {
  app.innerHTML = `<div class="shell">
    <aside class="sidebar">
      <a href="#home" class="brand" aria-label="TechVerse home"><span class="brand-mark">✦</span><span>Tech<span>Verse</span></span></a>
      <div class="nav-label">Explore</div>
      <nav class="nav" aria-label="Main navigation">${navigation.map(([id, icon, label]) => `<a href="#${id}" data-route="${id}"><span class="nav-icon" aria-hidden="true">${icon}</span>${label}</a>`).join('')}</nav>
      <button class="sidebar-bottom profile-shortcut" data-action="open-profile" aria-label="Manage profiles"><span class="avatar" data-profile-avatar>${escapeHTML(profile.avatar)}</span><strong data-profile-name>${escapeHTML(profile.name)}</strong><span>Manage profile ↗</span></button>
    </aside>
    <main class="main">
      <header class="topbar"><div class="top-welcome"><strong>Your universe awaits.</strong>Keep exploring, keep growing.</div>
        <div class="top-actions"><time class="world-clock" data-world-clock></time><label class="search"><span aria-hidden="true">⌕</span><input id="search" type="search" placeholder="Search anything..." aria-label="Search TechVerse"></label><a class="notification-link" href="#settings" aria-label="Open notification settings">🔔 <span data-notification-count>${profile.notices.length}</span></a><div class="points"><b>✦</b><span data-points>${progress.points}</span> XP · Lv <span data-profile-level>${xpLevel(progress.points).level}</span></div><button class="avatar profile-trigger" data-action="open-profile" aria-label="Manage profiles"><span data-profile-avatar>${escapeHTML(profile.avatar)}</span></button></div>
      </header>
      <div class="content"><div id="storage-notice" class="notice" role="status" hidden></div><div id="view"></div>
        <footer class="footer"><span>© ${new Date().getFullYear()} TechVerse. Made for curious minds.</span><span>Explore technology. Discover tomorrow. ✦</span></footer>
      </div>
    </main>
  </div><div id="profile-dialog-root"></div>`;
  document.querySelector('#search').addEventListener('input', event => {
    search = event.target.value.trim();
    category = 'All';
    renderView();
  });
  updateChrome();
  renderView();
}

function sectionHeading(title, subtitle, link = '', href = '') {
  return `<div class="section-heading"><div><h2>${title}</h2><p>${subtitle}</p></div>${link ? `<a href="#${href}">${link} →</a>` : ''}</div>`;
}

function resourceCard(item) {
  return `<a class="card" href="#${item.id}">${cardIcon(item.icon, item.color)}<h3>${item.title}</h3><p>${item.description}</p><span class="card-link">Explore now <span>→</span></span></a>`;
}

function homePage() {
  const day = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());
  const fact = facts[Math.floor(Date.now() / 86400000) % facts.length];
  const earnedBadges = badges.filter(badge => badge.earned(progress));
  const level = xpLevel(progress.points);
  const courseCount = topics.length;
  const activityCount = topics.length + 4;
  const completedActivities = progress.completed.length;
  const gameNames = { trivia: 'Technology trivia', memory: 'Memory match', coding: 'Coding puzzles' };
  const recentGames = profile.recentGames.map(id => gameNames[id]).filter(Boolean);
  return `${renderWelcomeCenter({ profile, escapeHTML, avatarContent, message: welcomeMessage, error: welcomeError })}
    <div class="page-heading"><div><h2>Your learning journey <span aria-hidden="true">✦</span></h2><p>All your progress, in one place.</p></div><span class="date">◷ &nbsp; ${escapeHTML(day)}</span></div>
    <section class="personal-dashboard">
      <div class="card xp-card"><div class="dashboard-profile"><span class="avatar large">${avatarContent(profile)}</span><div><span class="tag">Your level</span><h2>Level ${level.level} Explorer</h2><p>${progress.points} total XP · ${level.current} / ${level.next} XP to level ${level.level + 1}</p></div></div><div class="progress-track" role="progressbar" aria-label="Progress to next level" aria-valuenow="${level.current}" aria-valuemin="0" aria-valuemax="${level.next}"><span style="width:${level.percent}%"></span></div><div class="xp-meta"><span>Level ${level.level}</span><span>${level.current}%</span><span>Level ${level.level + 1}</span></div></div>
      <div class="card stat-card"><span class="stat-symbol">🔥</span><span class="tag">Learning streak</span><strong>${currentStreak(profile)} ${currentStreak(profile) === 1 ? 'day' : 'days'}</strong><p>Keep learning each day to grow your streak.</p></div>
      <div class="card stat-card"><span class="stat-symbol">◈</span><span class="tag">Completed courses</span><strong>${profile.completedCourses.length} / ${courseCount}</strong><p>Finish a topic course to earn 50 XP.</p><button class="button text card-link" data-action="discover">Explore courses →</button></div>
      <div class="card stat-card"><span class="stat-symbol">✧</span><span class="tag">Achievements</span><strong>${earnedBadges.length} / ${badges.length}</strong><div class="mini-badges">${earnedBadges.length ? earnedBadges.map(badge => `<span title="${escapeHTML(badge.title)}">${badge.icon}</span>`).join('') : '<span class="muted-mini">Your first badge awaits</span>'}</div><a class="card-link" href="#achievements">View all badges →</a></div>
    </section>
    <section class="section dashboard-lists">
      <div class="card dashboard-list"><div class="section-heading"><div><h2>Saved discoveries</h2><p>Your personal reading list.</p></div></div>${profile.savedDiscoveries.length ? `<div class="compact-list">${profile.savedDiscoveries.map(id => topicById(id)).filter(Boolean).map(topic => `<a href="#${topic.id}" class="compact-item"><span class="list-icon">${topic.icon}</span><span><strong>${escapeHTML(topic.short)}</strong><small>${escapeHTML(topic.category)}</small></span><span class="list-arrow">→</span></a>`).join('')}</div>` : '<div class="empty-inline"><p>Save a discovery to keep it close.</p><a class="card-link" href="#ai">Browse topics →</a></div>'}</div>
      <div class="card dashboard-list"><div class="section-heading"><div><h2>Recently played</h2><p>Pick up where you left off.</p></div></div>${recentGames.length ? `<div class="compact-list">${recentGames.map(name => `<a href="#games" class="compact-item"><span class="list-icon">♧</span><span><strong>${escapeHTML(name)}</strong><small>Tech Games</small></span><span class="list-arrow">→</span></a>`).join('')}</div>` : '<div class="empty-inline"><p>Your games will show up here.</p><a class="card-link" href="#games">Explore games →</a></div>'}</div>
      <div class="card dashboard-list"><div class="section-heading"><div><h2>Completed courses</h2><p>Courses you have finished.</p></div></div>${profile.completedCourses.length ? `<div class="compact-list">${profile.completedCourses.map(id => topicById(id)).filter(Boolean).map(topic => `<a href="#${topic.id}" class="compact-item"><span class="list-icon">${topic.icon}</span><span><strong>${escapeHTML(topic.short)}</strong><small>Completed course</small></span><span class="list-arrow">✓</span></a>`).join('')}</div>` : '<div class="empty-inline"><p>Complete a topic course to see it here.</p><a class="card-link" href="#ai">Start learning →</a></div>'}</div>
      <div class="card dashboard-list personal-progress"><div class="section-heading"><div><h2>Your progress</h2><p>Activities completed across TechVerse.</p></div><a href="#achievements">Details →</a></div><div class="progress-summary"><strong>${completedActivities}</strong><span>activities completed</span><strong>${progress.points}</strong><span>XP earned</span></div><div class="progress-track" role="progressbar" aria-label="Activities completed" aria-valuenow="${Math.min(completedActivities, activityCount)}" aria-valuemin="0" aria-valuemax="${activityCount}"><span style="width:${Math.min(100, Math.round(completedActivities / activityCount * 100))}%"></span></div><small>${Math.min(completedActivities, activityCount)} of ${activityCount} featured activities completed</small></div>
    </section>
    <section class="hero"><div class="hero-copy"><div class="eyebrow"><span class="dot"></span> Your gateway to tomorrow</div><h1>Explore Technology.<br><span>Discover Tomorrow.</span></h1><p>Big ideas start with curiosity. Dive into the technologies shaping our world, one discovery at a time.</p><button class="button primary" data-action="discover">Start exploring <span>→</span></button></div><div class="hero-art" aria-hidden="true"></div></section>
    <section class="section" id="discover">${sectionHeading('Explore the universe', 'Pick a topic and let your curiosity lead the way.')}<div class="grid four">${[resources[0], resources[4], resources[1], resources[2]].map(resourceCard).join('')}</div></section>
    <section class="section">${sectionHeading('Featured discoveries', 'A little inspiration for your next big idea.', 'Explore future tech', 'future')}<div class="grid three">
      ${[['ai','✳','Artificial intelligence','How machines learn','Discover the ideas behind intelligent machines.'],['future','◉','Future technology','Beyond our world','See how space technology expands our horizons.'],['robotics','⌘','Robotics','Meet the machines','Explore how robots sense, think, and move.']].map(([id, icon, tag, title, desc]) => `<a href="#${id}" class="card discovery"><div class="discovery-art" data-symbol="${icon}" aria-hidden="true"></div><div class="discovery-body"><span class="tag">${tag}</span><h3>${title}</h3><p>${desc}</p><span class="card-link">Discover more →</span></div></a>`).join('')}
    </div></section>
    <section class="section bottom-grid"><div class="card fact-card">${cardIcon('✧', 'gold')}<div><span class="tag">Did you know?</span><h3>Today’s tech fact</h3><p>${fact}</p></div></div><div class="card challenge-card">${cardIcon('⚡', 'purple')}<div><span class="tag">Ready to play?</span><h3>Put your knowledge to the test</h3><p>Play games, earn points, and unlock badges.</p></div><a class="button secondary" href="#games">Play games →</a></div></section>`;
}

function topicPage(topic) {
  const saved = profile.savedDiscoveries.includes(topic.id);
  const completed = profile.completedCourses.includes(topic.id);
  return `<div class="page-intro"><span class="eyebrow">Explore / ${topic.category}</span><h1>${topic.title}</h1><p>${topic.description}</p></div>
    <div class="topic-actions">${button(saved ? '♥ Saved discovery' : '♡ Save discovery', `toggle-save:${topic.id}`, 'secondary')}${completed ? '<button class="button secondary" disabled>✓ Course completed</button>' : button('Mark course complete · +50 XP', `complete-course:${topic.id}`)}</div>
    <div class="topic-banner"><span class="tag">The big picture</span><h2>Let’s explore ${topic.short.toLowerCase()}</h2><p>${topic.intro}</p></div>
    ${sectionHeading('The essentials', 'Start with the building blocks.')}
    <div class="lesson-grid">${topic.lessons.map(([title, text], index) => `<article class="card">${cardIcon(['✧','◈','✦'][index], topic.color)}<h3>${title}</h3><p>${text}</p></article>`).join('')}</div>
    <section class="section" id="activity">${sectionHeading('Knowledge check', 'Put your new knowledge into practice.')}<div id="quiz-area">${quizMarkup(`quiz-${topic.id}`, topic.questions, topic.title + ' quiz')}</div></section>`;
}

function quizMarkup(id, questions, title) {
  if (!quizState || quizState.id !== id) return `<div class="card quiz"><span class="tag">Interactive activity · ${questions.length} questions</span><h3>${title}</h3><p>Answer each question, learn as you go, and earn 30 points the first time you finish.</p>${button('Start quiz →', `start-quiz:${id}`)}</div>`;
  const state = quizState;
  if (state.index >= questions.length) {
    const score = scoreAnswers(questions, state.answers);
    return `<div class="card quiz"><span class="tag">Activity complete</span><h2>Nice work, explorer!</h2><p>You scored ${score} out of ${questions.length}. ${state.firstTime ? 'You earned 30 points.' : 'Your best score is saved on this device.'}</p>${button('Try again', `start-quiz:${id}`, 'secondary')} <a class="button text" href="#achievements">View achievements →</a></div>`;
  }
  const question = questions[state.index];
  const selected = state.answers[state.index];
  return `<div class="card quiz"><div class="quiz-header"><span>${title}</span><span>Question ${state.index + 1} / ${questions.length}</span></div><h3>${escapeHTML(question.q)}</h3><div class="options">${question.options.map((option, index) => `<button class="option ${selected !== undefined && index === question.answer ? 'correct' : selected === index ? 'incorrect' : ''}" data-action="answer:${index}" ${selected !== undefined ? 'disabled' : ''}>${escapeHTML(option)}</button>`).join('')}</div>${selected !== undefined ? `<p class="feedback" role="status"><strong>${selected === question.answer ? 'Correct!' : 'Not quite.'}</strong> ${escapeHTML(question.explanation)}</p>${button(state.index === questions.length - 1 ? 'See results →' : 'Next question →', 'next-question')}` : '<p class="feedback">Choose one answer to continue.</p>'}</div>`;
}

function quizDetails(id) {
  if (id === 'quiz-trivia') return { questions: trivia, title: 'Technology trivia' };
  if (id === 'quiz-coding') return { questions: codingQuiz, title: 'Coding puzzles' };
  const topic = topics.find(item => id === `quiz-${item.id}`);
  return topic ? { questions: topic.questions, title: `${topic.title} quiz` } : null;
}

function academySearchResults() {
  if (!academySearch.trim() && academySearchDifficulty === 'All') return '<p>Search by language, topic, or keyword, or choose a difficulty.</p>';
  const results = searchAcademyLessons(academySearch, academySearchDifficulty);
  if (!results.length) return '<p>No matching lessons. Try another search or difficulty.</p>';
  return `<p>${results.length} ${results.length === 1 ? 'lesson' : 'lessons'} found.</p><div class="academy-search-results">${results.map(item => {
    const language = academyLanguages.find(candidate => candidate.id === item.language);
    const unlocked = academyLessonUnlocked(item);
    return `<button type="button" class="academy-search-result" data-action="academy-open:${item.id}" ${unlocked ? '' : 'disabled'}><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(language.name)} · ${escapeHTML(item.difficulty)}${unlocked ? '' : ' · Locked: pass the previous lesson'}</small></button>`;
  }).join('')}</div>`;
}

function updateAcademySearch() {
  const results = document.querySelector('#academy-search-results');
  if (results) results.innerHTML = academySearchResults();
}

function academyPage() {
  const language = academyLanguages.find(item => item.id === academyLanguage) || academyLanguages[0];
  const languageLessons = academyLessons.filter(item => item.language === language.id);
  const completedCount = languageLessons.filter(item => progress.academyCompleted.includes(item.id)).length;
  const languagePercent = Math.round(completedCount / languageLessons.length * 100);
  const lesson = languageLessons.find(item => item.difficulty === academyDifficulty) || languageLessons[0];
  const unlocked = academyLessonUnlocked(lesson);
  const lessonIndex = languageLessons.findIndex(item => item.id === lesson.id);

  return `<div class="academy-hero"><div><span class="eyebrow">TechVerse Coding Academy</span><h1>Learn by building.</h1><p>Master ${academyLanguages.map(item => item.name).join(', ')} through clear lessons, guided practice, and real quizzes. Progress is saved on this device for your local profile.</p></div><div class="academy-xp"><span>Total XP</span><strong>${progress.points} ✦</strong></div></div>
    <section class="language-grid" aria-label="Programming languages">${academyLanguages.map(item => {
      const lessons = academyLessons.filter(candidate => candidate.language === item.id);
      const count = lessons.filter(candidate => progress.academyCompleted.includes(candidate.id)).length;
      return `<button class="language-card ${item.id === language.id ? 'active' : ''}" data-action="academy-language:${item.id}" aria-pressed="${item.id === language.id}">
        <span class="language-logo ${item.color}">${item.icon}</span><span><strong>${item.name}</strong><small>${count} / ${lessons.length} lessons</small></span><span class="language-progress" role="progressbar" aria-label="${item.name} progress" aria-valuenow="${count}" aria-valuemin="0" aria-valuemax="${lessons.length}"><span style="width:${Math.round(count / lessons.length * 100)}%"></span></span>
      </button>`;
    }).join('')}</section>
    <section class="card academy-search"><h2>Find a lesson</h2><div class="academy-search-controls"><label>Search lessons<input id="academy-search" type="search" value="${escapeHTML(academySearch)}" placeholder="Language, topic, or keyword"></label><label>Filter by difficulty<select id="academy-search-difficulty">${['All', ...academyDifficulties].map(item => `<option value="${item}" ${academySearchDifficulty === item ? 'selected' : ''}>${item === 'All' ? 'All difficulties' : item}</option>`).join('')}</select></label></div><div id="academy-search-results" aria-live="polite">${academySearchResults()}</div></section>
    <section class="difficulty-tabs" aria-label="Difficulty">${academyDifficulties.map(difficulty => `<button class="chip ${academyDifficulty === difficulty ? 'active' : ''}" data-action="academy-difficulty:${difficulty}" aria-pressed="${academyDifficulty === difficulty}">${difficulty}</button>`).join('')}</section>
    <div class="academy-layout">
      <aside class="lesson-track card" aria-label="${language.name} lessons">
        <div class="lesson-track-heading"><span>${language.name} track</span><strong>${completedCount}/${languageLessons.length}</strong></div>
        <div class="progress-track" role="progressbar" aria-label="${language.name} completion" aria-valuenow="${completedCount}" aria-valuemin="0" aria-valuemax="${languageLessons.length}"><span style="width:${languagePercent}%"></span></div>
        ${languageLessons.map((item, index) => {
          const complete = progress.academyCompleted.includes(item.id);
          const canOpen = academyLessonUnlocked(item);
          return `<button class="lesson-track-item ${lesson.id === item.id ? 'active' : ''} ${complete ? 'complete' : ''}" data-action="${canOpen ? `academy-open:${item.id}` : 'academy-locked'}" ${canOpen ? '' : 'aria-disabled="true"'}>
            <span class="lesson-step">${complete ? '✓' : index + 1}</span><span><strong>${item.title}</strong><small>${item.difficulty}${canOpen ? '' : ' · Locked'}</small></span>${canOpen ? '<span>›</span>' : '<span>🔒</span>'}
          </button>`;
        }).join('')}
      </aside>
      <div class="academy-lesson" id="academy-lesson" tabindex="-1">
        ${!unlocked ? `<div class="card academy-locked"><span class="stat-symbol">🔒</span><h2>Finish the previous lesson to unlock this track</h2><p>Pass the quiz with at least 4 out of 5 correct.</p></div>` : `
          <article class="card lesson-content">
            <div class="lesson-meta"><span class="tag">${language.name}</span><span class="tag">${lesson.difficulty}</span><span>Lesson ${lessonIndex + 1} of ${languageLessons.length}</span></div>
            <h2>${lesson.title}</h2>
            ${button(profile.savedLessons.includes(lesson.id) ? '★ Remove bookmark' : '☆ Bookmark lesson', `bookmark-lesson:${lesson.id}`, 'secondary')}
            <h3>Learning objectives</h3>
            <ul class="objectives">${lesson.objectives.map(objective => `<li>${escapeHTML(objective)}</li>`).join('')}</ul>
            <h3>Explanation</h3><p>${lesson.explanation}</p>
            <h3>Code example</h3><pre class="code-example"><code>${highlightAcademyCode(lesson.example, lesson.language)}</code></pre>
          </article>
          <article class="card guided-practice">
            <span class="tag">Guided practice</span><h3>Try it yourself</h3><p>${lesson.practice}</p>
            <label for="academy-practice">Write your code or a short code description</label>
            <textarea id="academy-practice" spellcheck="false" placeholder="Type your solution here..."></textarea>
            <button class="button secondary" data-action="academy-practice:${lesson.id}">Show practice hints</button>
            <p class="feedback" id="academy-practice-feedback" role="status">Hints look for example terms; your code is not executed or graded.</p>
          </article>
          ${academyQuizMarkup(lesson)}
        `}
      </div>
    </div>`;
}

function academyQuizMarkup(lesson) {
  if (!academyQuizState || academyQuizState.lessonId !== lesson.id) {
    const best = progress.academyScores[lesson.id];
    return `<article class="card academy-quiz-intro"><span class="tag">Five-question quiz</span><h3>Knowledge check</h3><p>Answer 4 of 5 questions correctly to pass and unlock the next lesson.</p>${Number.isFinite(best) ? `<p class="best-score">Best score: ${best}/5</p>` : ''}${button('Start quiz →', `academy-start:${lesson.id}`)}</article>`;
  }
  const state = academyQuizState;
  if (!state.submitted) {
    return `<article class="card academy-quiz"><div class="quiz-header"><span>${lesson.title} quiz</span><span>5 questions</span></div><form id="academy-quiz-form">${state.questions.map((question, questionIndex) => `<fieldset class="academy-question"><legend>${questionIndex + 1}. ${escapeHTML(question.q)}</legend><div class="options">${question.choices.map((choice, choiceIndex) => `<label class="academy-choice"><input type="radio" name="academy-q-${questionIndex}" value="${choiceIndex}" ${state.answers[questionIndex] === choiceIndex ? 'checked' : ''}><span>${escapeHTML(choice)}</span></label>`).join('')}</div></fieldset>`).join('')}<button class="button primary" type="submit">Submit 5 answers</button></form></article>`;
  }
  const passed = state.score >= 4;
  return `<article class="card academy-quiz-results"><span class="tag">${passed ? 'Lesson passed' : 'Keep practicing'}</span><h2>Score: ${state.score}/5</h2><p>${passed ? (state.firstPass ? 'Excellent work. You passed and earned 50 XP.' : 'Excellent work. You passed again; XP is awarded once per lesson.') : 'You need 4/5 to pass. Review the answers below, then retry.'}</p><div class="review-list">${state.questions.map((question, index) => {
    const correct = state.answers[index] === question.answer;
    return `<div class="review-item ${correct ? 'correct' : 'incorrect'}"><strong>${index + 1}. ${escapeHTML(question.q)}</strong><p><b>Your answer:</b> ${escapeHTML(question.choices[state.answers[index]])}</p>${correct ? '' : `<p><b>Correct answer:</b> ${escapeHTML(question.choices[question.answer])}</p>`}<p><b>${correct ? 'Correct' : 'Incorrect'}:</b> ${escapeHTML(question.explanation)}</p></div>`;
  }).join('')}</div><button class="button secondary" data-action="academy-start:${lesson.id}">Retry with a different mix</button></article>`;
}

function codingPage() {
  return `<div class="page-intro"><span class="eyebrow">Learn by creating</span><h1>Coding Playground</h1><p>Learn the building blocks of the web, then experiment with your own code.</p></div>
    <div class="lesson-grid">
      <article class="card">${cardIcon('⌗', 'blue')}<h3>1. HTML gives structure</h3><p>HTML elements organize content. Try adding a heading with <code>&lt;h1&gt;Hello TechVerse&lt;/h1&gt;</code> inside the body.</p></article>
      <article class="card">${cardIcon('◈', 'purple')}<h3>2. CSS adds style</h3><p>CSS controls how elements look. Change the <code>color</code> or <code>background</code> in the style block to make it yours.</p></article>
      <article class="card">${cardIcon('⚡', 'gold')}<h3>3. JavaScript adds action</h3><p>JavaScript makes pages interactive. The button’s <code>onclick</code> code changes its text when you click it.</p></article>
    </div>
    <section class="section">${sectionHeading('Make something', 'Challenge: add an H1 heading that says “Hello TechVerse”.')}
      <div class="card"><div class="editor-layout"><div><label class="editor-label" for="editor">HTML · CSS · JavaScript</label><textarea id="editor" spellcheck="false">${escapeHTML(editorCode)}</textarea></div><div><span class="editor-label">Live preview</span><iframe class="preview" title="Coding playground preview" sandbox="allow-scripts"></iframe></div></div>
      <div class="toolbar">${button('Run code ▶', 'run-code')}${button('Check challenge', 'check-code', 'secondary')}${button('Reset starter', 'reset-code', 'secondary')}</div><p class="feedback" id="code-feedback" role="status">Your preview runs in an isolated sandbox. Changes stay here while you explore.</p></div></section>`;
}

function gamesPage() {
  return `<div class="page-intro"><span class="eyebrow">Play & learn</span><h1>Tech Games</h1><p>Curiosity deserves a challenge. Play, practice, and earn points along the way.</p></div>
    <div class="grid three"><button class="card" data-action="open-game:trivia">${cardIcon('✦', 'purple')}<h3>Technology trivia</h3><p>Test your knowledge of the technology all around us.</p><span class="card-link">Play trivia →</span></button>
    <button class="card" data-action="open-game:memory">${cardIcon('▦', 'blue')}<h3>Memory match</h3><p>Find four pairs of technology symbols in this memory game.</p><span class="card-link">Play memory →</span></button>
    <button class="card" data-action="open-game:coding">${cardIcon('⌨', 'green')}<h3>Coding puzzles</h3><p>Put your HTML, CSS, and JavaScript knowledge to work.</p><span class="card-link">Solve puzzles →</span></button></div>
    <section class="section" id="game-area">${gameMarkup()}</section>`;
}

function gameMarkup() {
  if (memory) {
    const done = memory.matched.length === memory.cards.length;
    return `<div class="card quiz"><div class="quiz-header"><span>Memory match</span><span>${memory.matched.length / 2} / 4 pairs</span></div><h3>${done ? 'All pairs found!' : 'Find the matching pairs'}</h3><p>${done ? (memory.firstTime ? 'Great memory! You earned 30 points.' : 'Great memory! You completed the game again.') : 'Choose two cards at a time to find their match.'}</p><div class="game-grid">${memory.cards.map((symbol, index) => {
      const visible = memory.flipped.includes(index) || memory.matched.includes(index);
      return `<button class="memory-card ${memory.matched.includes(index) ? 'matched' : visible ? 'revealed' : ''}" data-action="flip:${index}" aria-label="Card ${index + 1}${visible ? `: ${symbol}` : ', face down'}" ${memory.matched.includes(index) || memory.flipped.includes(index) || memory.locked ? 'disabled' : ''}>${visible ? symbol : '?'}</button>`;
    }).join('')}</div>${button('New game', 'open-game:memory', 'secondary')}</div>`;
  }
  if (quizState && ['quiz-trivia', 'quiz-coding'].includes(quizState.id)) {
    const details = quizDetails(quizState.id);
    return quizMarkup(quizState.id, details.questions, details.title);
  }
  return '<div class="card empty"><h3>Choose your next challenge</h3><p>Select a game above to get started.</p></div>';
}

function achievementsPage() {
  const earned = badges.filter(badge => badge.earned(progress)).length;
  const academyHistory = progress.academyHistory || [];
  return `<div class="page-intro"><span class="eyebrow">Your journey</span><h1>Achievements</h1><p>Every discovery counts. Your progress is saved on this device.</p></div>
    <div class="grid three"><div class="card"><span class="tag">Total points</span><h2>${progress.points} <span aria-hidden="true">✦</span></h2><p>Earn points by completing activities.</p></div><div class="card"><span class="tag">Activities completed</span><h2>${progress.completed.length}</h2><p>Keep exploring to grow your skills.</p></div><div class="card"><span class="tag">Badges unlocked</span><h2>${earned} / ${badges.length}</h2><p>Celebrate every milestone.</p></div></div>
    <section class="section">${sectionHeading('Your badges', 'Unlock these by learning and playing.')}<div class="grid three">${badges.map(badge => `<div class="card badge ${badge.earned(progress) ? '' : 'locked'}">${cardIcon(badge.icon, badge.earned(progress) ? 'gold' : '')}<div><h3>${badge.title} ${badge.earned(progress) ? '✓' : ''}</h3><p>${badge.description}</p></div></div>`).join('')}</div></section>
    <section class="section">${sectionHeading('Completed activities', 'Your discoveries, all in one place.')}<div class="card">${progress.completed.length ? progress.completed.map(id => `<p>✓ &nbsp; ${escapeHTML(activityName(id))}${Number.isFinite(progress.bestScores[id]) ? ` · Best score: ${progress.bestScores[id]}` : ''}</p>`).join('') : '<div class="empty"><h3>Your journey starts here</h3><p>Complete a quiz, game, or coding challenge to see it here.</p><a class="button primary" href="#games">Find a challenge →</a></div>'}</div></section>
    <section class="section">${sectionHeading('Coding Academy history', 'Scores and lesson attempts saved to this profile.')}<div class="card">${academyHistory.length ? academyHistory.map(item => `<p>${item.passed ? '✓' : '↻'} &nbsp; ${escapeHTML(item.title)} · ${item.score}/5${item.passed ? ' · Passed' : ' · Review needed'} <small>${escapeHTML(new Date(item.date).toLocaleDateString())}</small></p>`).join('') : '<div class="empty"><h3>No academy attempts yet</h3><p>Start a Coding Academy quiz to build your learning history.</p><a class="button primary" href="#academy">Open Coding Academy →</a></div>'}</div></section>`;
}

function controlCenterPage() {
  const settings = profile.settings;
  const options = (values, selected) => values.map(([value, label]) => `<option value="${value}" ${selected === value ? 'selected' : ''}>${label}</option>`).join('');
  return `<div class="control-hero"><span class="eyebrow">Your TechVerse</span><h1>Control Center ⚙</h1><p>Make this space yours. Settings apply to this browser profile only.</p></div>
    ${controlMessage ? `<p class="notice" role="status">${escapeHTML(controlMessage)}</p>` : ''}
    <div class="control-grid">
      <section class="card control-card"><span class="control-icon">👤</span><h2>Account control</h2><p>Edit your name, photo, bio, portfolio, and learning goals.</p><a class="button secondary" href="#account">Open profile →</a><p class="control-note">Passwords and account sign-in are unavailable: this app has no authentication backend.</p></section>
      <section class="card control-card"><span class="control-icon">🎨</span><h2>Appearance</h2><p>Preview your changes before saving.</p>
        <form id="appearance-form" class="control-form">
          <label for="appearance">Theme</label><select id="appearance" name="appearance">${options([['dark','Dark'],['light','Light'],['colorful','Colorful'],['system','System']], settings.appearance)}</select>
          <label for="theme-color">Accent color</label><select id="theme-color" name="themeColor">${options([['cyan','Cyan'],['purple','Purple'],['blue','Blue'],['green','Green'],['orange','Orange']], settings.themeColor)}</select>
          <label for="font-size">Interface size</label><select id="font-size" name="fontSize">${options([['small','Small'],['medium','Medium'],['large','Large']], settings.fontSize)}</select>
          <label for="dashboard-layout">Dashboard layout</label><select id="dashboard-layout" name="dashboardLayout">${options([['comfortable','Comfortable'],['compact','Compact'],['wide','Wide']], settings.dashboardLayout)}</select>
          <label class="control-check"><input type="checkbox" name="animations" ${settings.animations ? 'checked' : ''}> Enable animations</label>
          <label class="control-check"><input type="checkbox" name="reducedMotion" ${settings.accessibility.reducedMotion ? 'checked' : ''}> Reduce motion</label>
          <div class="control-actions"><button type="button" class="button secondary" data-action="preview-appearance">Preview</button><button type="submit" class="button primary">Save appearance</button><button type="button" class="button secondary" data-action="cancel-preview">Cancel preview</button></div>
        </form></section>
      <section class="card control-card"><span class="control-icon">🌐</span><h2>Time zone</h2><p>Use your device's time zone or choose one for the clock and greeting. Streaks and daily challenges use your device's date.</p><form id="time-zone-form" class="control-form"><label for="time-zone">Clock time zone</label><select id="time-zone" name="timeZone"><option value="system" ${settings.timeZone === 'system' ? 'selected' : ''}>Use device time zone</option>${timeZoneOptions(settings.timeZone).map(zone => `<option value="${escapeHTML(zone)}" ${settings.timeZone === zone ? 'selected' : ''}>${escapeHTML(zone.replaceAll('_', ' '))}</option>`).join('')}</select><button class="button secondary" type="submit">Save time zone</button><p class="form-feedback" role="alert"></p></form></section>
      <section class="card control-card"><span class="control-icon">🔔</span><h2>Notifications</h2><p>In-app reminders appear when you open TechVerse. Notifications are stored on this device and are not sent in the background or by email.</p>
        <form id="notifications-form" class="control-form">
          <label class="control-check"><input type="checkbox" name="dailyReminders" ${settings.notifications.dailyReminders ? 'checked' : ''}> Daily learning reminder</label>
          <label class="control-check"><input type="checkbox" name="challengeReminders" ${settings.notifications.challengeReminders ? 'checked' : ''}> Daily challenge reminder</label>
          <label class="control-check"><input type="checkbox" name="achievements" ${settings.notifications.achievements ? 'checked' : ''}> Achievement alerts</label>
          <label class="control-check"><input type="checkbox" name="learningAlerts" ${settings.notifications.learningAlerts ? 'checked' : ''}> Quiz and lesson alerts</label>
          <button class="button secondary" type="submit">Save notification settings</button>
        </form><h3>Recent notifications</h3>${profile.notices.length ? `<div class="notification-list">${profile.notices.map(item => `<div class="control-row"><p>${escapeHTML(item.message)}</p><small>${escapeHTML(new Date(item.date).toLocaleDateString())}</small></div>`).join('')}</div>${button('Clear notifications', 'clear-notices', 'secondary')}` : '<p>No notifications yet.</p>'}
      </section>
      <section class="card control-card"><span class="control-icon">🛡</span><h2>Privacy &amp; security</h2><p>Local profiles are stored in this browser and are accessible to anyone using it. Profile visibility and password security require an account backend.</p><button class="button secondary" data-action="export-profile">Download profile data</button></section>
      <section class="card control-card"><span class="control-icon">🚀</span><h2>Learning controls</h2><p>Manage your goals, portfolio and bookmarks, or review your real learning activity.</p><a class="button secondary" href="#account">Manage learning →</a> <a class="button secondary" href="#achievements">View progress →</a></section>
      <section class="card control-card"><span class="control-icon">💬</span><h2>Help &amp; support</h2><details><summary>Where is my progress saved?</summary><p>In this browser. Clearing site data removes it; download your data first.</p></details><details><summary>How do I unlock lessons?</summary><p>Pass the previous lesson’s quiz with at least four correct answers.</p></details><p>Call support: <a class="card-link" href="tel:+14106550065">410-655-0065</a></p><p>Online problem reporting is not configured.</p></section>
      <section class="card control-card"><span class="control-icon">✦</span><h2>About TechVerse</h2><p>Version 1.0.0 · Explore technology through lessons, games and creative challenges.</p><p>Terms are not configured.</p></section>
    </div>`;
}

function accountPage() {
  const earned = badges.filter(badge => badge.earned(progress));
  const editing = profile.projects.find(project => project.id === editingProjectId);
  const completedLessons = academyLessons.filter(lesson => progress.academyCompleted.includes(lesson.id));
  const completedPaths = academyLanguages.filter(language => academyLessons.filter(lesson => lesson.language === language.id).every(lesson => progress.academyCompleted.includes(lesson.id)));
  const certificate = completedPaths.find(language => language.id === certificateLanguage);
  const recentAttempts = progress.academyHistory.filter(item => typeof item.title === 'string' && Number.isInteger(item.score) && item.score >= 0 && item.score <= 5 && typeof item.date === 'string' && Number.isFinite(Date.parse(item.date))).slice(0, 5);
  return `<div class="control-hero account-hero"><div class="avatar account-avatar frame-${profile.avatarFrame}">${avatarContent(profile)}</div><div><span class="eyebrow">Local profile</span><h1>${escapeHTML(profile.name)}</h1><p>${profile.username ? '@' + escapeHTML(profile.username) : 'Add a username to personalize your profile.'} ${profile.bio ? '· ' + escapeHTML(profile.bio) : ''}</p><small>${profile.createdAt ? `Local profile created ${escapeHTML(new Date(profile.createdAt).toLocaleDateString())}` : 'Creation date unavailable for this profile.'}</small></div></div>
    <p class="control-note">This profile is saved only in this browser. It is not a sign-in account and is not private from other users of this device.</p>
    ${controlMessage ? `<p class="notice" role="status">${escapeHTML(controlMessage)}</p>` : ''}
    ${certificate ? `<section class="card completion-certificate" id="completion-certificate" tabindex="-1" aria-labelledby="certificate-title"><span class="tag">TechVerse Coding Academy</span><h2 id="certificate-title">Certificate of completion</h2><p>This recognizes</p><h3>${escapeHTML(profile.name)}</h3><p>for passing all lessons in the <strong>${escapeHTML(certificate.name)}</strong> learning path.</p><p>${progress.academyPathCompletedAt[certificate.id] ? `Completed ${escapeHTML(new Date(progress.academyPathCompletedAt[certificate.id]).toLocaleDateString())}` : 'Completion date was not recorded.'}</p><p class="control-note">Generated from this browser’s local profile; not independently verified.</p><div class="control-actions certificate-actions"><button class="button primary" data-action="print-certificate">Print or save as PDF</button><button class="button secondary" data-action="close-certificate">Close certificate</button></div></section>` : ''}
    <div class="control-grid">
      <section class="card control-card"><h2>✎ Edit profile</h2><form id="account-profile-form" class="control-form">
        <label for="account-name">Display name</label><input id="account-name" name="name" maxlength="32" required value="${escapeHTML(profile.name)}">
        <label for="account-username">Username (optional, letters, numbers, underscore)</label><input id="account-username" name="username" maxlength="32" pattern="[A-Za-z0-9_]{3,32}" value="${escapeHTML(profile.username)}">
        <label for="account-bio">Short bio</label><textarea id="account-bio" name="bio" maxlength="240">${escapeHTML(profile.bio)}</textarea>
        <label for="account-avatar">Fallback avatar (used without a picture)</label><select id="account-avatar" name="avatar">${avatarOptions.map(avatar => `<option value="${escapeHTML(avatar)}" ${profile.avatar === avatar ? 'selected' : ''}>${escapeHTML(avatar)}</option>`).join('')}</select>
        <label for="account-picture">Profile picture from gallery or files (up to 25 MB)</label><input id="account-picture" name="picture" type="file" accept="image/*"><p>Large photos are resized on this device before saving. Some formats depend on your browser.</p>
        ${profile.picture ? `<a class="button secondary" href="${escapeHTML(profile.picture)}" download="techverse-profile.${profile.picture.startsWith('data:image/jpeg;') ? 'jpg' : profile.picture.startsWith('data:image/webp;') ? 'webp' : 'png'}">Download profile picture</a><label class="control-check"><input type="checkbox" name="removePicture"> Remove current picture</label>` : '<p>Save a profile picture to make it available for download.</p>'}
        <label for="account-frame">Avatar frame</label><select id="account-frame" name="frame">${[['default','Default'],['cyan','Cyan'],['gold','Gold'],['purple','Purple']].map(([value,label]) => `<option value="${value}" ${profile.avatarFrame === value ? 'selected' : ''}>${label}</option>`).join('')}</select>
        <button class="button primary" type="submit">Save profile</button><p class="form-feedback" role="alert"></p></form></section>
      <section class="card control-card"><h2>✦ Learning statistics</h2><div class="control-stats"><div><strong>${progress.points}</strong><span>XP</span></div><div><strong>${xpLevel(progress.points).level}</strong><span>Level</span></div><div><strong>${currentStreak(profile)}</strong><span>Day streak</span></div><div><strong>${completedLessons.length}</strong><span>Lessons passed</span></div></div>
        <h3>Skills overview</h3><p>Lessons passed in each language; this is not a proficiency assessment.</p>${academyLanguages.map(language => {
          const lessons = academyLessons.filter(lesson => lesson.language === language.id);
          const count = lessons.filter(lesson => progress.academyCompleted.includes(lesson.id)).length;
          return `<div class="skill-progress"><span>${escapeHTML(language.name)} · ${count}/${lessons.length} lessons</span><div class="progress-track" role="progressbar" aria-label="${escapeHTML(language.name)} lessons passed" aria-valuenow="${count}" aria-valuemin="0" aria-valuemax="${lessons.length}"><span style="width:${Math.round(count / lessons.length * 100)}%"></span></div></div>`;
        }).join('')}
        <h3>Recent learning activity</h3>${recentAttempts.length ? recentAttempts.map(item => `<p>${escapeHTML(item.title)} · ${item.score}/5 ${item.passed ? '· Passed' : '· Not passed'} · ${escapeHTML(new Date(item.date).toLocaleDateString())}</p>`).join('') : '<p>No academy quiz attempts yet.</p>'}
        ${profile.streak.lastActive ? `<p>Last learning day: ${escapeHTML(profile.streak.lastActive)}</p>` : ''}
        <h3>Completed lessons</h3>${completedLessons.length ? completedLessons.map(lesson => `<p>✓ ${escapeHTML(lesson.title)}${Number.isInteger(progress.academyScores[lesson.id]) && progress.academyScores[lesson.id] >= 0 && progress.academyScores[lesson.id] <= 5 ? ` · Best: ${progress.academyScores[lesson.id]}/5` : ''}</p>`).join('') : '<p>No academy lessons passed yet.</p>'}
        <h3>Achievements</h3>${earned.length ? `<div class="control-badges">${earned.map(badge => `<span title="${escapeHTML(badge.description)}">${badge.icon} ${escapeHTML(badge.title)}</span>`).join('')}</div>` : '<p>No badges unlocked yet.</p>'}<a href="#achievements" class="card-link">View activity and badges →</a></section>
      <section class="card control-card"><h2>🎯 Learning goals</h2><p>${profile.goals.filter(goal => goal.done).length} of ${profile.goals.length} goals completed.</p><form id="goal-form" class="control-form"><label for="goal-title">New goal</label><input id="goal-title" name="title" maxlength="120" required placeholder="e.g. Complete a Python lesson"><button class="button secondary" type="submit">Add goal</button></form>
        ${profile.goals.length ? profile.goals.map(goal => `<div class="control-row"><label><input type="checkbox" data-action="toggle-goal:${escapeHTML(goal.id)}" ${goal.done ? 'checked' : ''}> ${escapeHTML(goal.title)}</label><button class="button secondary compact-button" data-action="delete-goal:${escapeHTML(goal.id)}">Delete</button></div>`).join('') : '<p>No goals yet.</p>'}</section>
      <section class="card control-card" id="portfolio-section" tabindex="-1"><h2>⌨ My portfolio</h2><p>Save project details and optional GitHub links locally.</p><form id="portfolio-form" class="control-form">
        <label for="project-title">Project name</label><input id="project-title" name="title" maxlength="80" required value="${escapeHTML(editing?.title || '')}">
        <label for="project-tech">Technologies</label><input id="project-tech" name="technologies" maxlength="120" value="${escapeHTML(editing?.technologies || '')}" placeholder="HTML, CSS, JavaScript">
        <label for="project-github">GitHub URL (optional)</label><input id="project-github" name="github" type="url" value="${escapeHTML(editing?.github || '')}" placeholder="https://github.com/...">
        <button class="button secondary" type="submit">${editing ? 'Update project' : 'Add project'}</button>${editing ? '<button class="button secondary" type="button" data-action="cancel-project">Cancel editing</button>' : ''}<p class="form-feedback" role="alert"></p></form>
        ${profile.projects.length ? profile.projects.map(project => `<div class="control-row"><div><strong>${escapeHTML(project.title)}</strong><p>${escapeHTML(project.technologies)}</p>${project.github ? `<a class="card-link" href="${escapeHTML(project.github)}" target="_blank" rel="noopener noreferrer">Open GitHub ↗</a>` : ''}</div><div><button class="button secondary compact-button" data-action="edit-project:${escapeHTML(project.id)}">Edit</button> <button class="button secondary compact-button" data-action="delete-project:${escapeHTML(project.id)}">Delete</button></div></div>`).join('') : '<p>No projects yet.</p>'}</section>
      <section class="card control-card"><h2>🔖 Saved learning</h2><h3>Bookmarked lessons</h3>${profile.savedLessons.length ? profile.savedLessons.map(id => academyLessons.find(lesson => lesson.id === id)).filter(Boolean).map(lesson => `<div class="control-row"><button class="button text" data-action="open-saved-lesson:${lesson.id}">${escapeHTML(lesson.title)} →</button><button class="button secondary compact-button" data-action="bookmark-lesson:${lesson.id}">Remove</button></div>`).join('') : '<p>No lessons bookmarked yet. Bookmark one in Coding Academy.</p>'}
        <h3>Saved discoveries</h3>${profile.savedDiscoveries.length ? profile.savedDiscoveries.map(id => topicById(id)).filter(Boolean).map(topic => `<p><a class="card-link" href="#${topic.id}">${escapeHTML(topic.short)} →</a></p>`).join('') : '<p>No discoveries saved yet.</p>'}
        <h3>Completed learning paths</h3>${completedPaths.length ? completedPaths.map(language => `<div class="control-row"><strong>✓ ${escapeHTML(language.name)}</strong><button class="button secondary compact-button" data-action="view-certificate:${language.id}">View certificate</button></div>`).join('') : '<p>Pass every lesson in a language to unlock its local completion certificate.</p>'}<p class="control-note">Certificates are based on local progress and are not independently verified.</p></section>
      <section class="card control-card"><h2>🔒 Connected accounts</h2><p>GitHub and Google sign-in, passwords, and profile visibility require an account backend and are unavailable here. GitHub project links are not connected sign-in accounts.</p><a href="#settings" class="button secondary">Control Center →</a></section>
    </div>`;
}

function activityName(id) {
  if (id === 'memory') return 'Memory match';
  if (id === 'coding-challenge') return 'Coding playground challenge';
  return quizDetails(id)?.title || id;
}

function searchPage() {
  const filtered = resources.filter(item => (category === 'All' || item.category === category) && `${item.title} ${item.category} ${item.description}`.toLowerCase().includes(search.toLowerCase()));
  return `<div class="page-intro"><span class="eyebrow">Discover something new</span><h1>Explore TechVerse</h1><p>Results for “${escapeHTML(search)}”</p></div><div class="toolbar" aria-label="Filter by category">${['All', ...resources.map(item => item.category)].map(name => `<button class="chip ${category === name ? 'active' : ''}" data-action="filter:${name}" aria-pressed="${category === name}">${name}</button>`).join('')}</div>${filtered.length ? `<div class="grid three">${filtered.map(resourceCard).join('')}</div>` : '<div class="card empty"><h3>No discoveries found</h3><p>Try a different search or category.</p></div>'}`;
}

function renderView() {
  const current = route();
  document.querySelectorAll('[data-route]').forEach(link => {
    const active = !search && link.dataset.route === current;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
  });
  const view = document.querySelector('#view');
  const topic = topicById(current);
  view.innerHTML = search ? searchPage() : current === 'home' ? homePage() : current === 'academy' ? academyPage() : current === 'settings' ? controlCenterPage() : current === 'account' ? accountPage() : topic ? topicPage(topic) : current === 'coding' ? codingPage() : current === 'games' ? gamesPage() : achievementsPage();
  if (!search && current === 'coding') runPreview();
}

function runPreview() {
  const editor = document.querySelector('#editor');
  const frame = document.querySelector('.preview');
  if (editor && frame) {
    editorCode = editor.value;
    frame.srcdoc = editorCode;
  }
}

function newMemory() {
  const cards = ['⌘', '⌘', '✦', '✦', '◇', '◇', '⚡', '⚡'];
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return { cards, flipped: [], matched: [], locked: false, firstTime: false };
}

app.addEventListener('change', async event => {
  if (event.target.id === 'academy-search-difficulty') {
    academySearchDifficulty = event.target.value;
    updateAcademySearch();
    return;
  }
  if (event.target.id !== 'welcome-picture') return;
  const input = event.target;
  const file = input.files[0];
  if (!file) return;
  const profileId = profile.id;
  const status = document.querySelector('#welcome-picture-status');
  const remove = document.querySelector('[data-action="remove-welcome-picture"]');
  const avatars = document.querySelectorAll('[data-action^="choose-avatar:"]');
  input.disabled = true;
  if (remove) remove.disabled = true;
  avatars.forEach(avatar => { avatar.disabled = true; });
  status.setAttribute('role', 'status');
  status.textContent = 'Reading your picture…';
  try {
    const picture = await readProfilePicture(file);
    if (profile.id !== profileId || !input.isConnected) return;
    profile = { ...profile, picture };
    welcomeError = !saveUserState();
    welcomeMessage = welcomeError ? 'Your picture could not be saved in this browser.' : 'Profile picture saved in this browser.';
    renderView();
    document.querySelector('#welcome-picture')?.focus();
  } catch (error) {
    if (profile.id !== profileId || !input.isConnected) return;
    status.setAttribute('role', 'alert');
    status.textContent = error.message;
    input.disabled = false;
    input.value = '';
    if (remove) remove.disabled = false;
    avatars.forEach(avatar => { avatar.disabled = false; });
  }
});

app.addEventListener('input', event => {
  if (event.target.id === 'editor') editorCode = event.target.value;
  if (event.target.id === 'academy-search') {
    academySearch = event.target.value;
    updateAcademySearch();
  }
});

function appearanceFromForm(form) {
  const data = new FormData(form);
  return {
    ...profile.settings,
    appearance: data.get('appearance'),
    themeColor: data.get('themeColor'),
    fontSize: data.get('fontSize'),
    dashboardLayout: data.get('dashboardLayout'),
    animations: data.has('animations'),
    accessibility: { ...profile.settings.accessibility, reducedMotion: data.has('reducedMotion') }
  };
}

app.addEventListener('submit', async event => {
  if (event.target.id === 'time-zone-form') {
    event.preventDefault();
    const timeZone = new FormData(event.target).get('timeZone');
    if (!isValidTimeZone(timeZone)) {
      event.target.querySelector('.form-feedback').textContent = 'Choose a supported time zone.';
      return;
    }
    profile = { ...profile, settings: { ...profile.settings, timeZone } };
    controlMessage = saveUserState() ? 'Time zone saved to this browser profile.' : 'Time zone could not be saved.';
    renderView();
  }
  if (event.target.id === 'notifications-form') {
    event.preventDefault();
    const data = new FormData(event.target);
    profile = { ...profile, settings: { ...profile.settings, notifications: {
      ...profile.settings.notifications,
      dailyReminders: data.has('dailyReminders'),
      challengeReminders: data.has('challengeReminders'),
      achievements: data.has('achievements'),
      learningAlerts: data.has('learningAlerts')
    } } };
    const saved = saveUserState();
    if (saved) refreshReminders();
    controlMessage = saved && !storageWarning ? 'Notification settings saved to this browser profile.' : 'Notification settings could not be saved.';
    renderView();
  }
  if (event.target.id === 'appearance-form') {
    event.preventDefault();
    profile = { ...profile, settings: appearanceFromForm(event.target) };
    controlMessage = saveUserState() ? 'Appearance saved to this browser profile.' : 'Appearance could not be saved.';
    renderView();
  }
  if (event.target.id === 'account-profile-form') {
    event.preventDefault();
    const form = event.target;
    const feedback = form.querySelector('.form-feedback');
    const data = new FormData(form);
    const name = String(data.get('name')).trim();
    const username = String(data.get('username')).trim();
    if (!name || (username && !/^[A-Za-z0-9_]{3,32}$/.test(username))) {
      feedback.textContent = 'Enter a display name and a valid username.';
      return;
    }
    let picture = data.has('removePicture') ? '' : profile.picture;
    const file = form.querySelector('#account-picture').files[0];
    if (data.has('removePicture') && profile.picture && !file && !confirm('Remove your current profile picture?')) return;
    if (file) {
      const profileId = profile.id;
      const submit = form.querySelector('[type="submit"]');
      submit.disabled = true;
      feedback.textContent = 'Preparing your picture…';
      try {
        picture = await readProfilePicture(file);
      } catch (error) {
        feedback.textContent = error.message;
        submit.disabled = false;
        return;
      }
      if (profile.id !== profileId || !form.isConnected) return;
      submit.disabled = false;
    }
    profile = { ...profile, name, username, bio: String(data.get('bio')).trim(), avatar: String(data.get('avatar')), avatarFrame: String(data.get('frame')), picture };
    controlMessage = saveUserState() ? 'Profile saved to this browser.' : 'Profile could not be saved.';
    renderView();
  }
  if (event.target.id === 'goal-form') {
    event.preventDefault();
    const title = String(new FormData(event.target).get('title')).trim();
    if (!title) {
      event.target.querySelector('input').setCustomValidity('Enter a goal.');
      event.target.querySelector('input').reportValidity();
      event.target.querySelector('input').setCustomValidity('');
      return;
    }
    profile = { ...profile, goals: [...profile.goals, { id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, title, done: false }] };
    controlMessage = saveUserState() ? 'Goal added.' : 'Goal could not be saved.';
    renderView();
  }
  if (event.target.id === 'portfolio-form') {
    event.preventDefault();
    const form = event.target;
    const data = new FormData(form);
    const title = String(data.get('title')).trim();
    const github = String(data.get('github')).trim();
    if (!title || (github && !isGitHubUrl(github))) {
      form.querySelector('.form-feedback').textContent = 'Enter a project name and an HTTPS github.com URL, or leave the URL blank.';
      return;
    }
    const project = { id: editingProjectId || `${Date.now()}-${Math.random().toString(36).slice(2)}`, title, technologies: String(data.get('technologies')).trim(), github };
    profile = { ...profile, projects: editingProjectId ? profile.projects.map(item => item.id === editingProjectId ? project : item) : [...profile.projects, project] };
    editingProjectId = null;
    controlMessage = saveUserState() ? 'Project saved.' : 'Project could not be saved.';
    renderView();
  }
  if (event.target.id === 'academy-quiz-form') {
    event.preventDefault();
    const form = new FormData(event.target);
    if (!academyQuizState) return;
    academyQuizState.answers = academyQuizState.questions.map((question, index) => {
      const answer = form.get(`academy-q-${index}`);
      return answer === null ? null : Number(answer);
    });
    if (academyQuizState.answers.includes(null)) {
      const feedback = event.target.querySelector('[data-quiz-error]') || document.createElement('p');
      feedback.className = 'feedback';
      feedback.dataset.quizError = '';
      feedback.setAttribute('role', 'alert');
      feedback.textContent = 'Answer all five questions before submitting.';
      event.target.querySelector('[type="submit"]').before(feedback);
      return;
    }
    academyQuizState.score = academyQuizState.questions.reduce((score, question, index) =>
      score + (academyQuizState.answers[index] === question.answer ? 1 : 0), 0);
    academyQuizState.submitted = true;
    const lesson = academyLessons.find(item => item.id === academyQuizState.lessonId);
    if (lesson) academyQuizState.firstPass = saveAcademyQuiz(lesson, academyQuizState.score, academyQuizState.questions);
    renderView();
  }
  if (event.target.id === 'edit-profile-form') {
    event.preventDefault();
    const form = new FormData(event.target);
    userState = updateProfile(userState, profile.id, form.get('name'), form.get('avatar'));
    profile = activeProfile(userState);
    saveUserState();
    renderProfileDialog();
  }
  if (event.target.id === 'create-profile-form') {
    event.preventDefault();
    const form = new FormData(event.target);
    const result = createProfile(userState, form.get('name'), form.get('avatar'));
    if (!result.created) {
      event.target.querySelector('.form-feedback').textContent = 'Enter a profile name to continue.';
      return;
    }
    userState = result.state;
    profile = activeProfile(userState);
    progress = profile.progress;
    academyQuizState = null;
    lastAcademyQuestions = {};
    certificateLanguage = null;
    welcomeMessage = '';
    welcomeError = false;
    saveUserState();
    refreshReminders();
    renderProfileDialog();
    renderView();
  }
});

app.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (link && search && link.getAttribute('href') === `#${route()}`) {
    search = '';
    document.querySelector('#search').value = '';
    renderView();
  }
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const [action, value] = target.dataset.action.split(':');
  if (action === 'view-projects') focusPortfolio = true;
  if (action === 'choose-avatar' && avatarOptions.includes(value)) {
    if (profile.picture && !confirm('Use this avatar and remove your current profile picture?')) return;
    profile = { ...profile, avatar: value, picture: '' };
    welcomeError = !saveUserState();
    welcomeMessage = welcomeError ? 'Your avatar could not be saved in this browser.' : 'Avatar saved in this browser.';
    renderView();
    document.querySelector(`[data-action="choose-avatar:${value}"]`)?.focus();
  }
  if (action === 'remove-welcome-picture' && profile.picture && confirm('Remove your current profile picture?')) {
    profile = { ...profile, picture: '' };
    welcomeError = !saveUserState();
    welcomeMessage = welcomeError ? 'The picture change could not be saved in this browser.' : 'Profile picture removed.';
    renderView();
    document.querySelector('#welcome-picture')?.focus();
  }
  if (action === 'view-certificate') {
    const language = academyLanguages.find(item => item.id === value);
    const lessons = academyLessons.filter(item => item.language === value);
    if (language && lessons.length && lessons.every(item => progress.academyCompleted.includes(item.id))) {
      certificateLanguage = value;
      renderView();
      document.querySelector('#completion-certificate')?.focus();
    }
  }
  if (action === 'close-certificate') {
    const language = certificateLanguage;
    certificateLanguage = null;
    renderView();
    document.querySelector(`[data-action="view-certificate:${language}"]`)?.focus();
  }
  if (action === 'print-certificate' && document.querySelector('#completion-certificate')) window.print();
  if (action === 'clear-notices' && confirm('Clear all notifications for this profile?')) {
    profile = { ...profile, notices: [] };
    controlMessage = saveUserState() ? 'Notifications cleared.' : 'Notifications could not be saved.';
    renderView();
  }
  if (action === 'preview-appearance') {
    applyPreferences(appearanceFromForm(document.querySelector('#appearance-form')));
    controlMessage = 'Previewing appearance. Select Save appearance to keep it.';
    const notice = document.querySelector('#control-preview-status');
    if (notice) notice.textContent = controlMessage;
    else target.closest('form').insertAdjacentHTML('beforeend', `<p id="control-preview-status" role="status">${escapeHTML(controlMessage)}</p>`);
  }
  if (action === 'cancel-preview') {
    controlMessage = 'Preview cancelled.';
    applyPreferences();
    renderView();
  }
  if (action === 'export-profile') {
    const blob = new Blob([JSON.stringify(profile, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'techverse-profile.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  if (action === 'toggle-goal') {
    profile = { ...profile, goals: profile.goals.map(goal => goal.id === value ? { ...goal, done: !goal.done } : goal) };
    controlMessage = saveUserState() ? 'Goal updated.' : 'Goal could not be saved.';
    renderView();
  }
  if (action === 'delete-goal' && confirm('Delete this goal?')) {
    profile = { ...profile, goals: profile.goals.filter(goal => goal.id !== value) };
    controlMessage = saveUserState() ? 'Goal deleted.' : 'Goal could not be saved.';
    renderView();
  }
  if (action === 'edit-project') { editingProjectId = value; renderView(); }
  if (action === 'cancel-project') { editingProjectId = null; renderView(); }
  if (action === 'delete-project' && confirm('Delete this portfolio project?')) {
    profile = { ...profile, projects: profile.projects.filter(project => project.id !== value) };
    if (editingProjectId === value) editingProjectId = null;
    controlMessage = saveUserState() ? 'Project deleted.' : 'Project could not be saved.';
    renderView();
  }
  if (action === 'bookmark-lesson' && academyLessons.some(lesson => lesson.id === value)) {
    if (profile.savedLessons.includes(value) && !confirm('Remove this lesson bookmark?')) return;
    profile = { ...profile, savedLessons: profile.savedLessons.includes(value) ? profile.savedLessons.filter(id => id !== value) : [...profile.savedLessons, value] };
    controlMessage = saveUserState() ? 'Bookmark updated.' : 'Bookmark could not be saved.';
    renderView();
  }
  if (action === 'open-saved-lesson') {
    const lesson = academyLessons.find(item => item.id === value);
    if (lesson) {
      academyLanguage = lesson.language;
      academyDifficulty = lesson.difficulty;
      location.hash = 'academy';
    }
  }
  if (action === 'discover') document.querySelector('#discover')?.scrollIntoView({ behavior: 'smooth' });
  if (action === 'open-profile') renderProfileDialog();
  if (action === 'close-profile') document.querySelector('#profile-dialog-root').innerHTML = '';
  if (action === 'switch-profile') {
    userState = switchProfile(userState, value);
    profile = activeProfile(userState);
    progress = profile.progress;
    academyQuizState = null;
    lastAcademyQuestions = {};
    editingProjectId = null;
    certificateLanguage = null;
    welcomeMessage = '';
    welcomeError = false;
    controlMessage = '';
    saveUserState();
    refreshReminders();
    renderProfileDialog();
    renderView();
  }
  if (action === 'toggle-save') {
    profile = toggleSavedDiscovery(profile, value);
    saveUserState();
    renderView();
  }
  if (action === 'academy-language') {
    academyLanguage = value;
    academyDifficulty = 'Beginner';
    academyQuizState = null;
    renderView();
  }
  if (action === 'academy-difficulty') {
    academyDifficulty = value;
    academyQuizState = null;
    renderView();
  }
  if (action === 'academy-open') {
    const lesson = academyLessons.find(item => item.id === value);
    if (lesson && academyLessonUnlocked(lesson)) {
      academyLanguage = lesson.language;
      academyDifficulty = lesson.difficulty;
      academyQuizState = null;
      renderView();
      document.querySelector('#academy-lesson')?.focus();
    }
  }
  if (action === 'academy-locked') {
    const feedback = document.querySelector('#view');
    feedback?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if (action === 'academy-start') {
    const lesson = academyLessons.find(item => item.id === value);
    if (lesson && academyLessonUnlocked(lesson)) academyQuizState = prepareAcademyQuiz(lesson);
    renderView();
  }
  if (action === 'academy-practice') {
    const lesson = academyLessons.find(item => item.id === value);
    const input = document.querySelector('#academy-practice');
    const feedback = document.querySelector('#academy-practice-feedback');
    if (!lesson || !input || !feedback) return;
    const text = input.value.toLowerCase();
    const missing = lesson.keywords.filter(keyword => !text.includes(keyword.toLowerCase()));
    if (missing.length === 0 && text.trim().length > 0) {
      feedback.textContent = 'You included the suggested terms. Compare your solution with the example; this check does not run or grade code.';
    } else {
      feedback.textContent = `Consider using: ${missing.slice(0, 3).join(', ')}. These are hints, not a code evaluation.`;
    }
  }
  if (action === 'complete-course' && topicById(value) && !profile.completedCourses.includes(value)) {
    const previous = progress;
    profile = completeCourse(profile, value).profile;
    profile = notifyAchievements(profile, previous);
    profile = addNotice(profile, 'learningAlerts', `Completed ${topicById(value).title}.`);
    saveUserState();
    renderView();
  }
  if (action === 'filter') { category = value; renderView(); }
  if (action === 'start-quiz') {
    quizState = { id: value, index: 0, answers: [] };
    memory = null;
    renderView();
  }
  if (action === 'answer' && quizState) {
    quizState.answers[quizState.index] = Number(value);
    renderView();
  }
  if (action === 'next-question' && quizState) {
    const details = quizDetails(quizState.id);
    if (quizState.answers[quizState.index] === undefined || !details) return;
    quizState.index++;
    if (quizState.index === details.questions.length) quizState.firstTime = saveActivity(quizState.id, 30, scoreAnswers(details.questions, quizState.answers));
    renderView();
  }
  if (action === 'open-game') {
    quizState = null;
    memory = value === 'memory' ? newMemory() : null;
    if (value !== 'memory') quizState = { id: `quiz-${value}`, index: 0, answers: [] };
    if (['trivia', 'memory', 'coding'].includes(value)) {
      profile = recordPlayedGame(profile, value);
      saveUserState();
    }
    renderView();
    document.querySelector('#game-area')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if (action === 'flip' && memory && !memory.locked) {
    const index = Number(value);
    if (memory.flipped.includes(index) || memory.matched.includes(index)) return;
    memory.flipped.push(index);
    if (memory.flipped.length === 2) {
      const [first, second] = memory.flipped;
      if (memory.cards[first] === memory.cards[second]) {
        memory.matched.push(first, second);
        memory.flipped = [];
        if (memory.matched.length === memory.cards.length) memory.firstTime = saveActivity('memory', 30);
      } else {
        memory.locked = true;
        const game = memory;
        setTimeout(() => {
          game.flipped = [];
          game.locked = false;
          if (memory === game && route() === 'games' && !search) renderView();
        }, 800);
      }
    }
    renderView();
  }
  if (action === 'run-code') { runPreview(); document.querySelector('#code-feedback').textContent = 'Preview updated.'; }
  if (action === 'check-code') {
    runPreview();
    const documentPreview = new DOMParser().parseFromString(editorCode, 'text/html');
    const correct = [...documentPreview.querySelectorAll('h1')].some(heading => heading.textContent.trim() === 'Hello TechVerse');
    const feedback = document.querySelector('#code-feedback');
    if (correct) {
      const firstTime = saveActivity('coding-challenge', 30);
      feedback.textContent = firstTime ? 'Challenge complete! You earned 30 points.' : 'Challenge complete! You have already earned points for this activity.';
    } else feedback.textContent = 'Not quite yet. Add an h1 element with the exact text Hello TechVerse inside the body.';
  }
  if (action === 'reset-code') {
    if (confirm('Reset your code to the starter example?')) {
      editorCode = editorCodeStarter;
      renderView();
    }
  }
});

const editorCodeStarter = editorCode;
window.addEventListener('hashchange', () => {
  search = '';
  category = 'All';
  quizState = null;
  memory = null;
  academyQuizState = null;
  editingProjectId = null;
  certificateLanguage = null;
  welcomeMessage = '';
  welcomeError = false;
  controlMessage = '';
  applyPreferences();
  const input = document.querySelector('#search');
  if (input) input.value = '';
  renderView();
  if (focusPortfolio && route() === 'account') {
    document.querySelector('#portfolio-section')?.focus();
  } else {
    window.scrollTo(0, 0);
  }
  focusPortfolio = false;
});

window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  if (profile.settings.appearance === 'system') applyPreferences();
});

document.addEventListener('visibilitychange', () => { if (!document.hidden) updateClock(); });
setTimeout(() => {
  updateClock();
  setInterval(updateClock, 60000);
}, 60000 - Date.now() % 60000);

try {
  applyPreferences();
  renderShell();
  refreshReminders();
  if (route() === 'settings') renderView();
} catch (error) {
  console.error(error);
  app.innerHTML = '<div class="loading" role="alert">Something went wrong while loading TechVerse. Please refresh the page.</div>';
}
