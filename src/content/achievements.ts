import { COPY } from "@/content/copy";
import { LINKS } from "@/content/links";

export interface AchievementCard {
  id: string;
  category: "Hackathon" | "Volunteer" | "Certification" | "Badge";
  title: string;
  issuer: string;
  year?: string;
  contribution: string;
  proofUrl?: string;
}

export interface BadgeCard {
  id: string;
  issuer: string;
  date: string;
  title: string;
  logo: string;
  tags: string[];
  url: string;
}

export interface CertificationCard {
  id: string;
  title: string;
  issuer: string;
  url: string;
}

export const ACHIEVEMENTS_HEADING = COPY.headings.achievements;
export const CERTIFICATIONS_HEADING = COPY.headings.certifications;

export const ACHIEVEMENTS: AchievementCard[] = [
  {
    id: "sih",
    category: "Hackathon",
    title: "Smart India Hackathon",
    issuer: "Digital University Kerala",
    contribution: "Collaborated with the team from planning to implementation.",
  },
  {
    id: "quantumx-tinkerhub",
    category: "Hackathon",
    title: "QuantumX Foundation & TinkerHub",
    issuer: "QuantumX Foundation",
    contribution: "Participated in the collaborative community event.",
  },
  {
    id: "projectx-minerva",
    category: "Volunteer",
    title: "ProjectXMinerva — Vyuham '26",
    issuer: "Project Expo",
    year: "2026",
    contribution: "Volunteered in the ProjectXMinerva showcase.",
  },
];

export const TOP_BADGES: BadgeCard[] = [
  {
    id: "ibm-ai-ml-graduate",
    issuer: "IBM",
    date: "Jun 2026",
    title: "Artificial Intelligence & Machine Learning Graduate",
    logo: "/images/badges/badge-ibm.png",
    tags: ["Algorithms", "Machine Learning", "NLP"],
    url: LINKS.credly,
  },
  {
    id: "google-advanced-data-analytics",
    issuer: "Google",
    date: "Feb 2026",
    title: "Google Advanced Data Analytics Professional Certificate",
    logo: "/images/badges/badge-google-advanced.png",
    tags: ["Applied ML", "Data Cleansing", "Statistical Modelling"],
    url: LINKS.credly,
  },
  {
    id: "google-data-analytics",
    issuer: "Google",
    date: "Apr 2026",
    title: "Google Data Analytics Professional Certificate",
    logo: "/images/badges/badge-google-data.png",
    tags: ["Data Analysis", "Data Visualisation", "Spreadsheets"],
    url: LINKS.credly,
  },
];

export const TOP_CERTIFICATIONS: CertificationCard[] = [
  {
    id: "ai-engineering-specialization",
    title: "AI Engineering Specialization",
    issuer: "Coursera",
    url: LINKS.certificationsDrive,
  },
  {
    id: "google-advanced-data-analytics-cert",
    title: "Advanced Data Analytics",
    issuer: "Google · Coursera",
    url: LINKS.certificationsDrive,
  },
  {
    id: "ibm-ml-professional",
    title: "IBM Machine Learning Professional",
    issuer: "IBM · Coursera",
    url: LINKS.certificationsDrive,
  },
  {
    id: "ibm-data-science-professional",
    title: "IBM Data Science Professional",
    issuer: "IBM · Coursera",
    url: LINKS.certificationsDrive,
  },
];
