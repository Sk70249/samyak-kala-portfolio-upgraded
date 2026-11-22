export interface ProjectLink {
  label: string;
  url: string;
}

export interface ProjectCardData {
  id: string;
  index: string;
  title: string;
  descriptor: string;
  problem: string;
  solution: string;
  impact: string;
  tech: string[];
  links: ProjectLink[];
}

export const PROJECTS: ProjectCardData[] = [
  {
    id: 'integration-retry-dlq',
    index: '01',
    title: 'Integration Retry and Dead Letter Queue',
    descriptor:
      'A fault-tolerant retry framework for Salesforce integrations',
    problem:
      'Failed REST and SOAP callouts were lost or needed manual reprocessing.',
    solution:
      'A reusable framework that captures failed callouts, retries them and reprocesses them, using Apex async patterns and Custom Metadata.',
    impact: 'Reliable, fault-tolerant integrations across all applications.',
    tech: ['Apex', 'Custom Metadata', 'REST', 'SOAP', 'Queueable'],
    links: [],
  },
  {
    id: 'my-portfolio',
    index: '02',
    title: 'My Portfolio',
    descriptor: 'A responsive portfolio with theming and smooth motion',
    problem: 'A clearer, faster way to present my work to visitors.',
    solution:
      'Built with React, TypeScript and Tailwind CSS, with a dark/light theme toggle, smooth animations and improved navigation.',
    impact: 'Visitor engagement up 40%.',
    tech: ['React', 'TypeScript', 'Tailwind CSS'],
    links: [
      {
        label: 'Live site',
        url: 'https://samyak-kala-portfolio.vercel.app/',
      },
    ],
  },
  {
    id: 'wind-energy-forecast',
    index: '03',
    title: 'Wind Energy Analysis and Forecast',
    descriptor: 'LSTM forecasting for wind turbine power generation',
    problem:
      'Predicting turbine power output to support renewable energy planning.',
    solution:
      'A deep learning model using LSTM networks to forecast power generation.',
    impact: '96% accuracy on energy output predictions.',
    tech: ['Python', 'LSTM', 'Deep Learning'],
    links: [
      {
        label: 'GitHub',
        url: 'https://github.com/Sk70249/Wind-Energy-Analysis-and-Forecast-using-Deep-Learning-LSTM',
      },
      {
        label: 'Write-up',
        url: 'https://sk70249.github.io/Wind-Energy-Analysis-and-Forecast-using-Deep-Learning-LSTM',
      },
    ],
  },
  {
    id: 'musicgen',
    index: '04',
    title: 'MusicGEN',
    descriptor: 'AI music generation with recurrent neural networks',
    problem: 'Automating the composition of varied music tracks.',
    solution:
      'An AI-powered generation tool using RNNs trained on a dataset of audio files.',
    impact: 'Trained on 5,000+ audio files.',
    tech: ['Python', 'RNN', 'Audio'],
    links: [],
  },
];
