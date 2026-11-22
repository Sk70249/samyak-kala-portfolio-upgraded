export interface BlogPost {
  id: string;
  title: string;
  url: string;
  date?: string;
  excerpt?: string;
  tags?: string[];
  readTime?: string;
}

export const MEDIUM_PROFILE_URL = 'https://samyakkala128.medium.com/';

export const BLOG_POSTS: BlogPost[] = [
  {
    id: 'non-linear-regression-analysis',
    title: 'Non-Linear Regression Analysis', // TODO: confirm title
    url: 'https://medium.com/analytics-vidhya/non-linear-regression-analysis-e150447ac1a3',
  },
  {
    id: 'language-models-unsupervised-multitask-learners',
    title: 'Language Models Are Unsupervised Multitask Learners', // TODO: confirm title
    url: 'https://samyakkala128.medium.com/language-models-are-unsupervised-multitask-learners-e82c5b671544',
  },
  {
    id: 'traffic-signs-recognition-cnn',
    title: 'Traffic Signs Recognition CNN', // TODO: confirm title
    url: 'https://medium.com/swlh/traffic-signs-recognition-cnn-ebaa0d18f6ad',
  },
];
