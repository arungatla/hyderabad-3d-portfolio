export type ThemeMode = 'day' | 'night';

export type SectionId = 'about' | 'experience' | 'stack' | 'work' | 'contact';

export type LandmarkId =
  | 'charminar'
  | 'secretariat'
  | 'buddha'
  | 'golconda'
  | 'birlamandir'
  | 'qutbshahi'
  | 'chowmahalla'
  | 'falaknuma'
  | 'salarjung'
  | 'meccamasjid'
  | 'cybertowers'
  | 'rgia';

export interface HistoricLandmark {
  id: LandmarkId;
  shortName: string;
  name: string;
  area: string;
  era: string;
  coordinates: string;
  story: string;
  position: [number, number, number];
  /** Offset from landmark position to camera */
  cameraOffset: [number, number, number];
  /** Offset from landmark position to orbit target (keeps monument centered clear of drawer) */
  targetOffset: [number, number, number];
  pinHeight: number;
  section: SectionId;
  projectId?: string;
  featuredInRail?: boolean;
}

export interface ProjectItem {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  category: 'Interactive Game' | 'Full Stack & AI' | 'Cloud & Systems' | 'DevOps & Web';
  year: string;
  role: string;
  landmarkId: LandmarkId;
  summary: string;
  architecture: string;
  highlights: string[];
  stack: string[];
  liveUrl: string;
  repoUrl: string;
}

export interface SkillItem {
  name: string;
  group: 'Frontend' | 'Backend' | 'AI & Data' | 'Cloud';
  note: string;
}

export interface ExperienceItem {
  period: string;
  duration: string;
  role: string;
  company: string;
  points: string[];
}

export const PROFILE = {
  name: 'Arun Gatla',
  monogram: 'AG',
  role: 'Full Stack & AI Engineer',
  location: 'Hyderabad, India',
  availability: 'Open to new opportunities',
  headline: 'Engineering scalable web & AI systems.',
  bio: "I'm a Full Stack & AI Engineer at Evernorth, building scalable, high-performance web and AI-powered applications with React, Angular, Node.js, Python, Go, and Rust. Previously at Chubb and Accenture.",
  email: 'gatlaarun111@gmail.com',
  websiteUrl: 'https://arungatla.xyz',
  portfolioUrl: 'https://portfolio.arungatla.xyz',
  resumeUrl: 'https://portfolio.arungatla.xyz/Arun%20Gatla%20Resume%20Updated-12.pdf',
  stats: [
    { value: '5+', label: 'Years' },
    { value: '3', label: 'Companies' },
    { value: '18+', label: 'Technologies' },
  ],
  socials: [
    { label: 'arungatla.xyz', url: 'https://arungatla.xyz' },
    { label: 'GitHub', url: 'https://github.com/arungatla' },
    { label: 'LinkedIn', url: 'https://linkedin.com/in/arungatla' },
    { label: 'X / Twitter', url: 'https://x.com/iamarungatla' },
  ],
};

export const EXPERIENCE: ExperienceItem[] = [
  {
    period: 'May 2026 — Present',
    duration: 'Current',
    role: 'Full Stack & AI Engineer',
    company: 'Evernorth',
    points: [
      'Building scalable full-stack and AI-powered applications with React, Angular, Node.js, and Python.',
      'Developing backend services and RESTful APIs with Python, Go, Rust, and Node.js.',
      'Engineering responsive, accessible user experiences and integrating AI capabilities into enterprise solutions.',
    ],
  },
  {
    period: 'Mar 2025 — May 2026',
    duration: '1 yr 2 mos',
    role: 'Software Engineer',
    company: 'Chubb',
    points: [
      'Developed secure full-stack applications using Angular, React.js, Python, and Node.js.',
      'Implemented RESTful APIs and AWS workflows across EC2, S3, and Lambda.',
      'Collaborated with architects and product owners in Agile delivery while optimizing API latency.',
    ],
  },
  {
    period: 'Oct 2021 — Feb 2025',
    duration: '3.5 yrs',
    role: 'Software Engineer',
    company: 'Accenture',
    points: [
      'Built scalable applications with Angular, React.js, Node.js, Flask, and FastAPI.',
      'Optimized backend queries, deployed production systems on AWS EC2 & S3, and refactored legacy modules.',
    ],
  },
];

export const EDUCATION = {
  period: '2017 — 2021',
  degree: 'B.Tech — Computer Science & Engineering',
  school: 'MLR Institute of Technology',
  detail: 'CGPA 7.9 / 10 · AWS Certified Cloud Practitioner',
};

export const SKILLS: SkillItem[] = [
  { name: 'React', group: 'Frontend', note: 'Accessible, component-driven web interfaces and SPAs.' },
  { name: 'Angular', group: 'Frontend', note: 'Enterprise full-stack platforms at Evernorth, Chubb & Accenture.' },
  { name: 'Next.js', group: 'Frontend', note: 'Server-rendered and static production web applications.' },
  { name: 'TypeScript', group: 'Frontend', note: 'Strict end-to-end type safety across UI, APIs & WebGL.' },
  { name: 'Tailwind CSS', group: 'Frontend', note: 'Design systems, responsive layouts & adaptive theming.' },
  { name: 'Node.js', group: 'Backend', note: 'High-throughput REST APIs and full-stack JS runtimes.' },
  { name: 'Python', group: 'Backend', note: 'Backend APIs, AI pipelines, automation & data services.' },
  { name: 'Go', group: 'Backend', note: 'Concurrent microservices and low-latency REST APIs.' },
  { name: 'Rust', group: 'Backend', note: 'Memory-safe, high-performance backend modules.' },
  { name: 'Flask', group: 'Backend', note: 'Lightweight Python web services and API backends.' },
  { name: 'FastAPI', group: 'Backend', note: 'Async typed Python APIs with OpenAPI schemas.' },
  { name: 'GraphQL', group: 'Backend', note: 'Strongly typed query layers over distributed services.' },
  { name: 'AI Engineering', group: 'AI & Data', note: 'Enterprise AI workflows, LLM integration & intelligent UX.' },
  { name: 'MySQL', group: 'AI & Data', note: 'Relational schema design and query optimization.' },
  { name: 'Redis', group: 'AI & Data', note: 'Low-latency caching layers and API rate limiting.' },
  { name: 'Databricks', group: 'AI & Data', note: 'Analytical data pipelines and unified lakehouse work.' },
  { name: 'AWS', group: 'Cloud', note: 'AWS Certified Cloud Practitioner · EC2, S3 & Lambda.' },
  { name: 'Git', group: 'Cloud', note: 'Clean release workflows, reviews & CI/CD automation.' },
];

export const PROJECTS: ProjectItem[] = [
  {
    id: 'saanp-ka-das',
    index: '01',
    title: 'Saanp Ka Das',
    subtitle: '3D-Style Monsoon Garden Snake Game',
    category: 'Interactive Game',
    year: '2026',
    role: 'Creator & Frontend Engineer',
    landmarkId: 'qutbshahi',
    summary:
      'Featured directly on portfolio.arungatla.xyz: a playful 3D-style Snake game set in a rain-wet monsoon garden. Pick ripe mangoes, grow your garden snake, and keep clear of the hedge.',
    architecture:
      'Built on HTML5 Canvas + JavaScript with keyboard (Arrow/WASD) and responsive mobile touch controls plus local high-score persistence.',
    highlights: [
      'Playable directly on portfolio.arungatla.xyz',
      'Keyboard + responsive mobile touch steering',
      'LocalStorage high-score persistence with zero dependencies',
    ],
    stack: ['Canvas', 'JavaScript', 'Responsive UI', 'LocalStorage'],
    liveUrl: 'https://portfolio.arungatla.xyz/projects/saanp-ka-das/index.html',
    repoUrl: 'https://github.com/arungatla',
  },
  {
    id: 'imaginate',
    index: '02',
    title: 'Imaginate',
    subtitle: 'AI Image Transformation Studio',
    category: 'Full Stack & AI',
    year: '2025',
    role: 'Full Stack Engineer',
    landmarkId: 'chowmahalla',
    summary:
      'Full-stack AI creative SaaS workspace supporting intelligent image restoration, generative fill, background removal, and visual transforms.',
    architecture:
      'Type-safe React / Next.js application integrating cloud media transformation pipelines, gallery views, and modular server actions.',
    highlights: [
      'End-to-end TypeScript architecture from previews to API routes',
      'Responsive editing workflow deployed on Vercel',
      'Modular component system for high-resolution image ops',
    ],
    stack: ['TypeScript', 'Next.js', 'React', 'AI APIs', 'Tailwind'],
    liveUrl: 'https://imaginate-tau.vercel.app',
    repoUrl: 'https://github.com/arungatla/imaginate',
  },
  {
    id: 'storeit',
    index: '03',
    title: 'StoreIt',
    subtitle: 'Cloud File Storage & Sharing Drive',
    category: 'Full Stack & AI',
    year: '2025',
    role: 'Full Stack Engineer',
    landmarkId: 'falaknuma',
    summary:
      'Modern cloud storage workspace featuring instant file uploads, categorized media filtering, secure link sharing, and quota analytics.',
    architecture:
      'Strict TypeScript models across folder indexing, global search, drag-and-drop uploads, and cloud-backed object storage.',
    highlights: [
      'Categorized views for Documents, Images, Media & Shared files',
      'Instant search and link-sharing controls',
      'Clean TypeScript upload and preview flows',
    ],
    stack: ['TypeScript', 'React', 'Next.js', 'Cloud Storage', 'Tailwind'],
    liveUrl: 'https://storeit-pink.vercel.app',
    repoUrl: 'https://github.com/arungatla/storeit',
  },
  {
    id: 'rate-limitter',
    index: '04',
    title: 'Rate Limiter',
    subtitle: 'API Throttling & Traffic Explorer',
    category: 'Cloud & Systems',
    year: '2025',
    role: 'Systems & Backend Engineer',
    landmarkId: 'salarjung',
    summary:
      'Interactive system-design workbench demonstrating API rate-limiting behavior, burst handling, and request window visualization.',
    architecture:
      'Focused on low-latency backend traffic protection, token/sliding-window throttling concepts, and visual request feedback.',
    highlights: [
      'Visualizes real-time allow/deny decisions under traffic bursts',
      'Illustrates scalable production API throttling patterns',
      'Live interactive reference deployed on Vercel',
    ],
    stack: ['JavaScript', 'System Design', 'API Architecture'],
    liveUrl: 'https://rate-limitter-self.vercel.app',
    repoUrl: 'https://github.com/arungatla/rate-limitter',
  },
  {
    id: 'memory-loop',
    index: '05',
    title: 'Memory Loop',
    subtitle: 'Pattern Recall & Timing Game',
    category: 'Interactive Game',
    year: '2024',
    role: 'Creator & Developer',
    landmarkId: 'meccamasjid',
    summary:
      'Fast-paced interactive browser experience challenging pattern recall and timing loops with tactile feedback and escalating levels.',
    architecture:
      'Lightweight JavaScript event loop with deterministic state transitions and responsive cross-device controls.',
    highlights: [
      'Smooth round progression with zero framework overhead',
      'Responsive controls deployed on Vercel',
      'Clean modular state machine architecture',
    ],
    stack: ['JavaScript', 'DOM Animation', 'State Machines'],
    liveUrl: 'https://memory-loop.vercel.app',
    repoUrl: 'https://github.com/arungatla/memory-loop',
  },
  {
    id: 'cloud-devops-platform',
    index: '06',
    title: 'K8s & Cloud Ops',
    subtitle: 'Kubernetes, CI/CD & Portfolio Platform',
    category: 'DevOps & Web',
    year: '2025',
    role: 'Full Stack & Cloud Engineer',
    landmarkId: 'cybertowers',
    summary:
      'Production cloud engineering work spanning Kubernetes manifests, automated CI/CD pipelines, and the Next.js platform powering arungatla.xyz.',
    architecture:
      'Declarative container orchestration, automated build/deploy workflows, AWS EC2/S3/Lambda, and SSR Next.js.',
    highlights: [
      'Containerized service deployments and Kubernetes work',
      'Automated DevOps CI/CD pipeline templates',
      'Powering portfolio.arungatla.xyz & arungatla.xyz',
    ],
    stack: ['Kubernetes', 'AWS', 'DevOps CI/CD', 'Go / Python', 'Next.js'],
    liveUrl: 'https://portfolio.arungatla.xyz',
    repoUrl: 'https://github.com/arungatla/kubernetes-work',
  },
];

export const LANDMARKS: HistoricLandmark[] = [
  {
    id: 'charminar',
    shortName: 'Charminar',
    name: 'Charminar',
    area: 'Old City · Laad Bazaar',
    era: '1591 CE · Qutb Shahi',
    coordinates: '17.3616° N, 78.4747° E',
    story:
      'Raised in 1591 CE by Sultan Muhammad Quli Qutb Shah at the heart of historic trade routes — four pointed limestone arches rising beneath four fluted minarets.',
    position: [1.2, 0, 16.8],
    cameraOffset: [-8.6, 5.8, 12.2],
    targetOffset: [1.9, 2.3, 0],
    pinHeight: 5.35,
    section: 'about',
    featuredInRail: true,
  },
  {
    id: 'secretariat',
    shortName: 'Secretariat',
    name: 'Dr. B.R. Ambedkar Secretariat',
    area: 'NTR Marg · Hussain Sagar South',
    era: '2023 CE · Deccani Civic Landmark',
    coordinates: '17.4106° N, 78.4694° E',
    story:
      'Monumental white-sandstone and marble civic complex facing Hussain Sagar Lake, uniting Deccani arches, corner chhatris, twin wing domes, and a towering central dome.',
    position: [0.8, 0, 4.45],
    cameraOffset: [-5.4, 6.4, -11.4],
    targetOffset: [-1.5, 1.8, 0],
    pinHeight: 4.55,
    section: 'experience',
    featuredInRail: true,
  },
  {
    id: 'buddha',
    shortName: 'Hussain Sagar',
    name: 'Hussain Sagar & Buddha Statue',
    area: 'Tank Bund · Necklace Road',
    era: '1563 CE / 1992 CE',
    coordinates: '17.4239° N, 78.4738° E',
    story:
      'Built in 1563 CE linking Hyderabad and Secunderabad. Its heart-shaped waters surround Gibraltar Rock and the 18-metre monolithic granite Buddha Statue.',
    position: [0, 0, -6.5],
    cameraOffset: [7.8, 6.0, 13.4],
    targetOffset: [1.7, 1.5, 0],
    pinHeight: 4.18,
    section: 'stack',
    featuredInRail: true,
  },
  {
    id: 'golconda',
    shortName: 'Golconda Fort',
    name: 'Golconda Fort',
    area: 'Western Deccan Ridge',
    era: '12th–17th Century',
    coordinates: '17.3833° N, 78.4011° E',
    story:
      'Rising 120 metres across sculpted Deccan granite boulders, encircled by crenellated bastions, the Bala Hissar acoustic gateway, and the summit Baradari pavilion.',
    position: [-19.2, 0, 15.0],
    cameraOffset: [8.6, 6.8, 11.8],
    targetOffset: [2.2, 2.0, 0],
    pinHeight: 4.35,
    section: 'experience',
    featuredInRail: true,
  },
  {
    id: 'qutbshahi',
    shortName: 'Qutb Shahi',
    name: 'Qutb Shahi Tombs',
    area: 'Ibrahim Bagh Gardens',
    era: '1543–1672 CE',
    coordinates: '17.3949° N, 78.3968° E',
    story:
      'Persian-Deccani domed mausoleums framed by symmetrical charbagh lawns, stone walkways, and cypress trees north of Golconda Fort.',
    position: [-19.5, 0, 2.2],
    cameraOffset: [6.4, 4.6, 8.6],
    targetOffset: [1.2, 1.4, 0],
    pinHeight: 4.1,
    section: 'work',
    projectId: 'saanp-ka-das',
  },
  {
    id: 'chowmahalla',
    shortName: 'Chowmahalla',
    name: 'Chowmahalla Palace',
    area: 'Motigalli · Old City',
    era: '1750–1869 CE · Asaf Jahi',
    coordinates: '17.3578° N, 78.4717° E',
    story:
      'Royal seat of the Nizams arranged around the Khilwat Mubarak Durbar Hall, clock tower crest, colonnaded wings, and turquoise reflection court.',
    position: [-5.1, 0, 20.3],
    cameraOffset: [-4.8, 4.5, 8.8],
    targetOffset: [1.2, 1.1, 0],
    pinHeight: 3.5,
    section: 'work',
    projectId: 'imaginate',
  },
  {
    id: 'falaknuma',
    shortName: 'Falaknuma',
    name: 'Taj Falaknuma Palace',
    area: 'Falaknuma Hillock',
    era: '1893 CE · Mirror of the Sky',
    coordinates: '17.3313° N, 78.4673° E',
    story:
      'Scorpion-shaped Italian marble hilltop palace commanding views across Old Hyderabad with grand portico steps and twin colonnaded wings.',
    position: [2.4, 0, 24.8],
    cameraOffset: [5.8, 4.8, 9.2],
    targetOffset: [1.2, 1.4, 0],
    pinHeight: 3.9,
    section: 'work',
    projectId: 'storeit',
  },
  {
    id: 'salarjung',
    shortName: 'Salar Jung',
    name: 'Salar Jung Museum',
    area: 'Dar-ul-Shifa · Musi South Bank',
    era: '1951 CE Heritage Collection',
    coordinates: '17.3714° N, 78.4804° E',
    story:
      'Riverside heritage museum along the southern bank of the Musi River with a crescent colonnade and central portico dome.',
    position: [14.6, 0, 18.2],
    cameraOffset: [-4.6, 4.8, -9.2],
    targetOffset: [-1.1, 1.2, 0],
    pinHeight: 3.1,
    section: 'work',
    projectId: 'rate-limitter',
  },
  {
    id: 'meccamasjid',
    shortName: 'Mecca Masjid',
    name: 'Mecca Masjid',
    area: 'Charminar Precinct',
    era: '1614–1693 CE',
    coordinates: '17.3604° N, 78.4736° E',
    story:
      'Monumental granite prayer hall featuring three towering arches, twin flanking minarets, and a wide courtyard ablution pool.',
    position: [7.2, 0, 18.8],
    cameraOffset: [4.2, 4.4, 9.0],
    targetOffset: [1.2, 1.3, 0],
    pinHeight: 4.1,
    section: 'work',
    projectId: 'memory-loop',
  },
  {
    id: 'cybertowers',
    shortName: 'Cyber Towers',
    name: 'Taramati & Cyber Towers',
    area: 'HITEC City · West Corridor',
    era: '17th C. Pavilion / 1998 Hub',
    coordinates: '17.4504° N, 78.3812° E',
    story:
      'Where the historic Taramati Baradari pavilion meets Cyber Towers and the sweeping Durgam Cheruvu cable-stayed skybridge.',
    position: [-20.5, 0, -10.8],
    cameraOffset: [10.6, 7.6, 11.4],
    targetOffset: [3.2, 1.9, -2.2],
    pinHeight: 4.55,
    section: 'work',
    projectId: 'cloud-devops-platform',
    featuredInRail: true,
  },
  {
    id: 'rgia',
    shortName: 'RGIA Airport',
    name: 'Rajiv Gandhi International Airport',
    area: 'Shamshabad · South Corridor',
    era: '2008 CE · Gateway to Hyderabad',
    coordinates: '17.2403° N, 78.4294° E',
    story:
      'Hyderabad’s greenfield aviation hub in Shamshabad — crowned by a sweeping wing-inspired tensile roof terminal, flared ATC control tower, parallel taxiways, and Runway 09L / 27R.',
    position: [19.5, 0, 35.0],
    cameraOffset: [-14.0, 11.5, 19.5],
    targetOffset: [2.2, 1.4, 0.8],
    pinHeight: 5.15,
    section: 'experience',
    featuredInRail: true,
  },
  {
    id: 'birlamandir',
    shortName: 'Birla Mandir',
    name: 'Birla Mandir',
    area: 'Naubat Pahad Hillock',
    era: '1976 CE · White Marble',
    coordinates: '17.4062° N, 78.4691° E',
    story:
      'Carved from 2,000 tons of white Rajasthani marble atop Naubat Pahad granite crags, overlooking Hussain Sagar and the city skyline.',
    position: [-9.2, 0, 2.8],
    cameraOffset: [6.8, 5.4, 9.8],
    targetOffset: [1.5, 2.0, 0],
    pinHeight: 4.45,
    section: 'contact',
    featuredInRail: true,
  },
];

export const OVERVIEW_CAMERA = {
  position: [-14.5, 13.8, 39.5] as [number, number, number],
  target: [-1.2, 3.0, 6.5] as [number, number, number],
};

export const AERIAL_CAMERA = {
  position: [2.0, 41.0, 52.0] as [number, number, number],
  target: [1.5, 0.4, 11.5] as [number, number, number],
};
