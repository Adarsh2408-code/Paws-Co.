export type LearningCourse = {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  rating: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  durationLabel: string;
  enrolledLabel: string;
  instructor: string;
  skills: string[];
  lessons: Array<{ id: string; title: string; duration: string }>;
};

export const learningCategories = [
  "General",
  "Design",
  "Print",
  "Business",
  "Marketing",
  "Development",
  "Technology",
  "Data Science",
  "AI & Machine Learning",
  "Finance",
  "Photography",
  "Health & Fitness",
  "Language",
  "Music",
];

export const learningCourses: LearningCourse[] = [
  {
    id: "f1",
    title: "Architecting Visual Identities",
    subtitle: "Master the art of creating enduring brands...",
    category: "Design",
    rating: "4.9",
    level: "Intermediate",
    durationLabel: "18 hours",
    enrolledLabel: "24,340 learners",
    instructor: "Maya Thompson",
    skills: ["Brand Strategy", "Visual Identity", "Creative Direction"],
    lessons: [
      { id: "l1", title: "Brand Strategy Foundations", duration: "12 min" },
      { id: "l2", title: "Visual Systems and Rules", duration: "18 min" },
      { id: "l3", title: "Applied Brand Rollout", duration: "15 min" },
    ],
  },
  {
    id: "f2",
    title: "The Curator's Business Model",
    subtitle: "Monetizing editorial content...",
    category: "Business",
    rating: "4.8",
    level: "Beginner",
    durationLabel: "12 hours",
    enrolledLabel: "18,120 learners",
    instructor: "Daniel Reed",
    skills: ["Business Model", "Pricing", "Retention"],
    lessons: [
      { id: "l1", title: "Offer Design", duration: "10 min" },
      { id: "l2", title: "Pricing and Packaging", duration: "14 min" },
      { id: "l3", title: "Retention Playbook", duration: "11 min" },
    ],
  },
  {
    id: "f3",
    title: "Performance Marketing for Creators",
    subtitle: "Build measurable campaigns that convert.",
    category: "Marketing",
    rating: "4.7",
    level: "Advanced",
    durationLabel: "16 hours",
    enrolledLabel: "13,480 learners",
    instructor: "Nina Alvarez",
    skills: ["Performance Ads", "Attribution", "Analytics"],
    lessons: [
      { id: "l1", title: "Audience Segments", duration: "13 min" },
      { id: "l2", title: "Creative Testing", duration: "16 min" },
      { id: "l3", title: "Reporting Basics", duration: "9 min" },
    ],
  },
];

export const learningSpecializations = [
  { id: "s1", title: "Brand Designer Professional Certificate", courses: 5, duration: "4 months", level: "Beginner" },
  { id: "s2", title: "Creator Growth Specialization", courses: 4, duration: "3 months", level: "Intermediate" },
  { id: "s3", title: "Marketing Analytics for Teams", courses: 6, duration: "5 months", level: "Advanced" },
];

export const learningDegrees = [
  { id: "d1", title: "BSc in Digital Media Leadership", partner: "Sigma Institute", duration: "3 years" },
  { id: "d2", title: "MSc in Product Marketing Systems", partner: "Global Business School", duration: "2 years" },
];

export const learningHistory = [
  { id: "h1", title: "Advanced Typography", progress: 74, updatedAt: "Today" },
  { id: "h2", title: "Print Production", progress: 12, updatedAt: "Yesterday" },
  { id: "h3", title: "Marketing Fundamentals", progress: 41, updatedAt: "3 days ago" },
];

export const learningPlans = [
  { id: "p1", name: "General", price: "Free", benefits: "Limited courses per month" },
  { id: "p2", name: "Gold", price: "$19/mo", benefits: "Unlimited learning + creator tools" },
  { id: "p3", name: "Enterprise", price: "$99/mo", benefits: "Team seats + analytics + business learning suite" },
];

export const creatorDrafts = [
  { id: "d1", title: "Intro to Packaging Systems", status: "Draft", lessons: 4 },
  { id: "d2", title: "Pricing for Agencies", status: "Review", lessons: 6 },
];
