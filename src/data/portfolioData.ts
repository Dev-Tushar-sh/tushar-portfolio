// ─────────────────────────────────────────────────────────────
// Everything the site says lives in this file.
// Search for "TODO" to find what still needs your real details.
// ─────────────────────────────────────────────────────────────

export const PROFILE = {
  name: 'Tushar',
  fullName: 'Tushar Sharma',
  eyebrow: 'S1 • The Backend Architect',
  /** Your own line, shown right under your name. */
  subtitle: 'I build the logic behind the web',
  strip: 'APIs, systems, and intelligence.',
  intro:
    'At WeShare, I put RAG search inside ChatGPT and Claude, and built three SaaS products from scratch.',
  greeting: 'Hey, welcome aboard! 👋',
  /** Said when the rocket from the end of the page flies around him. */
  rocketGreeting: 'Smooth flying, captain! 🚀',
  email: 'tusharsharma3216@gmail.com',
  github: 'https://github.com/dev-tushar-sh',
  linkedin: 'https://linkedin.com/in/tushar-sharma-835ab31b8',
  resume: 'assets/resume.pdf', // built from resume/resume.html with: npm run resume
};

/** Faint tags pinned to the orbit lines in the hero. x and y are % of the scene image. */
export const HERO_TAGS: { label: string; /** Start, middle and end of its trip along a painted orbit, in % of the scene. */ path: [number, number][]; flip?: boolean; /** Only on wide screens, where it clears the text. */ wide?: boolean }[] = [
  { label: 'RAG & vector search', path: [[72, 29.9], [77.5, 27.6], [83, 26]] },
  { label: 'Node.js / Python / C++', path: [[58.5, 55.1], [63.5, 51.9], [68.5, 49]], wide: true },
  { label: 'MongoDB & Elasticsearch', path: [[90, 34.5], [90.6, 37.7], [91.1, 41]], flip: true },
  { label: 'MCP servers', path: [[53, 67.4], [57, 63.7], [61.5, 60.2]], wide: true },
];

export type MissionCategory = 'AI & RAG' | 'Platforms & SaaS' | 'Early builds';
export const MISSION_CATEGORIES: MissionCategory[] = ['AI & RAG', 'Platforms & SaaS', 'Early builds'];

/** col runs 0 to 3 (left to right), row runs 0 to 2 (top to bottom). */
export interface FlowNode {
  id: string;
  label: string;
  col: number;
  row: number;
}

export interface Mission {
  id: string;
  code: string;
  status: string;
  category: MissionCategory;
  title: string;
  tagline: string;
  /** Set this to list the project under your current job. */
  company?: string;
  /** Your part in it, and when. Shown at the top of the briefing. */
  role?: string;
  period?: string;
  /** Short facts for a reader in a hurry: [value, what it means]. Only real numbers. */
  facts?: [string, string][];
  summary: string;
  overview: string;
  stack: string[];
  architectureNotes: string[];
  /** Shows the interactive search demo in the briefing. */
  searchDemo?: boolean;
  /** The engineering choices an interviewer will ask about. */
  decisions?: { title: string; detail: string }[];
  /** Card colour as "r, g, b". */
  tint: string;
  accent: string;
  flow: { nodes: FlowNode[]; edges: [string, string][] };
  githubUrl?: string;
  liveUrl?: string;
}

// Work projects first, then early builds.
// The order here is the order on the page: strongest first.
export const MISSIONS: Mission[] = [
  {
    id: 'mcp',
    code: 'M-01',
    status: 'WeShare',
    category: 'AI & RAG',
    title: 'WeShare MCP Server',
    searchDemo: true,
    tagline: 'Travel search inside ChatGPT, Claude and other assistants',
    company: 'WeShare',
    role: 'Designed and built the server',
    facts: [['5', 'AI assistants it is built for'], ['273', 'unit tests'], ['Thousands', 'of products searchable']],
    summary: 'Ask ChatGPT or Claude for a food tour in Lisbon and get real, bookable products back as visual cards.',
    overview:
      'People have started planning trips inside AI assistants, where a normal website cannot follow them. This production MCP server puts WeShare’s catalogue of tours, activities and hotels right there. One server covers ChatGPT, Claude, Le Chat, Meta AI and Perplexity.',
    stack: ['TypeScript', 'Node.js', 'MCP', 'RAG', 'Vector Search', 'Embeddings', 'OpenAI API', 'MongoDB', 'Zod', 'Express.js', 'AWS', 'Nginx', 'Jenkins', 'PM2'],
    architectureNotes: [
      'Wrote semantic search from scratch: embed the question, run filtered vector search, rank, remove near-duplicates, then load live product details.',
      'Made it handle both a named place, like “Colosseum tour”, and an open wish, like “something kid-friendly”.',
      'Built interactive product carousels with MCP Apps, so photos, ratings, durations and prices appear inside ChatGPT itself.',
      'Took it to production with Jenkins, PM2 and nginx on AWS.',
      'Prepared the privacy policy, terms and plugin package for the OpenAI and Anthropic review processes.',
    ],
    decisions: [
      { title: 'Stateless by design', detail: 'It runs over Streamable HTTP on the 2026-07-28 MCP specification. Business logic is kept apart from the protocol, so the same code can later serve a partner REST API.' },
      { title: 'Answers written for a model', detail: 'Results are compact, links come ready to reuse, and the rules tell the assistant never to invent a price or availability.' },
      { title: 'Public, yet protected', detail: 'There is no login, so limits work on hashed IPs with a daily global cap, and suppliers are denied until allowed. Search text and personal data are never logged.' },
    ],
    tint: '20, 84, 112',
    accent: '#7fd6f5',
    flow: {
      nodes: [
        { id: 'ai', label: 'ChatGPT', col: 0, row: 0 },
        { id: 'cl', label: 'Claude + more', col: 0, row: 2 },
        { id: 'mcp', label: 'MCP server', col: 1, row: 1 },
        { id: 'emb', label: 'Embeddings', col: 2, row: 0 },
        { id: 'rank', label: 'Rank + dedupe', col: 2, row: 2 },
        { id: 'vec', label: 'Atlas vectors', col: 3, row: 0 },
        { id: 'db', label: 'Product data', col: 3, row: 2 },
      ],
      edges: [['ai', 'mcp'], ['cl', 'mcp'], ['mcp', 'emb'], ['mcp', 'rank'], ['emb', 'vec'], ['rank', 'db']],
    },
  },
  {
    id: 'iva',
    code: 'M-02',
    status: 'WeShare',
    category: 'AI & RAG',
    title: 'Ask Iva',
    searchDemo: true,
    tagline: 'AI trip planner powered by RAG',
    company: 'WeShare',
    role: 'Backend and retrieval, delivered in phases',
    facts: [['1,536', 'dimensions per embedding'], ['2', 'catalogues searched: experiences and hotels'], ['1', 'conversation, from idea to checkout']],
    summary: 'An AI travel assistant that plans around real inventory, checks it live and checks out in the chat.',
    overview:
      'A language model on its own will happily recommend a tour that does not exist. Iva is grounded in WeShare’s real catalogue: it retrieves actual products by meaning, checks they are available, builds the itinerary and takes the traveller to checkout without leaving the conversation.',
    stack: ['Node.js', 'Express.js', 'RAG', 'Vector Search', 'Embeddings', 'OpenAI API', 'MongoDB', 'Stripe', 'Airflow'],
    architectureNotes: [
      'Built the retrieval layer on MongoDB Atlas Vector Search, so suggestions come from real, bookable products.',
      'Built the embedding jobs behind it, with separate Airflow schedules for experiences and hotels.',
      'Added real-time availability checks, and automatic replacements when something has sold out.',
      'Carried the conversation all the way to payment, with checkout inside the chat.',
    ],
    decisions: [
      { title: 'Retrieve first, then generate', detail: 'The model writes from products the search has already found, which keeps the plan tied to things a traveller can book.' },
      { title: 'Pay only for what changed', detail: 'The pipeline fingerprints each product’s text and embeds it again only when that fingerprint changes, keeping AI costs down.' },
      { title: 'Search and availability are separate', detail: 'Meaning changes slowly, stock changes by the minute. The catalogue is embedded on a schedule while availability is checked live.' },
    ],
    tint: '88, 40, 140',
    accent: '#cda6ff',
    flow: {
      nodes: [
        { id: 'chat', label: 'Traveller', col: 0, row: 1 },
        { id: 'iva', label: 'Iva service', col: 1, row: 1 },
        { id: 'vec', label: 'Vector search', col: 2, row: 0 },
        { id: 'live', label: 'Availability', col: 2, row: 2 },
        { id: 'llm', label: 'LLM + plan', col: 3, row: 0 },
        { id: 'pay', label: 'Checkout', col: 3, row: 2 },
      ],
      edges: [['chat', 'iva'], ['iva', 'vec'], ['iva', 'live'], ['vec', 'llm'], ['live', 'pay']],
    },
    liveUrl: 'https://weshareplan.com/',
  },
  {
    id: 'weshare',
    code: 'M-03',
    status: 'WeShare',
    category: 'Platforms & SaaS',
    title: 'WeShare Platform',
    tagline: 'The core API behind a live travel marketplace',
    company: 'WeShare',
    role: 'Backend engineer',
    period: '2024 to present',
    facts: [['4', 'product lines: tours, activities, hotels, transfers'], ['3', 'audiences: customers, admins, suppliers']],
    summary: 'The control room of weshare.pro: one backend for the website, the admin panel and every supplier tool.',
    overview:
      'WeShare sells tours, activities, hotels and transfers from several global suppliers. This backend runs all of it, from the catalogue and cart to payments, bookings and the admin panel the team uses to control the whole website.',
    stack: ['Node.js', 'Express.js', 'MongoDB', 'Elasticsearch', 'Stripe', 'WebSockets', 'Twilio', 'Meta WABA', 'OpenAI API', 'Docker', 'Grafana', 'Elastic APM', 'AWS'],
    architectureNotes: [
      'Built the booking flow travellers pay through: cart, orders and Stripe checkout, down to child fares, free tickets and time zones.',
      'Created the rating and review system, with analytics, moderation and reporting for admins.',
      'Connected clients and agents through a live WhatsApp chat dashboard on WebSockets.',
      'Tuned Elasticsearch search and availability APIs to cut query latency.',
      'Tracked down the Docker crashes behind 4GB+ memory spikes and fixed them at the source, so deployments stay up.',
      'Built multi-brand transactional email for a white-label partner.',
    ],
    decisions: [
      { title: 'See it before customers do', detail: 'Grafana, Elastic APM and Metricbeat show the health of the system, so problems are traced instead of guessed at.' },
    ],
    tint: '139, 21, 45',
    accent: '#ff7a78',
    flow: {
      nodes: [
        { id: 'web', label: 'Website', col: 0, row: 0 },
        { id: 'admin', label: 'Admin panel', col: 0, row: 2 },
        { id: 'api', label: 'Express API', col: 1, row: 1 },
        { id: 'mongo', label: 'MongoDB', col: 2, row: 0 },
        { id: 'ws', label: 'Live chat', col: 2, row: 2 },
        { id: 'es', label: 'Elasticsearch', col: 3, row: 0 },
        { id: 'wa', label: 'WhatsApp', col: 3, row: 2 },
      ],
      edges: [['web', 'api'], ['admin', 'api'], ['api', 'mongo'], ['api', 'ws'], ['mongo', 'es'], ['ws', 'wa']],
    },
    liveUrl: 'https://weshare.pro/',
  },
  {
    id: 'mailgennie',
    code: 'M-04',
    status: 'WeShare',
    category: 'Platforms & SaaS',
    title: 'MailGennie',
    tagline: 'SaaS platform for bulk email marketing',
    company: 'WeShare',
    role: 'Founding backend engineer',
    period: 'June 2026 to present',
    facts: [['20+', 'feature modules'], ['98.63%', 'of 254,844 emails delivered'], ['0', 'duplicate sends, by design']],
    summary: 'Bulk email that never sends twice, never gets lost and protects its own reputation.',
    overview:
      'Sending one email is easy. Sending a campaign to a whole list, exactly once, at a pace the provider allows, while restarts and bounces happen along the way, is a distributed systems problem. I built the product that does it, from scratch.',
    stack: ['Node.js', 'Express.js', 'MongoDB', 'BullMQ', 'Redis', 'AWS SES', 'AWS', 'SendGrid', 'Stripe', 'Razorpay', 'OpenAI API', 'Zapier', 'Elasticsearch', 'Swagger', 'Jenkins'],
    architectureNotes: [
      'Built a queue-based sending pipeline that scales out: one campaign fans out into one retryable job per recipient.',
      'Kept delivery going with AWS SES and automatic SendGrid failover.',
      'Handled bounces and complaints through signed AWS SNS webhooks that suspend risky accounts automatically, so one bad sender never hurts the others.',
      'Let customers send from their own verified domain, under their own brand.',
      'Built everything a paid SaaS needs: isolated customer accounts, API keys, admin roles, and subscriptions through Stripe and Razorpay.',
      'Added an AI template generator, hosted forms, and Zapier and Make integrations.',
    ],
    decisions: [
      { title: 'No double sends', detail: 'Every job is idempotent per campaign and contact, and an atomic claim means only one worker can ever start a campaign.' },
      { title: 'One speed limit for every worker', detail: 'The rate limiter lives in Redis, so adding workers never pushes sending past the provider’s limit.' },
      { title: 'The database is the truth, not the queue', detail: 'Schedules live in MongoDB. Lost jobs are restored at boot, and a fallback cron rescues anything still stuck.' },
    ],
    tint: '140, 74, 16',
    accent: '#ffb35c',
    flow: {
      nodes: [
        { id: 'camp', label: 'Campaign', col: 0, row: 1 },
        { id: 'q', label: 'BullMQ queue', col: 1, row: 1 },
        { id: 'work', label: 'Send workers', col: 2, row: 0 },
        { id: 'lim', label: 'Redis limiter', col: 2, row: 2 },
        { id: 'ses', label: 'AWS SES', col: 3, row: 0 },
        { id: 'sg', label: 'SendGrid', col: 3, row: 2 },
      ],
      edges: [['camp', 'q'], ['q', 'work'], ['q', 'lim'], ['work', 'ses'], ['work', 'sg']],
    },
    liveUrl: 'https://mailgennie.com/',
  },
  {
    id: 'pipeline',
    code: 'M-05',
    status: 'WeShare',
    category: 'AI & RAG',
    title: 'AI Data Pipeline',
    tagline: 'Supplier sync and embeddings on Apache Airflow',
    company: 'WeShare',
    role: 'Backend engineer',
    period: '2024 to present',
    facts: [['4', 'global suppliers synced'], ['75%', 'shorter availability window stored'], ['2', 'AI products it feeds: Iva and MCP']],
    summary: 'The night shift: it syncs global suppliers and turns the catalogue into something AI can search.',
    overview:
      'AI search is only as good as the data underneath it. This system of scheduled jobs pulls in supplier inventory, cleans and matches it, then generates the embeddings that both Ask Iva and the MCP server depend on.',
    stack: ['Airflow', 'Node.js', 'MongoDB', 'Embeddings', 'Vector Search', 'OpenAI API', 'Elasticsearch', 'SendGrid', 'Docker', 'Jenkins'],
    architectureNotes: [
      'Built the jobs that generate OpenAI embeddings for experiences and hotels.',
      'Maintained and improved four supplier integrations: pricing, location matching, star ratings and reviews.',
      'Built marketing, “recently browsed” and review-request emails that send themselves.',
      'Automated sitemap submission to Google Search Console and duplicate-link handling.',
    ],
    decisions: [
      { title: 'Store less, on purpose', detail: 'I cut stored future availability from 12 months to 3 and added clean-up jobs, which shrank the database considerably.' },
      { title: 'Separate schedules', detail: 'Experiences and hotels are embedded by separate Airflow DAGs, so each refreshes at its own pace.' },
    ],
    tint: '14, 92, 88',
    accent: '#63d8cc',
    flow: {
      nodes: [
        { id: 'sup', label: 'Suppliers', col: 0, row: 1 },
        { id: 'air', label: 'Airflow DAGs', col: 1, row: 1 },
        { id: 'cat', label: 'Catalogue', col: 2, row: 0 },
        { id: 'emb', label: 'Embeddings', col: 2, row: 2 },
        { id: 'site', label: 'Website', col: 3, row: 0 },
        { id: 'ai', label: 'Iva + MCP', col: 3, row: 2 },
      ],
      edges: [['sup', 'air'], ['air', 'cat'], ['air', 'emb'], ['cat', 'site'], ['emb', 'ai']],
    },
  },
  {
    id: 'shareddesk',
    code: 'M-06',
    status: 'WeShare',
    category: 'Platforms & SaaS',
    title: 'ShareDesk',
    tagline: 'CRM built around a shared inbox',
    company: 'WeShare',
    role: 'Founding backend engineer',
    period: 'April to May 2026',
    summary: 'One inbox for the whole team, with every conversation tied to the deal it belongs to.',
    overview:
      'Sales teams lose deals in the gap between their inbox and their CRM. ShareDesk closes it: connect a shared Gmail mailbox, assign and answer conversations as a team, and move each deal through a pipeline you can shape yourself.',
    stack: ['Node.js', 'Express.js', 'MongoDB', 'Gmail API', 'Google OAuth', 'JWT', 'Swagger', 'Docker', 'Jenkins'],
    architectureNotes: [
      'Went from an empty repository to a working CRM in two months.',
      'Turned Gmail into a team workspace: shared mailboxes sync in, and every conversation can be assigned, discussed and answered from one place.',
      'Tied each conversation to its customer and deal, so nobody has to ask what was promised, or by whom.',
      'Gave managers reports and a dashboard over the whole pipeline.',
    ],
    decisions: [
      { title: 'Team context stays separate from the email', detail: 'Assignments and internal notes live in their own conversation records, so private team discussion never mixes with what the customer receives.' },
      { title: 'Pipelines are data, not code', detail: 'Deal stages are stored records, so each team can shape its own process without a release.' },
    ],
    tint: '40, 60, 130',
    accent: '#9db4ff',
    flow: {
      nodes: [
        { id: 'gm', label: 'Gmail', col: 0, row: 0 },
        { id: 'team', label: 'Team', col: 0, row: 2 },
        { id: 'api', label: 'Express API', col: 1, row: 1 },
        { id: 'conv', label: 'Conversations', col: 2, row: 0 },
        { id: 'deal', label: 'Deal pipeline', col: 2, row: 2 },
        { id: 'rep', label: 'Reports', col: 3, row: 1 },
      ],
      edges: [['gm', 'api'], ['team', 'api'], ['api', 'conv'], ['api', 'deal'], ['conv', 'rep'], ['deal', 'rep']],
    },
    liveUrl: 'https://thesharedesk.com/',
  },
  {
    id: 'helloauto',
    code: 'M-07',
    status: 'WeShare',
    category: 'AI & RAG',
    title: 'HelloAuto',
    tagline: 'AI builder for workflow automations',
    company: 'WeShare',
    role: 'Lead backend engineer',
    period: 'July to October 2025',
    facts: [['4', 'step types in the workflow engine'], ['2', 'channels: SMS and email']],
    summary: 'Say what you need in plain English. AI designs the workflow and the platform runs it.',
    overview:
      'Automation usually belongs to companies with engineers to spare. HelloAuto hands it to everyone else: describe the job in a chat, upload a spreadsheet, and it builds the workflow, writes the message and sends it to every contact.',
    stack: ['Node.js', 'Express.js', 'MongoDB', 'OpenAI API', 'Twilio', 'AWS', 'JWT', 'Jenkins', 'PM2'],
    architectureNotes: [
      'Built the engine that runs every automation: triggers, conditions, data steps and actions, with a full history of each run.',
      'Built the chat that turns a conversation into a structured automation, and has AI write the SMS and email copy.',
      'Built the intake for messy Excel and CSV files, including odd encodings, with storage on AWS S3.',
      'Personalised every message from the uploaded columns, sent through Twilio and email.',
    ],
    decisions: [
      { title: 'A workflow is a graph', detail: 'Steps link to what comes before and after them, so new kinds of step can be added without redesigning the engine.' },
    ],
    tint: '150, 60, 20',
    accent: '#ff9d6b',
    flow: {
      nodes: [
        { id: 'ask', label: 'Plain request', col: 0, row: 0 },
        { id: 'data', label: 'Excel & CSV', col: 0, row: 2 },
        { id: 'ai', label: 'OpenAI chat', col: 1, row: 0 },
        { id: 'parse', label: 'File parsing', col: 1, row: 2 },
        { id: 'flow', label: 'Workflow', col: 2, row: 1 },
        { id: 'sms', label: 'Twilio SMS', col: 3, row: 0 },
        { id: 'mail', label: 'Email', col: 3, row: 2 },
      ],
      edges: [['ask', 'ai'], ['data', 'parse'], ['ai', 'flow'], ['parse', 'flow'], ['flow', 'sms'], ['flow', 'mail']],
    },
    liveUrl: 'https://helloauto.ai/',
  },
  {
    id: 'vaida',
    code: 'M-08',
    status: 'College major project',
    category: 'Early builds',
    title: 'VAIDA',
    tagline: 'Virtual AI Desktop Assistant',
    summary: "A desktop assistant that listens, recognises your face and gets things done.",
    overview:
      "My major project: an AI assistant that lives on your desktop. It hears a request, works out what you mean, then answers or takes action.",
    stack: ['Python', 'OpenAI API', 'speech_recognition', 'pyttsx3', 'pyautogui', 'Machine Learning'],
    architectureNotes: [
      "Fused speech recognition, GPT language understanding and text-to-speech into one natural conversation.",
      "Gave it hands: it opens apps, sends email, searches the web and translates on command.",
      "Taught it to recognise known users with machine learning and facial recognition.",
    ],
    tint: '18, 72, 128',
    accent: '#6cb8ff',
    flow: {
      nodes: [
        { id: 'voice', label: 'Voice', col: 0, row: 0 },
        { id: 'face', label: 'Camera', col: 0, row: 2 },
        { id: 'stt', label: 'Speech to text', col: 1, row: 0 },
        { id: 'id', label: 'Face match', col: 1, row: 2 },
        { id: 'gpt', label: 'GPT API', col: 2, row: 1 },
        { id: 'act', label: 'Desktop tasks', col: 3, row: 0 },
        { id: 'say', label: 'Spoken reply', col: 3, row: 2 },
      ],
      edges: [['voice', 'stt'], ['face', 'id'], ['stt', 'gpt'], ['id', 'gpt'], ['gpt', 'act'], ['gpt', 'say']],
    },
    githubUrl: 'https://github.com/Dev-Tushar-sh/Virtual-AI-Desktop-Assistant',
  },
  {
    id: 'movies',
    code: 'M-09',
    status: 'Early build',
    category: 'Early builds',
    title: 'Movie Recommender',
    tagline: 'Content-based recommendation system',
    summary: "Tell it a film you love. It finds the next one.",
    overview:
      "A recommendation engine that reads what films are actually about, comparing descriptions and genres to find your next favourite.",
    stack: ['Python', 'Pandas', 'Scikit-learn', 'NLP', 'Streamlit'],
    architectureNotes: [
      "Built the full machine learning pipeline with Scikit-learn, Pandas and NLP.",
      "Shipped it as an interactive Streamlit app, so anyone can try the model.",
    ],
    tint: '112, 40, 84',
    accent: '#ff9bd0',
    flow: {
      nodes: [
        { id: 'pick', label: 'Liked film', col: 0, row: 0 },
        { id: 'data', label: 'Film data', col: 0, row: 2 },
        { id: 'nlp', label: 'Text features', col: 1, row: 1 },
        { id: 'sim', label: 'Similarity', col: 2, row: 1 },
        { id: 'ui', label: 'Suggestions', col: 3, row: 1 },
      ],
      edges: [['pick', 'nlp'], ['data', 'nlp'], ['nlp', 'sim'], ['sim', 'ui']],
    },
    githubUrl: 'https://github.com/Dev-Tushar-sh/Movies-Recommender-System',
  },
  {
    id: 'cosmolinks',
    code: 'M-10',
    status: 'Early build',
    category: 'Early builds',
    title: 'CosmoLinks',
    tagline: 'Social media platform',
    summary: "A social network built from the database up, with a feed that is different for everyone.",
    overview:
      "Social products look simple and are anything but. I built one end to end to master the relational data underneath: who follows whom, who liked what, and what each person should see.",
    stack: ['Django', 'Python', 'PostgreSQL', 'JavaScript', 'HTML', 'CSS'],
    architectureNotes: [
      "Built a complete social network: profiles, follows, posts and likes.",
      "Built a personalised feed shaped by who each user follows.",
      "Kept every session secure and consistent with Django.",
    ],
    tint: '78, 32, 120',
    accent: '#c39bff',
    flow: {
      nodes: [
        { id: 'web', label: 'Browser', col: 0, row: 1 },
        { id: 'dj', label: 'Django', col: 1, row: 1 },
        { id: 'auth', label: 'Sessions', col: 2, row: 0 },
        { id: 'feed', label: 'Feed', col: 2, row: 2 },
        { id: 'pg', label: 'PostgreSQL', col: 3, row: 1 },
      ],
      edges: [['web', 'dj'], ['dj', 'auth'], ['dj', 'feed'], ['auth', 'pg'], ['feed', 'pg']],
    },
    githubUrl: 'https://github.com/Dev-Tushar-sh/CosmoLinks-Social-Media-Website',
  },
  {
    id: 'tkart',
    code: 'M-11',
    status: 'Early build',
    category: 'Early builds',
    title: 'TKart',
    tagline: 'E-commerce website',
    summary: "A complete online store, from first sign-in to tracked order.",
    overview:
      "A full shopping journey, designed and built end to end: accounts, cart and order tracking, wrapped in a clean responsive interface.",
    stack: ['Django', 'Python', 'SQLite', 'Bootstrap', 'JavaScript'],
    architectureNotes: [
      "Secured customer accounts with authentication and session management.",
      "Built the cart and order tracking that carry a shopper through the whole journey.",
      "Chose SQLite deliberately, keeping small deployments fast and simple to run.",
    ],
    tint: '14, 92, 88',
    accent: '#63d8cc',
    flow: {
      nodes: [
        { id: 'web', label: 'Shopper', col: 0, row: 1 },
        { id: 'dj', label: 'Django', col: 1, row: 1 },
        { id: 'cart', label: 'Cart', col: 2, row: 0 },
        { id: 'order', label: 'Orders', col: 2, row: 2 },
        { id: 'db', label: 'SQLite', col: 3, row: 1 },
      ],
      edges: [['web', 'dj'], ['dj', 'cart'], ['dj', 'order'], ['cart', 'db'], ['order', 'db']],
    },
    githubUrl: 'https://github.com/Dev-Tushar-sh/TKart-Ecommerce-Website',
  },
];

export const CURRENT_ROLE = {
  company: 'WeShare',
  role: 'Backend Engineer',
  period: 'February 2024 to present',
  summary:
    'I work on the platform behind a live travel marketplace, lead its AI search, and turn new product ideas into working software.',
  impact: [
    { result: 'A catalogue AI can talk to', detail: 'Built the MCP server that puts WeShare’s tours and hotels inside ChatGPT, Claude and other assistants.' },
    { result: 'Answers grounded in stock', detail: 'Built retrieval for Ask Iva on MongoDB Atlas Vector Search, with live availability and checkout inside the chat.' },
    { result: 'Three products, built from scratch', detail: 'MailGennie runs email marketing at scale. ShareDesk turns a team inbox into a CRM. HelloAuto turns a sentence into a working automation.' },
    { result: '4GB+ memory spikes, gone', detail: 'Traced Docker crashes to their source and brought production back to steady ground.' },
    { result: 'Three months, not twelve', detail: 'Cut the future availability we store by 75% and automated the clean-up, shrinking the database considerably.' },
  ],
};

export interface Chapter {
  era: string;
  code: string;
  title: string;
  /** Optional, e.g. "2021 to 2023". Hidden while empty. */
  period?: string;
  summary: string;
  skills: string[];
  image: string;
}

export const CHAPTERS: Chapter[] = [
  {
    era: 'APIs & Data',
    code: 'E01',
    title: 'The API Builder',
    period: '2019 to 2024',
    summary:
      'It began with computer science in Bikaner and a habit of shipping. At WeShare the stakes became real: APIs that take bookings and payments, and data pipelines that turn global supplier feeds into one clean catalogue.',
    skills: ['Node.js', 'MongoDB', 'Airflow'],
    image: 'assets/planet-1.webp',
  },
  {
    era: 'Monitoring & AI',
    code: 'E02',
    title: 'The Systems Thinker',
    period: '2025',
    summary:
      'Live systems have to be seen to be trusted, so I gave production its eyes: dashboards and tracing that show a problem before a customer does. Then I gave software a voice: HelloAuto, where one sentence becomes a working automation.',
    skills: ['Grafana', 'Elastic APM', 'OpenAI API'],
    image: 'assets/planet-2.webp',
  },
  {
    era: 'AI at Scale',
    code: 'E03',
    title: 'The Scale Engineer',
    period: '2026',
    summary:
      'A clever demo is easy. Making it hold up is the job. I built RAG search over thousands of real products, embedding pipelines that pay only for what changed, and queues that keep their promises under load.',
    skills: ['RAG', 'Vector search', 'BullMQ'],
    image: 'assets/planet-3.webp',
  },
  {
    era: "What's Next",
    code: 'E04',
    title: 'The Intelligence Layer',
    period: 'Now and beyond',
    summary:
      'AI is becoming the way people reach software, and I build the bridge: MCP servers that take a business inside ChatGPT and Claude. Next come agents that do not just answer, but act across every system they touch.',
    skills: ['MCP', 'AI agents', 'Integrations'],
    image: 'assets/planet-4.webp',
  },
];

export interface SkillCategory {
  /** The colour its region of the galaxy glows, red green blue from 0 to 1. */
  glow: [number, number, number];
  name: string;
  items: string[];
  /** Where each item's sun sits when you fly in, [x, y] from -1 to 1. */
  stars: [number, number][];
}

// To add a skill: add it to items, then add its star position. Its size comes from the missions that use it.
export const SKILL_CATEGORIES: SkillCategory[] = [
  {
    name: 'AI & RAG',
    glow: [0.62, 0.42, 1],
    items: ['RAG', 'MCP', 'Vector Search', 'Embeddings', 'OpenAI API', 'Google Gemini', 'Machine Learning'],
    stars: [[0, -0.8], [-0.62, -0.42], [0.62, -0.38], [-0.02, -0.06], [-0.8, 0.26], [0.8, 0.24], [0, 0.72]],
  },
  {
    name: 'Backend',
    glow: [1, 0.52, 0.22],
    items: ['Node.js', 'Express.js', 'REST APIs', 'WebSockets', 'BullMQ', 'Django', 'JWT', 'Zod'],
    stars: [[-0.85, -0.75], [-0.52, -0.35], [-0.22, -0.04], [0.28, 0.2], [0.08, 0.76], [0.78, 0.66], [0.82, -0.05], [0.4, -0.65]],
  },
  {
    name: 'Data & Search',
    glow: [0.2, 0.85, 0.8],
    items: ['MongoDB', 'Redis', 'Elasticsearch', 'OpenSearch', 'PostgreSQL', 'MySQL'],
    stars: [[-0.65, -0.7], [0.55, -0.75], [-0.25, -0.02], [0.4, 0.05], [-0.6, 0.66], [0.65, 0.66]],
  },
  {
    name: 'Cloud & DevOps',
    glow: [0.38, 0.62, 1],
    items: ['AWS', 'Docker', 'Jenkins', 'Airflow', 'Nginx', 'Grafana', 'Elastic APM', 'Git'],
    stars: [[-0.85, -0.45], [-0.32, -0.75], [0.28, -0.6], [0.82, -0.75], [0.62, 0], [0.02, 0.08], [-0.6, 0.4], [0.3, 0.68]],
  },
  {
    name: 'Integrations',
    glow: [1, 0.3, 0.42],
    items: ['Stripe', 'Razorpay', 'Twilio', 'Meta WABA', 'AWS SES', 'SendGrid', 'Gmail API', 'Zapier'],
    stars: [[-0.8, -0.6], [-0.3, -0.78], [0.25, -0.5], [0.8, -0.62], [0.72, 0.1], [0.3, 0.62], [-0.3, 0.3], [-0.82, 0.55]],
  },
  {
    name: 'Languages & CS',
    glow: [1, 0.8, 0.4],
    items: ['JavaScript', 'TypeScript', 'Python', 'C++', 'SQL', 'Data Structures', 'System Design', 'OOP'],
    stars: [[0, -0.78], [-0.7, -0.42], [0.7, -0.46], [-0.22, -0.05], [0.36, 0.05], [-0.72, 0.5], [0.05, 0.7], [0.76, 0.52]],
  },
];

export const DOSSIER = [
  {
    heading: 'Experience',
    lines: ['Backend Engineer, WeShare. February 2024 to present', 'RAG and MCP in production, a live travel platform, and three SaaS products'],
  },
  {
    heading: 'Education',
    lines: ['B.Tech in Computer Science Engineering, CGPA 8.1', 'University College of Engineering and Technology (BTU), Bikaner. 2019 to 2023'],
  },
  {
    heading: 'Key skills',
    lines: ['Node.js, TypeScript, Python and C++', 'RAG, MCP, vector search and embeddings', 'MongoDB, Redis, Elasticsearch, AWS, Docker and Jenkins'],
  },
  {
    heading: 'Highlights',
    lines: [
      'Put a travel catalogue inside ChatGPT and Claude with a production MCP server',
      'Built an email platform that scales out and fails over on its own',
      'Turned four global supplier feeds into one catalogue that AI can search',
    ],
  },
  {
    heading: 'Off duty',
    lines: ['On court for badminton every day, on the road for the long runs. 10K in under an hour, 5K in 28 minutes, and still optimising for latency.'],
  },
];
