import { topics, trivia, codingQuiz, facts, badges } from './data.js';
import { emptyProgress, normalizeProgress, completeActivity, scoreAnswers } from './progress.js';

const app = document.querySelector('#app');
const storageKey = 'techverse-progress-v1';
const navigation = [
  ['home', '⌂', 'Dashboard'], ['ai', '✳', 'AI Discovery'], ['coding', '⌨', 'Coding Playground'],
  ['robotics', '⌘', 'Robotics Lab'], ['cyber', '◇', 'Cybersecurity'], ['future', '✦', 'Future Tech'],
  ['games', '♧', 'Tech Games'], ['achievements', '★', 'Achievements']
];
const resources = [
  ...topics.map(t => ({ id: t.id, title: t.short, category: t.category, icon: t.icon, color: t.color, description: t.description })),
  { id: 'coding', title: 'Coding Playground', category: 'Coding', icon: '⌨', color: 'blue', description: 'Write real HTML, CSS, and JavaScript and see what you create.' },
  { id: 'games', title: 'Tech Games', category: 'Games', icon: '♧', color: 'gold', description: 'Play trivia, solve coding puzzles, and put your memory to the test.' }
];
let progress = emptyProgress();
let storageWarning = '';
try {
  const saved = localStorage.getItem(storageKey);
  if (saved) progress = normalizeProgress(JSON.parse(saved));
} catch {
  storageWarning = 'Progress could not be loaded or saved in this browser. You can still explore and play.';
}
let search = '';
let category = 'All';
let quizState = null;
let memory = null;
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
  try {
    localStorage.setItem(storageKey, JSON.stringify(progress));
  } catch {
    storageWarning = 'Progress could not be saved in this browser. You can still explore and play.';
  }
  updateChrome();
  return result.firstTime;
}

function updateChrome() {
  document.querySelectorAll('[data-points]').forEach(node => { node.textContent = progress.points; });
  const notice = document.querySelector('#storage-notice');
  if (notice) {
    notice.textContent = storageWarning;
    notice.hidden = !storageWarning;
  }
}

function renderShell() {
  app.innerHTML = `<div class="shell">
    <aside class="sidebar">
      <a href="#home" class="brand" aria-label="TechVerse home"><span class="brand-mark">✦</span><span>Tech<span>Verse</span></span></a>
      <div class="nav-label">Explore</div>
      <nav class="nav" aria-label="Main navigation">${navigation.map(([id, icon, label]) => `<a href="#${id}" data-route="${id}"><span class="nav-icon" aria-hidden="true">${icon}</span>${label}</a>`).join('')}</nav>
      <div class="sidebar-bottom"><div class="avatar">T</div><strong>Tech Explorer</strong>Ready to discover?</div>
    </aside>
    <main class="main">
      <header class="topbar"><div class="top-welcome"><strong>Your universe awaits.</strong>Keep exploring, keep growing.</div>
        <div class="top-actions"><label class="search"><span aria-hidden="true">⌕</span><input id="search" type="search" placeholder="Search anything..." aria-label="Search TechVerse"></label><div class="points"><b>✦</b><span data-points>${progress.points}</span> pts</div><div class="avatar" aria-hidden="true">T</div></div>
      </header>
      <div class="content"><div id="storage-notice" class="notice" role="status" hidden></div><div id="view"></div>
        <footer class="footer"><span>© ${new Date().getFullYear()} TechVerse. Made for curious minds.</span><span>Explore technology. Discover tomorrow. ✦</span></footer>
      </div>
    </main>
  </div>`;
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
  return `<div class="page-heading"><div><h2>Welcome to TechVerse <span aria-hidden="true">✦</span></h2><p>Your journey into the world of technology starts here.</p></div><span class="date">◷ &nbsp; ${escapeHTML(day)}</span></div>
    <section class="hero"><div class="hero-copy"><div class="eyebrow"><span class="dot"></span> Your gateway to tomorrow</div><h1>Explore Technology.<br><span>Discover Tomorrow.</span></h1><p>Big ideas start with curiosity. Dive into the technologies shaping our world, one discovery at a time.</p><button class="button primary" data-action="discover">Start exploring <span>→</span></button></div><div class="hero-art" aria-hidden="true"></div></section>
    <section class="section" id="discover">${sectionHeading('Explore the universe', 'Pick a topic and let your curiosity lead the way.')}<div class="grid four">${[resources[0], resources[4], resources[1], resources[2]].map(resourceCard).join('')}</div></section>
    <section class="section">${sectionHeading('Featured discoveries', 'A little inspiration for your next big idea.', 'Explore future tech', 'future')}<div class="grid three">
      ${[['ai','✳','Artificial intelligence','How machines learn','Discover the ideas behind intelligent machines.'],['future','◉','Future technology','Beyond our world','See how space technology expands our horizons.'],['robotics','⌘','Robotics','Meet the machines','Explore how robots sense, think, and move.']].map(([id, icon, tag, title, desc]) => `<a href="#${id}" class="card discovery"><div class="discovery-art" data-symbol="${icon}" aria-hidden="true"></div><div class="discovery-body"><span class="tag">${tag}</span><h3>${title}</h3><p>${desc}</p><span class="card-link">Discover more →</span></div></a>`).join('')}
    </div></section>
    <section class="section bottom-grid"><div class="card fact-card">${cardIcon('✧', 'gold')}<div><span class="tag">Did you know?</span><h3>Today’s tech fact</h3><p>${fact}</p></div></div><div class="card challenge-card">${cardIcon('⚡', 'purple')}<div><span class="tag">Ready to play?</span><h3>Put your knowledge to the test</h3><p>Play games, earn points, and unlock badges.</p></div><a class="button secondary" href="#games">Play games →</a></div></section>`;
}

function topicPage(topic) {
  return `<div class="page-intro"><span class="eyebrow">Explore / ${topic.category}</span><h1>${topic.title}</h1><p>${topic.description}</p></div>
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
  return `<div class="page-intro"><span class="eyebrow">Your journey</span><h1>Achievements</h1><p>Every discovery counts. Your progress is saved on this device.</p></div>
    <div class="grid three"><div class="card"><span class="tag">Total points</span><h2>${progress.points} <span aria-hidden="true">✦</span></h2><p>Earn points by completing activities.</p></div><div class="card"><span class="tag">Activities completed</span><h2>${progress.completed.length}</h2><p>Keep exploring to grow your skills.</p></div><div class="card"><span class="tag">Badges unlocked</span><h2>${earned} / ${badges.length}</h2><p>Celebrate every milestone.</p></div></div>
    <section class="section">${sectionHeading('Your badges', 'Unlock these by learning and playing.')}<div class="grid three">${badges.map(badge => `<div class="card badge ${badge.earned(progress) ? '' : 'locked'}">${cardIcon(badge.icon, badge.earned(progress) ? 'gold' : '')}<div><h3>${badge.title} ${badge.earned(progress) ? '✓' : ''}</h3><p>${badge.description}</p></div></div>`).join('')}</div></section>
    <section class="section">${sectionHeading('Completed activities', 'Your discoveries, all in one place.')}<div class="card">${progress.completed.length ? progress.completed.map(id => `<p>✓ &nbsp; ${escapeHTML(activityName(id))}${Number.isFinite(progress.bestScores[id]) ? ` · Best score: ${progress.bestScores[id]}` : ''}</p>`).join('') : '<div class="empty"><h3>Your journey starts here</h3><p>Complete a quiz, game, or coding challenge to see it here.</p><a class="button primary" href="#games">Find a challenge →</a></div>'}</div></section>`;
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
  view.innerHTML = search ? searchPage() : current === 'home' ? homePage() : topic ? topicPage(topic) : current === 'coding' ? codingPage() : current === 'games' ? gamesPage() : achievementsPage();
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
