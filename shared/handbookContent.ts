/**
 * Handbook section metadata and structure
 * Content will be loaded from the database
 */

export interface HandbookSectionMeta {
  slug: string;
  title: string;
  description: string;
  orderIndex: number;
  icon: string;
  estimatedReadTime: number;
}

export const HANDBOOK_SECTIONS: HandbookSectionMeta[] = [
  {
    slug: "welcome",
    title: "Welcome to EzyHelpers",
    description: "A warm welcome and introduction to our mission-driven team",
    orderIndex: 1,
    icon: "👋",
    estimatedReadTime: 15,
  },
  {
    slug: "vision-mission",
    title: "Our Vision, Mission & Core Values",
    description: "Understanding what drives us and our core principles",
    orderIndex: 2,
    icon: "🎯",
    estimatedReadTime: 10,
  },
  {
    slug: "services",
    title: "Understanding Our Services",
    description: "Complete overview of all services we offer",
    orderIndex: 3,
    icon: "🛠️",
    estimatedReadTime: 20,
  },
  {
    slug: "structure",
    title: "Organizational Structure",
    description: "Company hierarchy and reporting lines",
    orderIndex: 4,
    icon: "🏢",
    estimatedReadTime: 12,
  },
  {
    slug: "policies",
    title: "Company Policies & Professional Conduct",
    description: "Rules, standards, and professional expectations",
    orderIndex: 5,
    icon: "📋",
    estimatedReadTime: 25,
  },
  {
    slug: "communication",
    title: "Communication Guidelines",
    description: "How to communicate effectively within the organization",
    orderIndex: 6,
    icon: "💬",
    estimatedReadTime: 15,
  },
  {
    slug: "escalations",
    title: "Escalations & Crisis Management",
    description: "When and how to escalate issues",
    orderIndex: 7,
    icon: "🚨",
    estimatedReadTime: 18,
  },
  {
    slug: "tools",
    title: "Tools & Systems",
    description: "Guides to company software and tools",
    orderIndex: 8,
    icon: "🔧",
    estimatedReadTime: 22,
  },
  {
    slug: "sops",
    title: "Department-Specific SOPs",
    description: "Step-by-step procedures by department",
    orderIndex: 9,
    icon: "📖",
    estimatedReadTime: 30,
  },
  {
    slug: "onboarding-journey",
    title: "Your Onboarding Journey",
    description: "90-day onboarding schedule and milestones",
    orderIndex: 10,
    icon: "🚀",
    estimatedReadTime: 12,
  },
  {
    slug: "faq",
    title: "Frequently Asked Questions",
    description: "Answers to common questions",
    orderIndex: 11,
    icon: "❓",
    estimatedReadTime: 20,
  },
  {
    slug: "acknowledgement",
    title: "Employee Acknowledgement",
    description: "Commitment form and agreement",
    orderIndex: 12,
    icon: "✅",
    estimatedReadTime: 5,
  },
];
