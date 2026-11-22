export type BookShelf = 'Salesforce' | 'AI and Data';
export type CertificateShelf = BookShelf | 'recognition';
export type CertificateDisplay = 'book' | 'cabinet';

export interface CertificateItem {
  id: string;
  title: string;
  issuer: string;
  shelf: CertificateShelf;
  display: CertificateDisplay;
  image?: string;
  year?: string;
  verifyUrl?: string;
  description?: string;
}

export const BOOK_SHELVES: BookShelf[] = ['Salesforce', 'AI and Data'];

export const CERTIFICATE_SHELVES: CertificateShelf[] = [
  'Salesforce',
  'AI and Data',
  'recognition',
];

export const CERTIFICATES: CertificateItem[] = [
  // Shelf 1: Salesforce
  {
    id: 'salesforce-platform-developer-1',
    title: 'Platform Developer I',
    issuer: 'Salesforce',
    shelf: 'Salesforce',
    display: 'book',
    image: '/certificates/salesforce-platform-developer-1.svg',
    year: '2025',
    description:
      'Core programmatic development on the Salesforce platform across Apex, Visualforce, and Lightning Web Components.',
  },
  {
    id: 'salesforce-platform-developer-2',
    title: 'Platform Developer II',
    issuer: 'Salesforce',
    shelf: 'Salesforce',
    display: 'book',
    image: '/certificates/salesforce-platform-developer-2.svg',
    year: '2026',
    description:
      'Advanced programmatic architecture, asynchronous patterns, complex integrations, and performance optimization.',
  },
  {
    id: 'salesforce-javascript-developer',
    title: 'JavaScript Developer',
    issuer: 'Salesforce',
    shelf: 'Salesforce',
    display: 'book',
    image: '/certificates/salesforce-javascript-developer.svg',
    year: '2026',
    description:
      'Modern ES6+ JavaScript engineering and Lightning Web Components architecture.',
  },
  {
    id: 'salesforce-agentforce-specialist',
    title: 'Agentforce Specialist',
    issuer: 'Salesforce',
    shelf: 'Salesforce',
    display: 'book',
    image: '/certificates/salesforce-agentforce-specialist.svg',
    year: '2025',
    description:
      'Designing and configuring autonomous Agentforce agents, prompt workflows, and grounded enterprise actions.',
  },
  {
    id: 'salesforce-administrator',
    title: 'Administrator',
    issuer: 'Salesforce',
    shelf: 'Salesforce',
    display: 'book',
    description:
      'Platform security, data modeling, Flows, and enterprise Salesforce org administration.',
  },
  {
    id: 'salesforce-health-cloud-accredited-professional',
    title: 'Health Cloud Accredited Professional',
    issuer: 'Salesforce',
    shelf: 'Salesforce',
    display: 'book',
    image: '/certificates/salesforce-health-cloud-accredited-professional.svg',
    year: '2022',
    description:
      'Healthcare payer and provider data models, care management workflows, and Agentforce Health solutions.',
  },

  // Shelf 2: AI and Data
  {
    id: 'claude-certified-associate',
    title: 'Claude Certified Associate (Foundations)',
    issuer: 'Claude',
    shelf: 'AI and Data',
    display: 'book',
    image: '/certificates/claude-certified-associate.jpg',
    year: '2026',
    verifyUrl:
      'https://www.credly.com/badges/230f07f6-e281-4c2c-ac3c-8f46c7220b7a',
    description:
      'Foundational competencies in working effectively and safely with Claude models.',
  },
  {
    id: 'claude-certified-developer',
    title: 'Claude Certified Developer (Foundations)',
    issuer: 'Claude',
    shelf: 'AI and Data',
    display: 'book',
    description:
      'Foundational application engineering and structured integration patterns with Claude.',
  },
  {
    id: 'ibm-ai-engineering',
    title: 'IBM AI Engineering Professional Specialization',
    issuer: 'IBM',
    shelf: 'AI and Data',
    display: 'book',
    description:
      'Machine learning, deep learning architectures, and neural networks specialization via Coursera.',
  },
  {
    id: 'python-for-data-science-nptel',
    title: 'Python for Data Science',
    issuer: 'NPTEL',
    shelf: 'AI and Data',
    display: 'book',
    description:
      'Scientific Python, data analysis workflows, and applied statistical modeling.',
  },

  // Cabinet: Recognition
  {
    id: 'kaggle-bronze-medal',
    title: 'Twitter Sentiment Extraction',
    issuer: 'Kaggle Competition',
    shelf: 'recognition',
    display: 'cabinet',
    description:
      'Bronze Medal, ranked 149th of 2,200+ competitors. NLP and sentiment extraction.',
  },
  {
    id: 'guinness-world-record-participation',
    title: 'Participation Certificate',
    issuer: 'Guinness World Records',
    shelf: 'recognition',
    display: 'cabinet',
    description:
      'Largest online photo album of people displaying a digital certificate.',
  },
];

// Counts only certifications (books), excluding recognitions in the cabinet
export const CERTIFICATION_COUNT = CERTIFICATES.filter(
  (item) => item.display === 'book'
).length;

export const RECOGNITION_COUNT = CERTIFICATES.filter(
  (item) => item.display === 'cabinet'
).length;
