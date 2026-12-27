import { avatarOptions, currentStreak, dateKey, timeInZone } from './profiles.js';
import { facts } from './data.js';

const discoveries = [
  { text: facts[0], route: 'coding' },
  { text: facts[2], route: 'future' },
  { text: facts[3], route: 'future' },
  { text: facts[4], route: 'robotics' },
  { text: facts[5], route: 'coding' }
];
const learningDiscoveries = {
  javascript: { text: 'JavaScript was created in 1995 and can make web pages interactive.', route: 'coding', label: 'JavaScript' },
  python: { text: 'Guido van Rossum created Python, which was first released in 1991.', route: 'academy', label: 'Python' },
  html: { text: 'HTML elements give web pages structure with headings, links, and paragraphs.', route: 'academy', label: 'HTML' },
  css: { text: 'CSS media queries can adapt a layout to different screen sizes.', route: 'academy', label: 'CSS' }
};

export function timeGreeting(date = new Date(), timeZone = 'system') {
  const { hour } = timeInZone(date, timeZone);
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
}

export function completedDailyChallenge(profile, date = new Date()) {
  const today = dateKey(date);
  const isToday = value => {
    if (typeof value !== 'string') return false;
    const recorded = new Date(value);
    return Number.isFinite(recorded.getTime()) && dateKey(recorded) === today;
  };
  return isToday(profile.lastAcademyPassAt) ||
    profile.progress.academyHistory.some(attempt => attempt.passed === true && isToday(attempt.date));
}

export function renderWelcomeCenter({ profile, date = new Date(), escapeHTML, avatarContent, message = '', error = false }) {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  const recentLanguage = profile.progress.academyHistory.find(attempt => Object.hasOwn(learningDiscoveries, attempt.language))?.language;
  const discovery = recentLanguage && day % 2 === 0
    ? learningDiscoveries[recentLanguage]
    : discoveries[((day % discoveries.length) + discoveries.length) % discoveries.length];
  const streak = currentStreak(profile, date);
  const completed = completedDailyChallenge(profile, date);
  return `<section class="welcome-center" aria-labelledby="welcome-title">
    <div class="welcome-header">
      <div><span class="welcome-eyebrow">✦ Your universe awaits</span><p class="welcome-time" data-time-greeting>${timeGreeting(date, profile.settings.timeZone)}, ${escapeHTML(profile.name)}.</p>
        <h1 id="welcome-title">Welcome back, Explorer!</h1>
        <p class="welcome-subtitle">Your universe of technology, creativity, and innovation starts here.</p>
      </div>
      <span class="welcome-orbit" aria-hidden="true">✦</span>
    </div>
    <div class="welcome-grid">
      <section class="welcome-glass welcome-profile" aria-labelledby="welcome-profile-title">
        <h2 id="welcome-profile-title">Your profile</h2>
        <div class="welcome-profile-details"><span class="avatar welcome-avatar">${avatarContent(profile)}</span><div><strong>${escapeHTML(profile.name)}</strong><p>${profile.username ? '@' + escapeHTML(profile.username) : 'No username set yet.'}</p><a href="#account">Profile settings →</a></div></div>
        <label for="welcome-picture">${profile.picture ? 'Change profile picture' : 'Upload profile picture'}</label>
        <input id="welcome-picture" type="file" accept="image/*" aria-describedby="welcome-picture-help welcome-picture-status">
        <p id="welcome-picture-help">Choose from your gallery or files, up to 25 MB. Large photos are resized and saved only in this browser. Some formats depend on your browser.</p>
        ${profile.picture ? '<button type="button" class="welcome-remove" data-action="remove-welcome-picture">Remove picture</button>' : '<p>No picture yet. Your avatar is shown instead.</p>'}
        <fieldset class="welcome-avatar-picker"><legend>Or choose an avatar</legend><div class="welcome-avatar-options">${avatarOptions.map((avatar, index) => `<button type="button" data-action="choose-avatar:${escapeHTML(avatar)}" aria-label="Choose avatar ${index + 1}: ${escapeHTML(avatar)}" aria-pressed="${!profile.picture && profile.avatar === avatar}">${escapeHTML(avatar)}</button>`).join('')}</div>${profile.picture ? '<p>Choosing an avatar replaces your current picture.</p>' : ''}</fieldset>
        <p id="welcome-picture-status" class="welcome-status" role="${error ? 'alert' : 'status'}">${escapeHTML(message)}</p>
      </section>
      <section class="welcome-glass welcome-discovery" aria-labelledby="welcome-discovery-title">
        <span class="welcome-icon" aria-hidden="true">✧</span><span class="welcome-eyebrow">${discovery.label ? `Inspired by your ${discovery.label} learning` : 'A little inspiration'}</span>
        <h2 id="welcome-discovery-title">Daily Discovery</h2><p>${escapeHTML(discovery.text)}</p>
        <a class="welcome-link" href="#${discovery.route}">Discover More →</a>
      </section>
      <section class="welcome-glass welcome-activity" aria-labelledby="welcome-activity-title">
        <span class="welcome-eyebrow">Keep your momentum</span><h2 id="welcome-activity-title">Daily Activity</h2>
        <div class="welcome-streak"><span aria-hidden="true">🔥</span><div><strong>${streak} ${streak === 1 ? 'day' : 'days'}</strong><p>Learning streak</p></div></div>
        <div class="welcome-challenge"><div><strong>Daily challenge</strong><span>${completed ? '1 / 1' : '0 / 1'}</span></div>
          <p>Pass one Coding Academy quiz today.</p>
          <div class="welcome-progress" role="progressbar" aria-label="Daily challenge progress" aria-valuemin="0" aria-valuemax="1" aria-valuenow="${completed ? 1 : 0}"><span style="width:${completed ? 100 : 0}%"></span></div>
          <small>${completed ? 'Challenge complete!' : 'No quiz passed today yet.'}</small>
        </div>
      </section>
      <section class="welcome-glass welcome-quick" aria-labelledby="welcome-quick-title">
        <span class="welcome-eyebrow">Ready when you are</span><h2 id="welcome-quick-title">Quick Actions</h2>
        <div class="welcome-action-grid">
          <a href="#ai"><span aria-hidden="true">✳</span><strong>Explore AI Lab</strong><small>Discover intelligent ideas</small><b aria-hidden="true">→</b></a>
          <a href="#coding"><span aria-hidden="true">⌨</span><strong>Open Code Studio</strong><small>Build something new</small><b aria-hidden="true">→</b></a>
          <a href="#academy"><span aria-hidden="true">◈</span><strong>Continue Learning</strong><small>Visit Coding Academy</small><b aria-hidden="true">→</b></a>
          <a href="#account" data-action="view-projects"><span aria-hidden="true">▣</span><strong>View My Projects</strong><small>Open your portfolio</small><b aria-hidden="true">→</b></a>
        </div>
      </section>
    </div>
  </section>`;
}
