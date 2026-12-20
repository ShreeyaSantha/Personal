// All the words on the site live here. The game world and the quick menu both read from this file.

export type Project = {
  title: string
  description: string
  tech: string[]
  /** Optional: if set, the cartridge screen offers "A: OPEN" */
  link?: string
}

export type Skill = { name: string; level: number }

export const profile = {
  name: 'Shreeya',
  roles: ['Software Engineer', 'Web Developer', 'Game Dev Enthusiast', 'Tech Enthusiast'],
  education:
    'Computer Science and Business Administration student at the University of Waterloo & Wilfrid Laurier University.',
  bio: 'Outside of school and work, I’m a WiCS executive member, volleyball player, and huge foodie. As a WiCS exec, I help organize events each term for women in tech, including jar-painting nights (one of my absolute favourites). If I’m not at a WiCS event, you can probably find me on the volleyball court or trying a new restaurant in Waterloo. I’m currently working on launching my own food blog to share my favourite spots and honest reviews.',
  email: 'ssantha@uwaterloo.ca',
  linkedin: 'https://www.linkedin.com/in/shreeyansh-santha/',
  github: 'https://github.com/ShreeyaSantha',
}

export const projects: Project[] = [
  {
    title: 'House Price Prediction Model',
    description: 'Compared multiple regression algorithms to identify the best-performing model.',
    tech: ['Python', 'Matplotlib', 'Seaborn'],
  },
  {
    title: 'Tic-Tac-Toe Game: Minecraft Edition',
    description: 'Built a unique variation of Tic-Tac-Toe using Java and XML in Android Studio.',
    tech: ['XML', 'Java'],
  },
  {
    title: 'Data Science Club Website',
    description:
      'Developed new responsive website for the club & helped create relational database for CXC hackathon.',
    tech: ['React', 'Tailwind', 'SQL'],
  },
]

export const skills: Skill[] = [
  { name: 'JavaScript', level: 75 },
  { name: 'React', level: 80 },
  { name: 'CSS', level: 85 },
  { name: 'Node.js', level: 60 },
  { name: 'Python', level: 65 },
  { name: 'C++', level: 80 },
]

// ---- In-game dialogue -------------------------------------------------------

export const introLines = (touch: boolean): string[] => [
  'Hi! My name is Shreeya!',
  'I’m a software engineer, web developer and game dev enthusiast. Welcome to my little world!',
  touch
    ? 'Use the D-pad to walk and A to talk. START opens the quick menu.'
    : 'Arrow keys or WASD to walk, Z or SPACE to talk. ENTER opens the quick menu.',
]

export const signLines = (touch: boolean): string[] => [
  touch
    ? 'D-PAD: walk. A: talk. B: back. START: quick menu.'
    : 'ARROWS/WASD: walk. Z/SPACE: talk. X: back. ENTER: quick menu.',
  'Explore: home, library, arcade, food blog, the volleyball court and the mailbox!',
]

export const homeLines = [
  'This is my home base!',
  'I’m a WiCS exec. Each term I help organize events for women in tech, like jar-painting nights. Those are my favourites!',
]

export const libraryLines = [
  'Welcome to the library! This is where the school stuff lives.',
  profile.education,
  `My toolkit: ${skills.map((s) => s.name).join(', ')}.`,
]

export const arcadeLines = [
  'Welcome to the arcade!',
  'Every cartridge on the shelf is one of my projects. Pick one up!',
]

export const cafeLines = [
  'I’m a huge foodie! I’m launching my own food blog to share my favourite spots and honest reviews.',
  'Know a great restaurant in Waterloo? Tell me about it!',
]

export const courtLines = ['Volleyball is my thing! If I’m not coding, you’ll find me on the court.']
