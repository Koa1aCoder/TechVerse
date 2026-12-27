export const academyLanguages = [
  { id: 'javascript', name: 'JavaScript', icon: 'JS', color: 'yellow', description: 'Build logic and interactive experiences.' },
  { id: 'python', name: 'Python', icon: 'PY', color: 'blue', description: 'Learn clear, powerful programming.' },
  { id: 'html', name: 'HTML', icon: '<>', color: 'orange', description: 'Structure meaningful web content.' },
  { id: 'css', name: 'CSS', icon: '#', color: 'purple', description: 'Create polished, responsive designs.' }
];

export const academyDifficulties = ['Beginner', 'Intermediate', 'Medium', 'Hard'];

export function searchAcademyLessons(query = '', difficulty = 'All') {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return academyLessons.filter(item => {
    const language = academyLanguages.find(candidate => candidate.id === item.language);
    const text = [item.title, item.difficulty, language?.name, item.explanation, ...item.objectives, ...item.keywords].join(' ').toLowerCase();
    return (difficulty === 'All' || item.difficulty === difficulty) && terms.every(term => text.includes(term));
  });
}

function shuffle(items, random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function createAcademyQuiz(lesson, previousQuestions = [], random = Math.random) {
  if (lesson.questions.length < 6) throw new Error('Academy quizzes require at least six questions.');
  const pool = shuffle(lesson.questions, random);
  const selected = pool.slice(0, 5);
  if (selected.every(question => previousQuestions.includes(question.q))) {
    selected[4] = pool.find(question => !previousQuestions.includes(question.q));
  }
  return selected.map(question => {
    const choices = shuffle(question.options, random);
    return { ...question, choices, answer: choices.indexOf(question.options[question.answer]) };
  });
}

export function highlightAcademyCode(code, language) {
  const escape = text => text.replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const tokens = language === 'html'
    ? /<!--[\s\S]*?-->|<\/?[a-zA-Z][^>]*>|<!doctype[^>]*>/gi
    : language === 'css'
      ? /\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#[0-9a-fA-F]+\b|\b\d+(?:\.\d+)?\b|[a-z-]+(?=\s*:)/g
      : /\/\*[\s\S]*?\*\/|\/\/[^\n]*|#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b(?:function|const|let|var|return|async|await|try|catch|for|in|def|class|if|except|True|False|None)\b|\b\d+(?:\.\d+)?\b/g;
  let output = '';
  let end = 0;
  for (const match of code.matchAll(tokens)) {
    output += escape(code.slice(end, match.index));
    const token = match[0];
    const kind = language === 'html' ? 'keyword'
      : /^["'`]/.test(token) ? 'string'
        : /^\d/.test(token) ? 'number' : 'keyword';
    output += `<span class="code-${kind}">${escape(token)}</span>`;
    end = match.index + token.length;
  }
  return output + escape(code.slice(end));
}

const lesson = (id, language, difficulty, title, objectives, explanation, example, practice, keywords, questions) => ({
  id, language, difficulty, title, objectives, explanation, example, practice, keywords, questions
});

export const academyLessons = [
  lesson('js-beginner', 'javascript', 'Beginner', 'JavaScript Values and Variables',
    ['Recognize JavaScript values', 'Declare variables with const and let', 'Use console.log for output'],
    'JavaScript stores information in variables. Use const for values that should not be reassigned and let for values that may change.',
    'const language = "JavaScript";\nlet score = 0;\nconsole.log(language);\nscore = 10;',
    'Create a constant named learner, set it to your name, and print it.',
    ['const', 'learner', 'console.log'],
    [
      { q: 'Which keyword declares a variable that can be reassigned?', options: ['let', 'const only', 'class', 'static'], answer: 0, explanation: 'let declares a block-scoped variable whose value can be reassigned.' },
      { q: 'Which keyword should hold a fixed language name?', options: ['var', 'const', 'change', 'loop'], answer: 1, explanation: 'const is appropriate for bindings that will not be reassigned.' },
      { q: 'What does console.log("Hi") do?', options: ['Deletes Hi', 'Prints Hi to the console', 'Creates a file', 'Reloads the browser'], answer: 1, explanation: 'console.log sends a message to the developer console.' },
      { q: 'What is a JavaScript string?', options: ['A sequence of text', 'A button only', 'A CSS rule', 'A network cable'], answer: 0, explanation: 'A string is text enclosed in quotes.' },
      { q: 'Which line stores the number 5?', options: ['let score = 5;', 'print 5', 'const <score>', 'score: 5'], answer: 0, explanation: 'let score = 5; declares a variable and assigns the number 5.' },
      { q: 'Where can JavaScript run in this app?', options: ['Only in CSS', 'In the browser and elsewhere', 'Only on paper', 'Only in HTML tags'], answer: 1, explanation: 'JavaScript commonly runs in browsers and server environments.' }
    ]),
  lesson('js-intermediate', 'javascript', 'Intermediate', 'Functions and Parameters',
    ['Declare functions', 'Pass arguments', 'Return calculated values'],
    'A function packages reusable instructions. Parameters receive input, and return sends an output back to the caller.',
    'function add(a, b) {\n  return a + b;\n}\nconst total = add(4, 3);',
    'Write a function called greet that returns "Hello, " plus a name.',
    ['function', 'greet', 'return'],
    [
      { q: 'What is a parameter?', options: ['A function input', 'A CSS color', 'An HTML tag', 'A JavaScript file'], answer: 0, explanation: 'Parameters are named inputs for a function.' },
      { q: 'What does return do?', options: ['Displays a comment', 'Sends a value back', 'Deletes the function', 'Starts a loop'], answer: 1, explanation: 'return provides a result to the function caller.' },
      { q: 'What is add(2, 3) using the example function?', options: ['23', '5', 'true', 'undefined'], answer: 1, explanation: 'The add function returns the sum of its parameters.' },
      { q: 'Which is a function declaration?', options: ['function hello() {}', '<function>', 'const: hello', 'hello: function'], answer: 0, explanation: 'A function declaration begins with the function keyword.' },
      { q: 'What can call a function?', options: ['A function name with parentheses', 'A semicolon only', 'A closing tag', 'An image'], answer: 0, explanation: 'Calling add() uses the function name and parentheses.' },
      { q: 'Which return is most reusable?', options: ['return a + b;', 'alert("done") only', 'console.log()', 'No output'], answer: 0, explanation: 'Returning a calculated value lets the caller decide what to do with it.' }
    ]),
  lesson('js-medium', 'javascript', 'Medium', 'Arrays and Array Methods',
    ['Create arrays', 'Transform arrays', 'Filter and find items'],
    'Arrays hold ordered collections. Methods such as map, filter, and find process items without manually rewriting a loop.',
    'const scores = [80, 92, 70];\nconst high = scores.filter(score => score >= 80);\nconst labels = scores.map(score => `${score}%`);',
    'Create an array of three temperatures and filter the values above 20.',
    ['const', '[', 'filter'],
    [
      { q: 'What does filter return?', options: ['A new array', 'Always one number', 'A CSS string', 'A promise'], answer: 0, explanation: 'filter returns a new array containing items that pass the test.' },
      { q: 'What does map transform?', options: ['Each array item', 'Only the first item', 'A browser tab', 'A number into HTML'], answer: 0, explanation: 'map creates a new array by applying a function to every item.' },
      { q: 'Which method finds one matching item?', options: ['find', 'text', 'joinTags', 'background'], answer: 0, explanation: 'find returns the first item that satisfies a test.' },
      { q: 'What is [3, 4].length?', options: ['2', '3', '4', 'undefined'], answer: 0, explanation: 'length reports the number of items in an array.' },
      { q: 'Which is an arrow function?', options: ['score => score >= 80', 'function <score>', 'score = 80', 'if score'], answer: 0, explanation: 'score => score >= 80 is an arrow function.' },
      { q: 'Where is the callback used?', options: ['As an argument to map or filter', 'Inside CSS only', 'In an HTML comment', 'As a file name'], answer: 0, explanation: 'Array methods accept callback functions that process items.' }
    ]),
  lesson('js-hard', 'javascript', 'Hard', 'Promises and Async JavaScript',
    ['Explain promises', 'Use async and await', 'Handle asynchronous errors'],
    'A Promise represents a value that may arrive later. async functions return promises, and await pauses until a promise settles.',
    'async function loadData() {\n  try {\n    const response = await fetch("/data.json");\n    return await response.json();\n  } catch (error) {\n    console.error(error);\n  }\n}',
    'Write an async function that awaits a fetch call and uses try/catch.',
    ['async', 'await', 'try', 'catch'],
    [
      { q: 'What does await do?', options: ['Pauses for a Promise', 'Creates CSS', 'Stops JavaScript forever', 'Defines an array'], answer: 0, explanation: 'await waits for a Promise to settle inside an async context.' },
      { q: 'What does async declare?', options: ['A function that returns a Promise', 'A loop', 'A CSS block', 'A synchronous variable'], answer: 0, explanation: 'An async function wraps its return value in a Promise.' },
      { q: 'What handles a rejected Promise in async code?', options: ['try/catch', 'HTML', 'color', 'margin'], answer: 0, explanation: 'try/catch can handle errors from awaited operations.' },
      { q: 'What does fetch commonly return?', options: ['A Promise', 'A stylesheet', 'A string immediately', 'An image object only'], answer: 0, explanation: 'fetch starts a network request and returns a Promise.' },
      { q: 'What does await response.json() evaluate to after parsing?', options: ['The parsed data', 'A CSS rule', 'A file path', 'An HTTP status only'], answer: 0, explanation: 'response.json() returns a Promise; await gives its resolved parsed value.' },
      { q: 'Why should network errors be handled?', options: ['Requests can fail', 'Promises never fail', 'JavaScript disables errors', 'CSS requires it'], answer: 0, explanation: 'Network requests may fail because of connectivity or server errors.' }
    ]),

  lesson('py-beginner', 'python', 'Beginner', 'Python Variables and Print',
    ['Create variables', 'Use print', 'Distinguish numbers and strings'],
    'Python uses readable assignments. Variables name values, and print sends text or values to the output area.',
    'name = "Ada"\nlevel = 1\nprint(name)\nprint(level)',
    'Create two variables named city and visits, then print both.',
    ['city', 'visits', 'print'],
    [
      { q: 'How do you store Ada in a variable?', options: ['name = "Ada"', 'let name Ada', 'name: Ada;', 'set name'], answer: 0, explanation: 'Python assigns values with the = operator.' },
      { q: 'What does print("Hello") do?', options: ['Writes Hello to output', 'Deletes Hello', 'Creates a loop', 'Starts a website'], answer: 0, explanation: 'print displays values in the standard output.' },
      { q: 'Which is a string?', options: ['"Python"', '42', 'True', '1.5'], answer: 0, explanation: 'Text enclosed in quotes is a string.' },
      { q: 'Which is an integer?', options: ['7', '"7"', 'True', 'None'], answer: 0, explanation: '7 is an integer; "7" is a string.' },
      { q: 'How can two values be printed on one line?', options: ['print(name, score)', 'print+name+score', 'output[name-score]', 'log:name'], answer: 0, explanation: 'print accepts multiple comma-separated values.' },
      { q: 'Why should variable names be descriptive?', options: ['They improve readability', 'They change the type', 'They increase speed', 'They are required by HTML'], answer: 0, explanation: 'Clear names make code easier for people to understand.' }
    ]),
  lesson('py-intermediate', 'python', 'Intermediate', 'Lists and Loops',
    ['Create lists', 'Iterate with for', 'Filter values'],
    'Lists store ordered values. A for loop visits each item, allowing repeated work with different data.',
    'scores = [80, 92, 70]\nfor score in scores:\n    if score >= 80:\n        print(score)',
    'Create a list of colors and print every item with a for loop.',
    ['for', 'in', 'print'],
    [
      { q: 'Which creates a Python list?', options: ['[1, 2, 3]', '(1;2;3)', '{1:2:3}', '<1,2,3>'], answer: 0, explanation: 'Square brackets create a list.' },
      { q: 'What does for item in items do?', options: ['Visits every item', 'Deletes items', 'Creates CSS', 'Only checks length'], answer: 0, explanation: 'A for loop executes once for each item.' },
      { q: 'How do you get the first item?', options: ['items[0]', 'items(1)', 'items.first', 'items{1}'], answer: 0, explanation: 'Python uses zero-based list indexing.' },
      { q: 'Which keyword skips to the next loop item?', options: ['continue', 'passer', 'nextloop', 'skip'], answer: 0, explanation: 'continue ends the current iteration and advances to the next.' },
      { q: 'What is len(items)?', options: ['The number of items', 'The last item', 'The first item', 'A CSS width'], answer: 0, explanation: 'len() returns the count of items in a collection.' },
      { q: 'Where does Python apply indentation?', options: ['To define loop blocks', 'To create comments', 'To set a string size', 'To import HTML'], answer: 0, explanation: 'Consistent indentation identifies statements inside Python suites.' }
    ]),
  lesson('py-medium', 'python', 'Medium', 'Functions and Dictionaries',
    ['Define functions', 'Use dictionaries', 'Return structured results'],
    'Functions package reusable actions. Dictionaries store labeled key-value data that functions can inspect or return.',
    'def describe(score):\n    result = {"points": score, "passed": score >= 4}\n    return result\n\nprint(describe(5))',
    'Write a function that takes a name and returns a dictionary with name and active keys.',
    ['def', 'return', '{'],
    [
      { q: 'Which defines a Python function?', options: ['def', 'function', 'method', 'func'], answer: 0, explanation: 'def begins a Python function definition.' },
      { q: 'What is a dictionary?', options: ['Key-value data', 'A number list', 'A CSS rule', 'An image'], answer: 0, explanation: 'Dictionaries associate keys with values.' },
      { q: 'How do you read person["name"]?', options: ['By key', 'By color', 'By HTML tag', 'By class position'], answer: 0, explanation: 'Square brackets retrieve a dictionary value by key.' },
      { q: 'What should a pure calculation function do?', options: ['Return a result', 'Always change files', 'Always print only', 'Require HTML'], answer: 0, explanation: 'Returning a value makes a function reusable and testable.' },
      { q: 'Which is a dictionary literal?', options: ['{"level": 2}', '[level, 2]', '(level=2)', '<level=2>'], answer: 0, explanation: 'Curly braces and key-value pairs create dictionaries.' },
      { q: 'What does return end?', options: ['The function call with a value', 'The Python interpreter', 'Every variable', 'Only a loop'], answer: 0, explanation: 'return sends a value back and exits the function.' }
    ]),
  lesson('py-hard', 'python', 'Hard', 'Classes and Exception Safety',
    ['Define classes', 'Use exceptions', 'Protect file and data operations'],
    'Classes bundle state and behavior. Exceptions identify predictable failures so a program can respond without crashing unexpectedly.',
    'class Student:\n    def __init__(self, name):\n        self.name = name\n\ntry:\n    student = Student("Lin")\nexcept Exception as error:\n    print(error)',
    'Create a class named Course with a title attribute and guard its use with try/except.',
    ['class', '__init__', 'try', 'except'],
    [
      { q: 'What does __init__ initialize?', options: ['A new object state', 'CSS files', 'A database server', 'Only print output'], answer: 0, explanation: '__init__ initializes instance attributes when an object is created.' },
      { q: 'What is self?', options: ['The current instance', 'A module name', 'A loop index', 'A reserved string'], answer: 0, explanation: 'self refers to the current class instance.' },
      { q: 'How does try/except work?', options: ['It catches predictable failures', 'It stops all exceptions', 'It replaces classes', 'It formats HTML'], answer: 0, explanation: 'except handles an exception raised by code in try.' },
      { q: 'Which exception is broad?', options: ['Exception', 'HTTP', 'HTMLError', 'CSSRule'], answer: 0, explanation: 'Exception is the general built-in exception base for normal application failures.' },
      { q: 'Why avoid catching every error silently?', options: ['Failures should remain visible', 'Exceptions are always safe', 'Python ignores catches', 'It speeds code'], answer: 0, explanation: 'Silent catches hide bugs and make troubleshooting difficult.' },
      { q: 'What does a class define?', options: ['A reusable object blueprint', 'A network request only', 'A text file', 'A CSS selector'], answer: 0, explanation: 'A class defines the attributes and methods for objects.' }
    ]),

  lesson('html-beginner', 'html', 'Beginner', 'HTML Page Structure',
    ['Use document structure', 'Add headings and paragraphs', 'Create semantic sections'],
    'HTML uses elements to describe content structure. Semantic elements communicate meaning to browsers and assistive technology.',
    '<!doctype html>\n<html lang="en">\n  <body>\n    <h1>My Academy</h1>\n  </body>\n</html>',
    'Write a page with html, body, h1, and p elements.',
    ['<html', '<body', '<h1', '<p'],
    [
      { q: 'Which element is the main document container in HTML?', options: ['<html>', '<main>', '<div>', '<body>'], answer: 0, explanation: 'html is the root element of an HTML document.' },
      { q: 'Which element contains visible page content?', options: ['<body>', '<head>', '<meta>', '<title>'], answer: 0, explanation: 'The body contains content rendered in the page.' },
      { q: 'Which tag is a top-level heading?', options: ['<h1>', '<heading>', '<p>', '<head>'], answer: 0, explanation: 'h1 identifies the most important heading.' },
      { q: 'What does doctype describe?', options: ['The HTML document mode', 'The page color', 'A JavaScript variable', 'A stylesheet import'], answer: 0, explanation: 'The doctype announces an HTML document to the browser.' },
      { q: 'Which element creates a paragraph?', options: ['<p>', '<para>', '<text>', '<br>'], answer: 0, explanation: 'The p element represents a paragraph.' },
      { q: 'Why use semantic elements?', options: ['They communicate meaning', 'They hide content', 'They replace CSS', 'They speed network access'], answer: 0, explanation: 'Semantic elements improve structure, accessibility, and maintainability.' }
    ]),
  lesson('html-intermediate', 'html', 'Intermediate', 'Links, Images, and Lists',
    ['Create navigation links', 'Add accessible images', 'Build ordered and unordered lists'],
    'Links connect pages, images add visual meaning, and lists group related items. Useful alt text makes images understandable without sight.',
    '<a href="/lessons">Lessons</a>\n<img src="code.png" alt="Code on a screen">\n<ul><li>Learn</li><li>Practice</li></ul>',
    'Create a lesson list with a link and an image that has alt text.',
    ['<a', 'href=', '<img', 'alt=', '<ul'],
    [
      { q: 'Which attribute gives an anchor a destination?', options: ['href', 'src', 'alt', 'title'], answer: 0, explanation: 'href sets the target URL of an anchor.' },
      { q: 'Which element creates an unordered list?', options: ['<ul>', '<ol>', '<li>', '<nav>'], answer: 0, explanation: 'ul creates a bulleted list.' },
      { q: 'What should alt describe?', options: ['Meaningful image content', 'Every filename', 'Browser version', 'CSS position'], answer: 0, explanation: 'Alt text communicates image purpose or content.' },
      { q: 'Which element loads an image?', options: ['<img>', '<image>', '<picturetag>', '<src>'], answer: 0, explanation: 'img embeds an image using src.' },
      { q: 'Which element represents a list item?', options: ['<li>', '<item>', '<list>', '<ul>'], answer: 0, explanation: 'li represents an item in a list.' },
      { q: 'What does an external link begin with often?', options: ['A protocol such as https://', 'A CSS color', 'A JavaScript function', 'A heading tag'], answer: 0, explanation: 'Full external links commonly include a protocol.' }
    ]),
  lesson('html-medium', 'html', 'Medium', 'Forms and Accessible Controls',
    ['Label form controls', 'Choose input types', 'Describe validation'],
    'Forms collect input. Explicit labels, useful field types, and clear feedback help people complete tasks successfully.',
    '<form>\n  <label for="email">Email</label>\n  <input id="email" type="email" required>\n  <button type="submit">Join</button>\n</form>',
    'Create a form with a labeled email field and a submit button.',
    ['<form', '<label', 'for=', '<input', 'type="email"'],
    [
      { q: 'What connects a label to a control?', options: ['Matching for and id values', 'A matching color', 'A closing tag', 'A class'], answer: 0, explanation: 'The label for attribute matches the control id.' },
      { q: 'Which input type validates email syntax?', options: ['email', 'text only', 'range', 'color'], answer: 0, explanation: 'email asks browsers to validate email-shaped input.' },
      { q: 'What does required do?', options: ['Prevents empty submission', 'Hides a field', 'Changes CSS', 'Creates a password'], answer: 0, explanation: 'required means a value is needed before submission.' },
      { q: 'Which button type submits a form?', options: ['submit', 'reset by default', 'link', 'menu'], answer: 0, explanation: 'submit explicitly sends the form.' },
      { q: 'Why should controls have names?', options: ['They identify submitted values', 'They create CSS', 'They hide labels', 'They add images'], answer: 0, explanation: 'name identifies form data sent to a server.' },
      { q: 'What improves validation feedback?', options: ['Clear text near the field', 'Only changing button color', 'A browser alert alone', 'Removing labels'], answer: 0, explanation: 'Near-field text explains exactly how to fix an issue.' }
    ]),
  lesson('html-hard', 'html', 'Hard', 'ARIA and Accessible Page Patterns',
    ['Understand accessible names', 'Use ARIA only when needed', 'Build keyboard-friendly patterns'],
    'Native HTML is preferred for behavior and accessibility. ARIA can add state or labels, but it must match the interaction and keyboard behavior.',
    '<button aria-expanded="false" aria-controls="panel">Menu</button>\n<section id="panel" hidden>...</section>',
    'Create a button with aria-controls and an expanded state.',
    ['<button', 'aria-controls', 'aria-expanded'],
    [
      { q: 'What should you prefer first for controls?', options: ['Native HTML elements', 'ARIA on every div', 'JavaScript-only labels', 'A tabindex on everything'], answer: 0, explanation: 'Native controls provide built-in semantics and keyboard behavior.' },
      { q: 'What does aria-expanded communicate?', options: ['Whether content is open', 'The element color', 'A network request', 'An HTML heading'], answer: 0, explanation: 'aria-expanded indicates whether controlled content is expanded.' },
      { q: 'What does aria-controls reference?', options: ['An element controlled by the button', 'A CSS stylesheet', 'A JavaScript file', 'An image source'], answer: 0, explanation: 'aria-controls points to the id of controlled content.' },
      { q: 'Should keyboard behavior be added to a div button?', options: ['Yes, but native button is better', 'Never', 'Only with CSS', 'Only on mobile'], answer: 0, explanation: 'A div with button behavior needs keyboard handling that native button already provides.' },
      { q: 'What is an accessible name?', options: ['Text that identifies the control', 'An image size', 'A font family', 'A route URL'], answer: 0, explanation: 'Accessible names tell assistive technology what a control does.' },
      { q: 'When should ARIA add semantics?', options: ['When native HTML cannot express the pattern', 'For every element', 'Instead of labels', 'Instead of testing'], answer: 0, explanation: 'ARIA supplements complex patterns where native semantics are insufficient.' }
    ]),

  lesson('css-beginner', 'css', 'Beginner', 'CSS Selectors and Text',
    ['Use selectors', 'Set text properties', 'Apply classes'],
    'CSS rules select HTML elements and declare properties. Class selectors let several elements share a visual style.',
    '.title {\n  color: #172554;\n  font-size: 32px;\n}',
    'Create a class named highlight that sets a dark blue color.',
    ['.highlight', 'color', '#'],
    [
      { q: 'Which selector targets a class?', options: ['.card', '#card', 'card', '<card>'], answer: 0, explanation: 'A dot prefixes a CSS class selector.' },
      { q: 'Which property changes text color?', options: ['color', 'font-family', 'margin', 'padding'], answer: 0, explanation: 'The color property sets foreground text color.' },
      { q: 'Which property changes type size?', options: ['font-size', 'text-width', 'line-color', 'space'], answer: 0, explanation: 'font-size controls rendered text size.' },
      { q: 'How can HTML use a class?', options: ['class="card"', '<card>', 'style.card', 'data-card'], answer: 0, explanation: 'The class attribute assigns one or more classes.' },
      { q: 'What is a declaration?', options: ['A property and value pair', 'A selector only', 'An HTML element', 'A JavaScript function'], answer: 0, explanation: 'Declarations set values, such as color: blue.' },
      { q: 'What ends a CSS declaration?', options: ['A semicolon', 'A period', 'A slash', 'A closing HTML tag'], answer: 0, explanation: 'A semicolon separates CSS declarations.' }
    ]),
  lesson('css-intermediate', 'css', 'Intermediate', 'The Box Model',
    ['Explain content and padding', 'Set borders and margins', 'Use box-sizing'],
    'Every element has content, padding, border, and margin. box-sizing: border-box makes width include padding and border.',
    '.panel {\n  width: 320px;\n  padding: 16px;\n  border: 1px solid #ddd;\n  box-sizing: border-box;\n}',
    'Create a card class with padding, border, margin, and border-box sizing.',
    ['.card', 'padding', 'border', 'margin', 'box-sizing'],
    [
      { q: 'Which sits outside the border?', options: ['Margin', 'Padding', 'Content', 'Border-box'], answer: 0, explanation: 'Margin creates space between an element and neighboring elements.' },
      { q: 'Which sits inside the border?', options: ['Padding', 'Margin', 'Outline', 'Gap outside'], answer: 0, explanation: 'Padding creates space around content inside the border.' },
      { q: 'What does border-box width include?', options: ['Padding and border', 'Only margin', 'Only content', 'Only outline'], answer: 0, explanation: 'border-box includes border and padding in the declared width.' },
      { q: 'Which property controls outer spacing?', options: ['margin', 'padding', 'border-width', 'font-size'], answer: 0, explanation: 'margin controls space outside the border.' },
      { q: 'Which property controls inner spacing?', options: ['padding', 'margin', 'outline', 'float'], answer: 0, explanation: 'padding controls space inside the border.' },
      { q: 'Why use box-sizing?', options: ['To make dimensions predictable', 'To remove the border', 'To add JavaScript', 'To load images'], answer: 0, explanation: 'Box sizing determines how width and height account for content, padding, and borders.' }
    ]),
  lesson('css-medium', 'css', 'Medium', 'Flexbox and Grid',
    ['Align flex items', 'Create grid tracks', 'Build responsive layouts'],
    'Flexbox arranges items along one axis. Grid creates two-dimensional rows and columns and is ideal for page and card layouts.',
    '.cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }\n.toolbar { display: flex; align-items: center; gap: 8px; }',
    'Create a grid that becomes two columns on a tablet and one on mobile.',
    ['display: grid', 'grid-template-columns', '@media'],
    [
      { q: 'Which property starts flexbox?', options: ['display: flex', 'position: flex', 'layout: flex', 'grid: true'], answer: 0, explanation: 'display: flex establishes a flex formatting context.' },
      { q: 'Which property creates grid columns?', options: ['grid-template-columns', 'flex-direction', 'margin-columns', 'text-columns'], answer: 0, explanation: 'grid-template-columns defines the column tracks.' },
      { q: 'What does gap add?', options: ['Space between items', 'A border around every item', 'JavaScript delay', 'A page background'], answer: 0, explanation: 'gap sets spacing between flex or grid items.' },
      { q: 'Which media syntax targets small screens?', options: ['@media (max-width: 600px)', '@screen 600', 'small: 600px', 'viewport max'], answer: 0, explanation: 'A max-width media query applies styles below the chosen width.' },
      { q: 'What does justify-content control in flexbox?', options: ['Main-axis alignment', 'Font size', 'Text wrapping', 'Border size'], answer: 0, explanation: 'justify-content distributes and aligns items along the main axis.' },
      { q: 'When is Grid preferable?', options: ['For two-dimensional layouts', 'Only for text', 'Instead of HTML', 'Only for forms'], answer: 0, explanation: 'Grid is useful when rows and columns need coordinated layout.' }
    ]),
  lesson('css-hard', 'css', 'Hard', 'Animations and Accessibility',
    ['Use transitions', 'Create keyframe animations', 'Respect reduced-motion preferences'],
    'CSS transitions and keyframes add useful visual feedback. Respect user preferences with prefers-reduced-motion rather than hiding necessary feedback.',
    '@keyframes rise {\n  from { transform: translateY(10px); opacity: 0; }\n  to { transform: translateY(0); opacity: 1; }\n}\n@media (prefers-reduced-motion: reduce) {\n  .card { animation: none; transition: none; }\n}',
    'Create a button transition and reduce motion for users who prefer it.',
    ['transition', '@media', 'prefers-reduced-motion'],
    [
      { q: 'What does a transition interpolate?', options: ['Values between states', 'A loop count', 'HTML tags', 'JavaScript errors'], answer: 0, explanation: 'Transitions animate changes between property values.' },
      { q: 'Which rule defines keyframes?', options: ['@keyframes', '@motion', '@animate', '@transition'], answer: 0, explanation: '@keyframes names stages in an animation.' },
      { q: 'What should reduced-motion styles do?', options: ['Remove or reduce decorative motion', 'Increase animation speed', 'Hide text', 'Disable HTML'], answer: 0, explanation: 'prefers-reduced-motion lets interfaces respect user comfort preferences.' },
      { q: 'Which property can trigger a smooth transition?', options: ['transform', 'data-source', 'aria-label', 'font-name'], answer: 0, explanation: 'Transform can animate position, scale, or rotation smoothly.' },
      { q: 'What makes motion understandable?', options: ['Purposeful duration and feedback', 'As much movement as possible', 'No user control', 'Instant flashing'], answer: 0, explanation: 'Purposeful, restrained motion communicates state and avoids distraction.' },
      { q: 'Why test with reduced motion?', options: ['Animation must not harm usability', 'CSS ignores media queries', 'Only JavaScript should animate', 'It improves image quality'], answer: 0, explanation: 'Testing ensures alternatives remain usable and comfortable.' }
    ])
];
