import { academyLanguages, academyLessons } from './academy.js';

export const topics = [
  {
    id: 'ai', title: 'AI Discovery', short: 'Artificial Intelligence', icon: '✳', color: 'purple', category: 'AI',
    description: 'Meet the technology teaching machines to learn, create, and solve problems.',
    intro: 'Artificial intelligence (AI) is the field of building systems that can perform tasks associated with human intelligence, like recognizing patterns, understanding language, and making predictions.',
    lessons: [
      ['Machine learning', 'Machine learning finds patterns in examples instead of relying only on hand-written rules. A spam filter can learn from messages labeled spam or safe.'],
      ['Generative AI', 'Generative models create new content, such as text or images, based on patterns learned from data. Their answers can be wrong, so check important information.'],
      ['Narrow & general AI', 'Today’s AI is mostly narrow: it is designed for particular tasks. Artificial general intelligence would handle a broad range of tasks and remains a research goal.']
    ],
    questions: [
      { q: 'What does machine learning use to find patterns?', options: ['Examples and data', 'Only a list of passwords', 'A robot body'], answer: 0, explanation: 'Models learn patterns from examples in data.' },
      { q: 'What can generative AI create?', options: ['Only electricity', 'New text or images', 'Physical matter from nothing'], answer: 1, explanation: 'Generative AI can produce new content based on learned patterns.' },
      { q: 'How should you use an AI answer about an important decision?', options: ['Assume it is always correct', 'Never read it', 'Check it against reliable sources'], answer: 2, explanation: 'AI can make mistakes, so verification matters.' }
    ]
  },
  {
    id: 'robotics', title: 'Robotics Lab', short: 'Robotics', icon: '⌘', color: 'blue', category: 'Robotics',
    description: 'Discover the machines sensing, moving, and changing our world.',
    intro: 'Robotics brings mechanics, electronics, and programming together to create machines that can sense and act in the physical world.',
    lessons: [
      ['Sense', 'Sensors gather information. Cameras detect light, while distance sensors help a robot understand how close an object is.'],
      ['Think', 'A controller processes sensor information and follows instructions to decide what the robot should do next.'],
      ['Act', 'Motors and other actuators turn decisions into movement. Robots can explore oceans, assist surgeons, or sort packages.']
    ],
    questions: [
      { q: 'Which part helps a robot detect its surroundings?', options: ['A sensor', 'A sticker', 'A wheel alone'], answer: 0, explanation: 'Sensors collect information about the environment.' },
      { q: 'What turns instructions into physical movement?', options: ['A web browser', 'An actuator or motor', 'A password'], answer: 1, explanation: 'Actuators, including motors, produce movement.' },
      { q: 'What does a robot controller do?', options: ['Only stores its paint color', 'Makes decisions using instructions and input', 'Always works without power'], answer: 1, explanation: 'The controller processes input and directs actions.' }
    ]
  },
  {
    id: 'cyber', title: 'Cybersecurity Zone', short: 'Cybersecurity', icon: '◇', color: 'green', category: 'Security',
    description: 'Build smart habits to protect your accounts and your digital life.',
    intro: 'Cybersecurity is about protecting devices, accounts, and information. Small habits can make a big difference to your online safety.',
    lessons: [
      ['Stronger passwords', 'Use a long, unique password for each account. A password manager can help you create and remember them, and multi-factor authentication adds protection.'],
      ['Spot the scam', 'Unexpected urgent messages asking for money or login details can be phishing. Visit the service directly instead of trusting a suspicious link.'],
      ['Protect your privacy', 'Share personal information thoughtfully, review app permissions, and install security updates on your devices.']
    ],
    questions: [
      { q: 'Which is the safest password habit?', options: ['Reuse one short password', 'Use a unique, long password for each account', 'Share your password with friends'], answer: 1, explanation: 'Unique, long passwords limit the damage if one account is compromised.' },
      { q: 'A message urgently asks you to sign in through an unfamiliar link. What should you do?', options: ['Open the link immediately', 'Send your password in reply', 'Go to the service directly and verify the message'], answer: 2, explanation: 'Verify unexpected requests through a trusted channel.' },
      { q: 'What does multi-factor authentication add?', options: ['Another verification step', 'A public copy of your password', 'More spam'], answer: 0, explanation: 'A second factor helps protect an account even if its password is exposed.' }
    ]
  },
  {
    id: 'future', title: 'Future Technology', short: 'Future Tech', icon: '✦', color: 'gold', category: 'Future',
    description: 'Explore the ideas and inventions shaping what comes next.',
    intro: 'From distant planets to connected homes, emerging technologies offer new ways to explore, communicate, and solve problems.',
    lessons: [
      ['Space technology', 'Satellites help us navigate, monitor weather, and study Earth. Robotic spacecraft explore places too distant or dangerous for people.'],
      ['Virtual & augmented reality', 'Virtual reality immerses you in a digital environment. Augmented reality overlays digital information on the world around you.'],
      ['Smart devices', 'Connected devices can share information and automate tasks. Strong passwords and software updates help keep them secure.']
    ],
    questions: [
      { q: 'What can satellites help us do?', options: ['Monitor weather', 'Stop the Earth spinning', 'Turn off gravity'], answer: 0, explanation: 'Satellites gather data used for weather forecasts and much more.' },
      { q: 'What does augmented reality do?', options: ['Overlays digital information on the real world', 'Only displays printed books', 'Makes the internet unnecessary'], answer: 0, explanation: 'AR adds digital information to a view of the real world.' },
      { q: 'How can you help secure a smart device?', options: ['Never update it', 'Use a strong password and install updates', 'Make its password public'], answer: 1, explanation: 'Strong credentials and updates reduce common risks.' }
    ]
  }
];

export const trivia = [
  { q: 'What does HTML primarily describe?', options: ['The structure of a web page', 'A computer’s battery level', 'A Wi-Fi password'], answer: 0, explanation: 'HTML gives web content its structure.' },
  { q: 'Which device can collect information about its surroundings?', options: ['A sensor', 'A paragraph', 'A password'], answer: 0, explanation: 'Sensors detect things like light, distance, or temperature.' },
  { q: 'What is a good way to check a surprising AI-generated claim?', options: ['Share it immediately', 'Compare it with reliable sources', 'Assume it must be true'], answer: 1, explanation: 'Reliable sources help you verify a claim.' },
  { q: 'Which technology overlays digital content on the real world?', options: ['Augmented reality', 'A spreadsheet', 'A power cable'], answer: 0, explanation: 'Augmented reality adds digital elements to a real-world view.' }
];

export const codingQuiz = [
  { q: 'Which HTML tag creates a main heading?', options: ['<h1>', '<p>', '<button>'], answer: 0, explanation: 'The h1 element represents a top-level heading.' },
  { q: 'Which CSS property changes text color?', options: ['color', 'font-size', 'margin'], answer: 0, explanation: 'The color property sets the foreground text color.' },
  { q: 'What does console.log("Hello") do?', options: ['Prints a message to the console', 'Deletes a page', 'Changes the Wi-Fi password'], answer: 0, explanation: 'console.log writes a message to the browser console.' }
];

export const facts = [
  'The first computer programmer, Ada Lovelace, wrote an algorithm for a machine in the 1840s.',
  'A day on Venus is longer than its year: it rotates more slowly than it orbits the Sun.',
  'The first webcam was used to keep an eye on a coffee pot at the University of Cambridge.',
  'GPS receivers calculate their location using signals from multiple satellites.',
  'A robot does not have to look human: robotic arms, rovers, and underwater vehicles are robots too.',
  'The first website went online in 1991 at CERN.',
  'Light travels around Earth more than seven times in a second in a vacuum.'
];

export const badges = [
  { id: 'first', icon: '✦', title: 'First Steps', description: 'Complete your first activity.', earned: p => p.completed.length >= 1 },
  { id: 'explorer', icon: '✧', title: 'Curious Explorer', description: 'Complete three different activities.', earned: p => p.completed.length >= 3 },
  { id: 'scholar', icon: '◈', title: 'Knowledge Seeker', description: 'Complete all four discovery quizzes.', earned: p => topics.every(t => p.completed.includes(`quiz-${t.id}`)) },
  { id: 'gamer', icon: '⚡', title: 'Game On', description: 'Complete the memory game.', earned: p => p.completed.includes('memory') },
  { id: 'coder', icon: '⌘', title: 'Code Creator', description: 'Complete the coding playground challenge.', earned: p => p.completed.includes('coding-challenge') },
  { id: 'star', icon: '★', title: 'Rising Star', description: 'Earn 200 points.', earned: p => p.points >= 200 },
  { id: 'academy-first', icon: '✦', title: 'Academy Explorer', description: 'Pass your first Coding Academy lesson.', earned: p => (p.academyCompleted || []).length > 0 },
  ...academyLanguages.map(language => ({
    id: `academy-${language.id}`,
    icon: '⌨',
    title: `${language.name} Graduate`,
    description: `Pass all ${language.name} lessons.`,
    earned: p => academyLessons.filter(lesson => lesson.language === language.id).every(lesson => (p.academyCompleted || []).includes(lesson.id))
  }))
];
