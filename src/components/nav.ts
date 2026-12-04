export interface NavItem {
  id: string;
  to: string;
  label: string;
  icon: string;
  step: string;
  blurb: string;
}

export const PILLARS: NavItem[] = [
  { id: 'discover', to: '/discover', label: 'Discover', icon: 'compass', step: '01', blurb: 'Where should I start?' },
  { id: 'roadmap', to: '/roadmap', label: 'Roadmap', icon: 'map', step: '02', blurb: "What's next?" },
  { id: 'learn', to: '/learn', label: 'Learn & Upskill', icon: 'book', step: '03', blurb: 'What should I learn?' },
  { id: 'build', to: '/build', label: 'Build & Showcase', icon: 'layers', step: '04', blurb: 'What can I create?' },
  { id: 'opportunities', to: '/opportunities', label: 'Opportunities', icon: 'trophy', step: '05', blurb: 'Where can I participate?' },
  { id: 'identity', to: '/identity', label: 'Professional Identity', icon: 'user', step: '06', blurb: 'How do I present myself?' },
  { id: 'jobs', to: '/jobs', label: 'Internships & Jobs', icon: 'briefcase', step: '07', blurb: 'How do I get selected?' },
  { id: 'agent', to: '/agent', label: 'AI Career Agent', icon: 'bot', step: '08', blurb: 'Make everything connected.' },
];

export const PAGE_TITLES: Record<string, string> = {
  '/': 'Overview',
  '/discover': 'Discover',
  '/roadmap': 'Roadmap',
  '/learn': 'Learn & Upskill',
  '/build': 'Build & Showcase',
  '/opportunities': 'Opportunities',
  '/identity': 'Professional Identity',
  '/resume': 'Resume',
  '/jobs': 'Internships & Jobs',
  '/agent': 'AI Career Agent',
  '/mentor': 'Mentor Console',
  '/admin': 'Administration',
};
