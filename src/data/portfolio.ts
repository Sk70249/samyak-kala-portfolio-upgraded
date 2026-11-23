import { CERTIFICATION_COUNT } from './certificates';

export const RESUME_URL = '/resume.pdf';

export interface StatBlock {
  value: string;
  label: string;
}

export interface ExperienceMetric {
  target: number;
  suffix: string;
  label: string;
}

export interface ExperienceItem {
  id: string;
  index: string;
  role: string;
  company: string;
  period: string;
  location: string;
  metrics: ExperienceMetric[];
  highlights: string[];
}

export interface SkillGroup {
  category: string;
  items: string[];
}

export const PROFILE = {
  name: 'Samyak Kala',
  monogram: 'SK',
  role: 'Software Developer',
  status: 'Open to roles',
  location: 'Indore, India',
  email: 'sam2452344@gmail.com',
  phone: '+91 XXXX-XXXXXX',
  heroSubline:
    'Software developer specialized in Salesforce, building scalable, reliable systems.',
  heroSmallLine:
    'Python, Apex, Lightning Web Components, JavaScript and integrations. 5+ years.',
  summary:
    'Software Developer specializing in Salesforce, with 5+ years of experience building scalable applications and enterprise integrations. Proficient in Apex, Lightning Web Components, JavaScript, TypeScript and Python, with strong experience in Flows, REST/SOAP APIs, automation, data migration and CI/CD. Automated repetitive processes by 50%, improving efficiency and data integrity for banking, insurance, healthcare, security and other domain clients. Salesforce Certified Platform Developer I and II, with hands-on Gen AI development experience.',
  socials: {
    linkedin: 'https://www.linkedin.com/in/samyak-kala-933a77169/',
    github: 'https://github.com/Sk70249',
    medium: 'https://samyakkala128.medium.com/',
  },
} as const;

export const NAV_ITEMS = [
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'writing', label: 'Blogs' },
  { id: 'skills', label: 'Skills' },
  { id: 'certificates', label: 'Certificates' },
  { id: 'contact', label: 'Contact' },
] as const;

export const ABOUT_STATS: StatBlock[] = [
  { value: '5+ years', label: 'Salesforce development' },
  { value: '50%', label: 'repetitive tasks automated' },
  { value: `${CERTIFICATION_COUNT}`, label: 'certifications' },
];

export const EXPERIENCE_ITEMS: ExperienceItem[] = [
  {
    id: 'tcs-it-analyst',
    index: '01',
    role: 'IT Analyst',
    company: 'Tata Consultancy Services',
    period: 'Mar 2026 to present',
    location: 'Remote / Indore',
    metrics: [
      { target: 45, suffix: '%', label: 'Agent productivity up' },
      { target: 40, suffix: '%', label: 'Recurring incidents down' },
      { target: 33, suffix: '%', label: 'Response time improved' },
    ],
    highlights: [
      'Email-to-Case routing for banking support: response time improved by 33%.',
      'Flows and Approval Processes for case lifecycle: manual intervention down 35%.',
      'LWC Service Console components for fact sheets: agent productivity up 45%.',
      'Assignment, escalation and Omni-Channel routing: case backlog down 30%.',
      'Profiles, Permission Sets and Copado CI/CD: deployment reliability up 35%.',
      'REST and SOAP integrations with Platform Events. Root cause analysis cut recurring production incidents by 40%.',
    ],
  },
  {
    id: 'accenture-se',
    index: '02',
    role: 'Software Engineer',
    company: 'Accenture',
    period: 'Nov 2023 to Feb 2026',
    location: 'Remote / Indore',
    metrics: [
      { target: 50, suffix: '%', label: 'Client workflows improved' },
      { target: 40, suffix: '%', label: 'Quote turnaround down' },
      { target: 3, suffix: '', label: 'Agentforce POCs built' },
    ],
    highlights: [
      'CPQ and Sales Cloud solutions with Apex, Python and LWC: client workflows improved by 50%.',
      'Built 3 Agentforce POCs: Quote and Pricing Assistant, Order Tracking Agent.',
      'Revenue Cloud/CPQ configuration: quote turnaround down 40%, pricing discrepancies down 30%.',
      'Batch and Queueable Apex for underwriting and renewals: efficiency up 25%.',
      'Reusable LWCs for policy selection and premium calculation: adoption up 35%.',
      'Logging and monitoring for integrations: production defects down 35%.',
    ],
  },
  {
    id: 'accenture-ase',
    index: '03',
    role: 'Associate Software Engineer',
    company: 'Accenture',
    period: 'Sep 2021 to Nov 2023',
    location: 'Remote / Bangalore',
    metrics: [
      { target: 98, suffix: '%', label: 'Issue resolution rate' },
      { target: 30, suffix: '%', label: 'Case handling efficiency up' },
      { target: 25, suffix: '%', label: 'Team efficiency up' },
    ],
    highlights: [
      'Sales/Service Cloud setup: team efficiency up 25%.',
      'Health Cloud for BCBS use cases: case handling efficiency up 30%.',
      'REST APIs and Named Credentials for healthcare data exchange.',
      'Flows and Process Builder: manual tasks down 30%. 98% issue resolution rate.',
    ],
  },
];

export const EDUCATION = {
  degree: 'B.Tech Computer Science Engineering',
  institution: 'RGPV / Acropolis Technical Campus',
  location: 'Indore',
  period: '2017 to 2021',
  grade: 'CGPA 8.27',
} as const;

export const SKILL_GROUPS: SkillGroup[] = [
  {
    category: 'Languages',
    items: [
      'Apex',
      'JavaScript (ES6+)',
      'TypeScript',
      'Python',
      'Java',
      'HTML',
      'CSS3',
      'SOQL',
      'SOSL',
      'MySQL',
    ],
  },
  {
    category: 'Salesforce',
    items: [
      'Lightning Web Components',
      'Sales Cloud',
      'Service Cloud',
      'Revenue Cloud / CPQ',
      'Health Cloud',
      'Experience Cloud',
      'Flows',
      'Async Apex',
      'Platform Events',
      'Agentforce',
      'Lightning Design System',
    ],
  },
  {
    category: 'Integration',
    items: [
      'REST APIs',
      'SOAP APIs',
      'Bulk API',
      'Named Credentials',
      'API-first architecture',
    ],
  },
  {
    category: 'Tools',
    items: [
      'Salesforce DX',
      'Git',
      'GitHub',
      'GitLab',
      'Copado',
      'Jenkins',
      'JIRA',
      'Jest',
      'Webpack',
      'Node.js',
    ],
  },
];

export const ALL_SKILLS_FLAT = SKILL_GROUPS.flatMap((group) => group.items);
