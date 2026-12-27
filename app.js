import { topics, trivia, codingQuiz, facts, badges } from './data.js';
import { normalizeProgress, completeActivity, scoreAnswers } from './progress.js';
import { academyLanguages, academyDifficulties, academyLessons } from './academy.js';
import {
  activeProfile, avatarOptions, completeCourse, createProfile, currentStreak, normalizeUserState,
  recordLearningDay, recordPlayedGame, switchProfile, toggleSavedDiscovery, updateProfile, xpLevel
} from './profiles.js';

const app = document.querySelector('#app');
const storageKey = 'techverse-users-v1';
const legacyStorageKey = 'techverse-progress-v1';
const navigation = [
  ['home', '⌂', 'Dashboard'], ['academy', '⌨', 'Coding Academy'], ['ai', '✳', 'AI Discovery'], ['coding', '⌨', 'Coding Playground'],
  ['robotics', '⌘', 'Robotics Lab'], ['cyber', '◇', 'Cybersecurity'], ['future', '✦', 'Future Tech'],
  ['games', '♧', 'Tech Games'], ['achievements', '★', 'Achievements']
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
let academyQuizState = null;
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
const route = () => {
  const id = location.hash.slice(1) || 'home';
  return navigation.some(item => item[0] === id) ? id : 'home';
};
const topicById = id => topics.find(topic => topic.id === id);
const cardIcon = (icon, color = '') => `<div class="card-icon ${color}" aria-hidden="true">${icon}</div>`;
const button = (label, action, style = 'primary') => `<button class="button ${style}" data-action="${action}">${label}</button>`;

function saveActivity(id, points, score) {
  const result = completeActivity(progress, id, points, score);
  progress = result.progress;
  profile = recordLearningDay({ ...profile, progress });
  saveUserState();
  return result.firstTime;
}

function academyLessonUnlocked(lesson) {
  const languageLessons = academyLessons.filter(item => item.language === lesson.language);
  const index = languageLessons.findIndex(item => item.id === lesson.id);
  if (index <= 0) return true;
  return progress.academyCompleted.includes(languageLessons[index - 1].id);
}

function shuffled(values, seed = Date.now()) {
  const copy = [...values];
  let state = seed >>> 0;
  for (let index = copy.length - 1; index > 0; index--) {
    state = (state * 1664525 + 1013904223) >>> 0;
    const swap = state % (index + 1);
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

function prepareAcademyQuiz(lesson) {
  const questions = shuffled(lesson.questions, Date.now()).slice(0, 5).map(question => {
    const choices = shuffled(question.options, Date.now() + question.q.length);
    return { ...question, choices, answer: choices.indexOf(question.options[question.answer]) };
  });
  return { lessonId: lesson.id, questions, answers: Array(5).fill(null), submitted: false, score: 0 };
}

function saveAcademyQuiz(lesson, score) {
  const next = normalizeProgress(progress);
  const passed = score >= 4;
  const previous = Number.isFinite(next.academyScores[lesson.id]) ? next.academyScores[lesson.id] : 0;
  next.academyScores[lesson.id] = Math.max(previous, score);
  next.academyHistory = [{
    lessonId: lesson.id,
    title: lesson.title,
    language: lesson.language,
    difficulty: lesson.difficulty,
    score,
    passed,
    date: new Date().toISOString()
  }, ...next.academyHistory].slice(0, 100);
  if (passed && !next.academyCompleted.includes(lesson.id)) {
    next.academyCompleted.push(lesson.id);
    next.points += 50;
  }
  progress = next;
  profile = recordLearningDay({ ...profile, progress });
  saveUserState();
}

function completeAcademyPractice(lesson) {
  const next = normalizeProgress(progress);
  if (!next.academyPractices.includes(lesson.id)) next.academyPractices.push(lesson.id);
  progress = next;
  profile = recordLearningDay({ ...profile, progress });
  saveUserState();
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
  } catch {
    storageWarning = 'Profiles could not be saved in this browser. You can still explore and play.';
  }
  updateChrome();
}

function updateChrome() {
  document.querySelectorAll('[data-points]').forEach(node => { node.textContent = progress.points; });
  document.querySelectorAll('[data-profile-name]').forEach(node => { node.textContent = profile.name; });
  document.querySelectorAll('[data-profile-avatar]').forEach(node => { node.textContent = profile.avatar; });
  document.querySelectorAll('[data-profile-level]').forEach(node => { node.textContent = xpLevel(progress.points).level; });
  const notice = document.querySelector('#storage-notice');
  if (notice) {
    notice.textContent = storageWarning;
    notice.hidden = !storageWarning;
  }
}

function renderProfileDialog() {
  const root = document.querySelector('#profile-dialog-root');
  if (!root) return;
  root.innerHTML = `<div class="dialog-backdrop"><section class="profile-dialog" role="dialog" aria-modal="true" aria-labelledby="profile-title">
    <div class="dialog-heading"><div><span class="eyebrow">Your account on this device</span><h2 id="profile-title">Profiles</h2></div><button class="icon-button" data-action="close-profile" aria-label="Close profiles">×</button></div>
    <p class="dialog-note">Each profile keeps its own XP, streak, courses, and saved discoveries in this browser.</p>
    <div class="profile-list">${userState.profiles.map(item => `<div class="profile-row"><span class="avatar">${escapeHTML(item.avatar)}</span><span class="profile-row-name"><strong>${escapeHTML(item.name)}</strong><small>Level ${xpLevel(item.progress.points).level} · ${item.progress.points} XP</small></span>${item.id === profile.id ? '<span class="current-profile">Current</span>' : `<button class="button secondary compact-button" data-action="switch-profile:${escapeHTML(item.id)}">Switch</button>`}</div>`).join('')}</div>
    <form id="edit-profile-form" class="profile-form"><h3>Edit current profile</h3><label for="profile-name">Display name</label><input id="profile-name" name="name" maxlength="32" required value="${escapeHTML(profile.name)}"><label for="profile-avatar">Avatar</label><select id="profile-avatar" name="avatar">${avatarOptions.map(avatar => `<option value="${escapeHTML(avatar)}" ${profile.avatar === avatar ? 'selected' : ''}>${escapeHTML(avatar)}</option>`).join('')}</select><button class="button primary" type="submit">Save profile</button></form>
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
        <div class="top-actions"><label class="search"><span aria-hidden="true">⌕</span><input id="search" type="search" placeholder="Search anything..." aria-label="Search TechVerse"></label><div class="points"><b>✦</b><span data-points>${progress.points}</span> XP · Lv <span data-profile-level>${xpLevel(progress.points).level}</span></div><button class="avatar profile-trigger" data-action="open-profile" aria-label="Manage profiles"><span data-profile-avatar>${escapeHTML(profile.avatar)}</span></button></div>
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
  return `<div class="page-heading"><div><h2>Welcome back, ${escapeHTML(profile.name)} <span aria-hidden="true">✦</span></h2><p>Your learning journey, all in one place.</p></div><span class="date">◷ &nbsp; ${escapeHTML(day)}</span></div>
    <section class="personal-dashboard">
      <div class="card xp-card"><div class="dashboard-profile"><span class="avatar large">${escapeHTML(profile.avatar)}</span><div><span class="tag">Your level</span><h2>Level ${level.level} Explorer</h2><p>${progress.points} total XP · ${level.current} / ${level.next} XP to level ${level.level + 1}</p></div></div><div class="progress-track" role="progressbar" aria-label="Progress to next level" aria-valuenow="${level.current}" aria-valuemin="0" aria-valuemax="${level.next}"><span style="width:${level.percent}%"></span></div><div class="xp-meta"><span>Level ${level.level}</span><span>${level.current}%</span><span>Level ${level.level + 1}</span></div></div>
      <div class="card stat-card"><span class="stat-symbol">🔥</span><span class="tag">Learning streak</span><strong>${currentStreak(profile)} ${currentStreak(profile) === 1 ? 'day' : 'days'}</strong><p>Keep learning each day to grow your streak.</p></div>
      <div class="card stat-card"><span class="stat-symbol">◈</span><span class="tag">Completed courses</span><strong>${profile.completedCourses.length} / ${courseCount}</strong><p>Finish a topic course to earn 50 XP.</p><a class="card-link" href="#discover">Explore courses →</a></div>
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

function highlightCode(code) {
  return escapeHTML(code)
    .replace(/\b(function|const|let|var|return|async|await|try|catch|for|in|def|class|True|False|None)\b/g, '<span class="code-keyword">$1</span>')
    .replace(/(&quot;[^&]*?&quot;|&#39;[^&]*?&#39;)/g, '<span class="code-string">$1</span>')
    .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="code-number">$1</span>');
}

function academyPage() {
  const language = academyLanguages.find(item => item.id === academyLanguage) || academyLanguages[0];
  const languageLessons = academyLessons.filter(item => item.language === language.id);
  const completedCount = languageLessons.filter(item => progress.academyCompleted.includes(item.id)).length;
  const languagePercent = Math.round(completedCount / languageLessons.length * 100);
  const lesson = languageLessons.find(item => item.difficulty === academyDifficulty) || languageLessons[0];
  const unlocked = academyLessonUnlocked(lesson);
  const lessonIndex = languageLessons.findIndex(item => item.id === lesson.id);

  return `<div class="academy-hero"><div><span class="eyebrow">TechVerse Coding Academy</span><h1>Learn by building.</h1><p>Master ${academyLanguages.map(item => item.name).join(', ')} through clear lessons, guided practice, and real quizzes.</p></div><div class="academy-xp"><span>Academy XP</span><strong>${progress.points} ✦</strong></div></div>
    <section class="language-grid" aria-label="Programming languages">${academyLanguages.map(item => {
      const lessons = academyLessons.filter(candidate => candidate.language === item.id);
      const count = lessons.filter(candidate => progress.academyCompleted.includes(candidate.id)).length;
      return `<button class="language-card ${item.id === language.id ? 'active' : ''}" data-action="academy-language:${item.id}" aria-pressed="${item.id === language.id}">
        <span class="language-logo ${item.color}">${item.icon}</span><span><strong>${item.name}</strong><small>${count} / ${lessons.length} lessons</small></span><span class="language-progress" role="progressbar" aria-label="${item.name} progress" aria-valuenow="${count}" aria-valuemin="0" aria-valuemax="${lessons.length}"><span style="width:${Math.round(count / lessons.length * 100)}%"></span></span>
      </button>`;
    }).join('')}</section>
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
      <div class="academy-lesson">
        ${!unlocked ? `<div class="card academy-locked"><span class="stat-symbol">🔒</span><h2>Finish the previous lesson to unlock this track</h2><p>Pass the quiz with at least 4 out of 5 correct.</p></div>` : `
          <article class="card lesson-content">
            <div class="lesson-meta"><span class="tag">${language.name}</span><span class="tag">${lesson.difficulty}</span><span>Lesson ${lessonIndex + 1} of ${languageLessons.length}</span></div>
            <h2>${lesson.title}</h2>
            <h3>Learning objectives</h3>
            <ul class="objectives">${lesson.objectives.map(objective => `<li>${escapeHTML(objective)}</li>`).join('')}</ul>
            <h3>Explanation</h3><p>${lesson.explanation}</p>
            <h3>Code example</h3><pre class="code-example"><code>${highlightCode(lesson.example)}</code></pre>
          </article>
          <article class="card guided-practice">
            <span class="tag">Guided practice</span><h3>Try it yourself</h3><p>${lesson.practice}</p>
            <label for="academy-practice">Write your code or a short code description</label>
            <textarea id="academy-practice" spellcheck="false" placeholder="Type your solution here..."></textarea>
            <button class="button secondary" data-action="academy-practice:${lesson.id}">Check practice</button>
            <p class="feedback" id="academy-practice-feedback" role="status">${progress.academyPractices.includes(lesson.id) ? 'Practice complete.' : 'Complete the activity to mark this practice done.'}</p>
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
  return `<article class="card academy-quiz-results"><span class="tag">${passed ? 'Lesson passed' : 'Keep practicing'}</span><h2>Score: ${state.score}/5</h2><p>${passed ? 'Excellent work. You passed and earned 50 XP.' : 'You need 4/5 to pass. Review the answers below, then retry.'}</p><div class="review-list">${state.questions.map((question, index) => {
    const correct = state.answers[index] === question.answer;
    return `<div class="review-item ${correct ? 'correct' : 'incorrect'}"><strong>${index + 1}. ${escapeHTML(question.q)}</strong><p><b>${correct ? 'Correct' : 'Incorrect'}:</b> ${escapeHTML(question.explanation)}</p></div>`;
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
  view.innerHTML = search ? searchPage() : current === 'home' ? homePage() : current === 'academy' ? academyPage() : topic ? topicPage(topic) : current === 'coding' ? codingPage() : current === 'games' ? gamesPage() : achievementsPage();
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

app.addEventListener('input', event => {
  if (event.target.id === 'editor') editorCode = event.target.value;
});

app.addEventListener('submit', event => {
  if (event.target.id === 'academy-quiz-form') {
    event.preventDefault();
    const form = new FormData(event.target);
    if (!academyQuizState) return;
    academyQuizState.answers = academyQuizState.questions.map((question, index) => {
      const answer = form.get(`academy-q-${index}`);
      return answer === null ? null : Number(answer);
    });
    if (academyQuizState.answers.includes(null)) {
      const feedback = document.createElement('p');
      feedback.className = 'feedback';
      feedback.setAttribute('role', 'alert');
      feedback.textContent = 'Answer all five questions before submitting.';
      event.target.querySelector('[type="submit"]').before(feedback);
      return;
    }
    academyQuizState.score = academyQuizState.questions.reduce((score, question, index) =>
      score + (academyQuizState.answers[index] === question.answer ? 1 : 0), 0);
    academyQuizState.submitted = true;
    const lesson = academyLessons.find(item => item.id === academyQuizState.lessonId);
    if (lesson) saveAcademyQuiz(lesson, academyQuizState.score);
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
    saveUserState();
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
  if (action === 'discover') document.querySelector('#discover')?.scrollIntoView({ behavior: 'smooth' });
  if (action === 'open-profile') renderProfileDialog();
  if (action === 'close-profile') document.querySelector('#profile-dialog-root').innerHTML = '';
  if (action === 'switch-profile') {
    userState = switchProfile(userState, value);
    profile = activeProfile(userState);
    progress = profile.progress;
    saveUserState();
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
    if (lesson) {
      academyLanguage = lesson.language;
      academyDifficulty = lesson.difficulty;
      academyQuizState = null;
      renderView();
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
      completeAcademyPractice(lesson);
      feedback.textContent = 'Practice complete. Great work!';
    } else {
      feedback.textContent = `Try again. Include: ${missing.slice(0, 3).join(', ')}.`;
    }
  }
  if (action === 'complete-course' && topicById(value) && !profile.completedCourses.includes(value)) {
    profile = completeCourse(profile, value).profile;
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
  const input = document.querySelector('#search');
  if (input) input.value = '';
  renderView();
  window.scrollTo(0, 0);
});

try {
  renderShell();
} catch (error) {
  console.error(error);
  app.innerHTML = '<div class="loading" role="alert">Something went wrong while loading TechVerse. Please refresh the page.</div>';
}
