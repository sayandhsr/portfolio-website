import { LINKS } from "@/content/links";
import { PROFILE } from "@/content/profile";

/**
 * All visible website copy in British/Indian English.
 * Proofread in full; zero internal labels or placeholder notes.
 */
export const COPY = {
  name: PROFILE.name,
  role: "AI and data science professional",
  location: "Bengaluru, India",
  copyright: "© 2027 Sayandh Raj",
  metadata: {
    title: "Sayandh Raj — Projects & AI Portfolio",
    description:
      "I'm Sayandh Raj, an AI and data science professional in Bengaluru. I build GenAI and RAG applications, data pipelines and predictive models.",
  },
  nav: [
    { label: "Work", href: "/#work" },
    { label: "About", href: "/#about" },
    { label: "Skills", href: "/#skills" },
    { label: "Certifications", href: "/#certifications" },
    { label: "Achievements", href: "/#achievements" },
    { label: "Contact", href: "/#contact" },
  ],
  hero: {
    statusLabel: "Currently",
    statusTitle: "Open to work",
    statusLine: "Not currently working. Open to AI and data roles and project contributions.",
    statusCta: "Get in touch",
    greeting: "I'm Sayandh Raj.",
    role: "AI and data science professional",
    intro: "I build GenAI and RAG applications, data pipelines and predictive models.",
    primaryCta: "View my work",
    secondaryCta: PROFILE.cvAvailable ? "Download CV" : "Get in touch",
    secondaryHref: PROFILE.cvAvailable ? LINKS.resume : "#contact",
    accentCard: "Open to AI and data engineering roles",
  },
  headings: {
    focus: "What I work on",
    projects: "Projects",
    about: "About me",
    skills: "Skills and tools",
    experience: "Experience",
    education: "Education",
    certifications: "Certifications and badges",
    achievements: "Achievements and others",
    contact: "Let's work together",
  },
} as const;
