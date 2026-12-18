// All wording on the page lives here so later phases can animate it without touching copy.
export const YEAR = 2026;
export const PIECES = 6;

export const TOP_LINKS = [
  ["who", "Who he can be"],
  ["day", "What he does"],
  ["team", "How he splits"],
  ["questions", "Questions"],
] as const;

export const FOOTER_LINKS = [
  ["be", "Back to the top"],
  ["who", "Who he can be"],
  ["day", "What he does"],
  ["team", "How he splits"],
  ["boss", "Who is the boss"],
  ["questions", "Questions"],
] as const;

export const WHO = {
  title: "One agent instead of sixteen.",
  row: "Everybody he can be",
  before: "The one before",
  next: "The next one",
  swipe: "Swipe to swap",
  pick: "Pick somebody",
  own: "type your own",
} as const;

/** One Tuesday with him. `role` names who he becomes for each request (a `word` from ROLES below). */
export const DAY = [
  {
    time: "9 am",
    role: "Lawyer",
    said: "Read this lease before I sign it.",
    does: "He reads all 14 pages, marks the two lines that could cost you, and writes down what to ask for instead.",
    get: "one page of notes in plain words.",
  },
  {
    time: "11 am",
    role: "Accountant",
    said: "Did we make money in March?",
    does: "He sorts the receipts, adds it all up, and finds the supplier who charged you twice.",
    get: "one number, and the three things that moved it.",
  },
  {
    time: "2 pm",
    role: "Support",
    said: "People keep asking if we do gluten-free.",
    does: "He answers the easy messages the way you would, and keeps the ones that need a person for you.",
    get: "two messages to read instead of forty.",
  },
  {
    time: "6 pm",
    role: "Teacher",
    said: "Help my son with his fractions.",
    does: "He explains it with slices of cake, then again another way, for as long as it takes.",
    get: "finished homework and a quiet evening.",
  },
] as const;

export const TEAM = {
  ask: "Get my bakery online by Friday.",
  done: "Done! Your bakery is open online.",
  /** Who comes off him, and what each one does (names are `word`s from ROLES below). */
  mates: [
    ["Designer", "draws the pages"],
    ["Writer", "writes the menu"],
    ["Coder", "builds the site"],
    ["Marketer", "tells the town"],
  ],
} as const;

/** Things he asks before doing them. Each answer has a button, his reply, and the shape he makes. */
export const WISHES = [
  {
    ask: "The newsletter is ready for 214 people. Shall I send it?",
    yes: ["Yes, send it", "Sent. I’ll tell you when people write back.", "tick"],
    no: ["Not yet", "Okay. It stays here until you say so.", "clock"],
  },
  {
    ask: "The flour bill is due on Friday. Shall I pay it?",
    yes: ["Yes, pay it", "Paid. The receipt is with the others.", "tick"],
    no: ["Not yet", "Okay. I’ll ask you again on Thursday.", "clock"],
  },
  {
    ask: "I found 1,200 blurry photos. Shall I delete them?",
    yes: ["Yes, delete", "Gone. You can have them back for 30 days.", "tick"],
    no: ["Keep them", "Kept. Every last blurry one.", "heart"],
  },
] as const;
export const WISH_NEXT = "What else?";

export const CONTACT_EMAIL = "hello@jellico.example";
export const GET = {
  title: "Take him home.",
  intro: "He’s a concept design for now. Say who you would want him to be, and write to us.",
  hint: "Opens your email app. Or write to ",
  copy: "Copy",
  copied: "Copied",
  label: "Mine should be ",
  button: "Get Jellico",
  subject: "I want a Jellico",
  body: (job: string) => `Hi! I saw Jellico and I want one.\r\n\r\nMine should be ${job}.\r\n\r\n`,
} as const;

export const TEAM_STEPS = [
  ["Give him the whole job.", "Say it in one line, the way you would to a friend."],
  [
    "He splits into a team.",
    "A designer, a writer, a coder and a marketer come off him, and all work at the same time.",
  ],
  [
    "They melt back into one.",
    "You get one finished job from one agent. There is nobody to chase.",
  ],
] as const;

export const VOWS = [
  ["He asks first.", "Anything that sends, spends or deletes waits for your yes. Try it with him."],
  ["He shows his work.", "Every answer says where it came from, so you can check it."],
  ["He owns up.", "When he isn’t sure, he says so instead of guessing."],
  ["He forgets when you ask.", "Tell him to drop something, and it’s gone."],
] as const;

export const QUESTIONS = [
  [
    "Can I use him today?",
    "No. Jellico is only a concept design. There is no app behind this page yet. If you want one, press Get Jellico and say what for.",
  ],
  [
    "Why is he made of jelly?",
    "Jelly can take any shape and still be the same jelly. You get to know one character, and he changes to suit the work.",
  ],
  [
    "Why one agent instead of sixteen?",
    "Sixteen agents are sixteen things to set up, and you have to know which one to ask. With one, you just say what you need.",
  ],
  [
    "How many can he split into?",
    `As many as the job has parts. On this page you can pull off ${PIECES} pieces and change each one.`,
  ],
  [
    "What can I do with him here?",
    "Poke him, pull him, and drag a piece off. Swipe through everybody he can be, or type any job at the top of the page and he turns into it.",
  ],
  [
    "How is the page made?",
    "With React, TypeScript, GSAP and WebGL 2. He is drawn live in your browser while you watch, so nothing here is a video.",
  ],
] as const;

export const FLAVOURS = [
  "strawberry",
  "orange",
  "lemon",
  "lime",
  "blueberry",
  "grape",
  "cola",
  "mint",
] as const;
export type Flavour = (typeof FLAVOURS)[number];
/** A flavour, or the pale "ice" the page turns while he works as a team. */
export type Tint = Flavour | "ice";

export type Role = {
  word: string;
  mold: string;
  flavour: Flavour;
  does?: string;
  say?: string;
};

export const ROLES: readonly Role[] = [
  { word: "Writer", mold: "pencil", flavour: "lemon", does: "drafts the post, fixes the grammar and finds the headline." },
  { word: "Designer", mold: "nib", flavour: "grape", does: "sketches the logo, picks the colours and lays out the page." },
  { word: "Researcher", mold: "magnifier", flavour: "orange", does: "reads the long reports and brings back the short version." },
  { word: "Coder", mold: "code", flavour: "lime", does: "builds the page, finds the bug and tells you what it was." },
  { word: "Support", mold: "headset", flavour: "blueberry", say: "support agent", does: "answers the easy questions and passes you the hard ones." },
  { word: "Marketer", mold: "megaphone", flavour: "strawberry", does: "plans the launch, writes the ads and checks what worked." },
  { word: "Analyst", mold: "chart", flavour: "mint", does: "turns a messy spreadsheet into one clear chart." },
  { word: "Lawyer", mold: "scales", flavour: "cola", does: "reads the contract and marks the parts to worry about." },
  { word: "Teacher", mold: "cap", flavour: "lemon", does: "explains it again, slower, with a better example." },
  { word: "Sales", mold: "phone", flavour: "grape", say: "sales rep", does: "finds the leads, says hello first and follows up." },
  { word: "HR", mold: "people", flavour: "orange", say: "HR manager", does: "sorts the applications and books the interviews." },
  { word: "Accountant", mold: "calculator", flavour: "lime", does: "files the receipts and shows you where the money went." },
  { word: "Founder", mold: "rocket", flavour: "mint", does: "pokes holes in the idea, then helps you pitch it." },
  { word: "Painter", mold: "brush", flavour: "strawberry", does: "paints the picture you have in your head." },
  { word: "Assistant", mold: "calendar", flavour: "blueberry", does: "books the meeting, moves the meeting, remembers the meeting." },
  { word: "Coach", mold: "whistle", flavour: "orange", does: "sets the goal with you and asks how it is going." },
];

// Words people type, grouped by the shape he takes for them.
export const KEYWORDS = `
pencil: writer author novelist poet blogger copywriter scriptwriter copy journalist scribe screenwriter ghostwriter storyteller reporter essayist pen pencil writing write blog blogs content newsletter proofreader grammar script scripts resume cv caption captions editor
nib: designer design ux ui figma logo logos brand branding graphic graphics vector layout
magnifier: researcher research detective investigator sleuth spy search searcher inspector sherlock seo scholar competitor competitors facts factchecker secret finder scout hunter
code: coder code coding developer programmer dev software debugger debug frontend backend fullstack webmaster web website websites webpage page app apps devops api sql python javascript typescript java hacker database infrastructure
headset: support customer customers helpdesk service callcenter helpline complaints refunds voice helper rep representative
megaphone: marketer marketing advertiser ads ad advertising promoter announcer publicist publicity growth campaign campaigns pr hype cheerleader
chart: analyst data statistician forecaster economist numbers stats excel spreadsheet spreadsheets bi reports reporting insights trends trend dashboard metrics
scales: lawyer legal law judge solicitor attorney barrister mediator advocate contract contracts paralegal vakil
people: hr recruiter recruiting recruitment hiring headhunter talent people onboarding team staff workforce
cap: teacher tutor professor lecturer educator teaching tutoring student homework exam exams quiz learning study university college guruji masterji mentor guru
phone: sales salesperson salesman saleswoman seller sdr bdr closer telecaller caller outreach leads leadgen prospecting prospector calls
calculator: accountant accounting accounts bookkeeper bookkeeping budgeter budget budgets budgeting tax taxes ca invoice invoices invoicing payroll expense expenses cfo finance finances financial maths math calculator
brush: painter artist illustrator paint painting art illustration image images picture pictures drawing sketch decorator stylist
calendar: assistant planner executive secretary scheduler scheduling schedule calendar organiser organizer pa ea va virtual reminder reminders meeting meetings event events appointment appointments day
rocket: founder cofounder astronaut launcher launch nasa startup startups innovator
whistle: coach referee motivation motivator accountability habit habits captain whistle life
`;

export type Scene = { flavour: Tint; mold: string; word: string; role?: Role };
const called = (word: string) => ROLES.find((r) => r.word === word) ?? ROLES[0]!;

/** Who he is, and the word on the wall behind him, at the stops of the page that decide it for him. */
export const SCENES: Record<string, Scene> = {
  ...Object.fromEntries(
    DAY.map((step, i) => {
      const role = called(step.role);
      return [`day-${i + 1}`, { role, flavour: role.flavour, mold: role.mold, word: step.time }];
    }),
  ),
  team: { flavour: "ice", mold: "ball", word: "" },
  boss: { flavour: "grape", mold: "ball", word: "" },
  questions: { flavour: "orange", mold: "question", word: "Hmm" },
  get: { flavour: "strawberry", mold: "ball", word: "Jellico" },
};

export const MATES = TEAM.mates.map(([word, doing], i) => ({ id: `t${i}`, role: called(word), doing }));
