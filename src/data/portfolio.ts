import { COPY } from "@/content/copy";
import { LINKS } from "@/content/links";
import { PROFILE } from "@/content/profile";

export interface ProjectItem {
  slug: string;
  title: string;
  repoName: string;
  summary: string;
  language: string;
  tags: string[];
  cover: string;
  coverAlt: string;
  span: "8" | "4" | "6";
  tone: "neutral" | "soft" | "inverse" | "card2";
  repoUrl: string;
  demoUrl?: string;
  problem?: string;
  approach?: string;
  result?: string;
}

export interface SocialLink {
  label: string;
  href: string;
}

/**
 * Single source of truth for all visible copy — proofread in British/Indian English.
 * All external URLs come strictly from `src/content/links.ts`.
 */
export const PORTFOLIO = {
  name: COPY.name,
  location: COPY.location,
  copyright: COPY.copyright,
  email: LINKS.emailAddress,
  emailHref: LINKS.email,
  resumeHref: LINKS.resume,
  cvAvailable: PROFILE.cvAvailable,
  metadata: COPY.metadata,
  nav: [...COPY.nav],
  hero: {
    statusLabel: COPY.hero.statusLabel,
    statusTitle: COPY.hero.statusTitle,
    statusLine: COPY.hero.statusLine,
    statusCta: COPY.hero.statusCta,
    greeting: COPY.hero.greeting,
    role: COPY.hero.role,
    intro: COPY.hero.intro,
    primaryCta: COPY.hero.primaryCta,
    secondaryCta: COPY.hero.secondaryCta,
    secondaryHref: COPY.hero.secondaryHref,
    accentTitle: COPY.hero.accentCard,
  },
  focus: {
    heading: COPY.headings.focus,
    items: [
      {
        num: "01",
        title: "GenAI and RAG",
        body: "Applications that find the right information and answer with it.",
        tone: "accent" as const,
      },
      {
        num: "02",
        title: "Cloud and big data",
        body: "Architectures for processing data in real time.",
        tone: "neutral" as const,
      },
      {
        num: "03",
        title: "Predictive modelling",
        body: "Machine learning pipelines from raw data to forecasts.",
        tone: "inverse" as const,
      },
    ],
  },
  work: {
    heading: COPY.headings.projects,
    cta: "View project",
    codeLabel: "View code",
    demoLabel: "Live demo",
  },
  projects: [
    {
      slug: "ai-assist",
      title: "AI Assist",
      repoName: "AI-Assist",
      summary: "GenAI assistant application built around conversational workflows.",
      language: "TypeScript",
      tags: ["GenAI", "TypeScript"],
      cover: "/images/cover-ai-assist.jpg",
      coverAlt: "Layered translucent mocha glass planes representing AI Assist",
      span: "8",
      tone: "neutral",
      repoUrl: LINKS.repo("AI-Assist"),
    },
    {
      slug: "ai-code-re",
      title: "AI Code Review",
      repoName: "ai-code-re",
      summary: "Automated code review workflow using AI-assisted analysis.",
      language: "Python",
      tags: ["GenAI", "Code analysis"],
      cover: "/images/cover-code-review.jpg",
      coverAlt: "Brushed dark prisms and pale lavender glass rods representing code analysis",
      span: "4",
      tone: "soft",
      repoUrl: LINKS.repo("ai-code-re"),
    },
    {
      slug: "ai-studynwork",
      title: "AI Study & Work",
      repoName: "ai_studynwork",
      summary: "Productivity and study workspace supported by AI tooling.",
      language: "Python",
      tags: ["GenAI", "Productivity"],
      cover: "/images/cover-studynwork.jpg",
      coverAlt: "Smooth ceramic spheres resting on architectural plinths in mocha and platinum",
      span: "4",
      tone: "card2",
      repoUrl: LINKS.repo("ai_studynwork"),
    },
    {
      slug: "power-bi-dashboards",
      title: "Power BI Dashboards",
      repoName: "power-bi-dashboards",
      summary: "Interactive business intelligence dashboards crafted in Power BI.",
      language: "Power BI",
      tags: ["Power BI", "Analytics"],
      cover: "/images/cover-power-bi.jpg",
      coverAlt: "Sculpted stepped glass bars glowing in mocha, platinum, and soft lavender",
      span: "8",
      tone: "neutral",
      repoUrl: LINKS.repo("power-bi-dashboards"),
    },
    {
      slug: "ai-resume-builder",
      title: "AI Resume Builder",
      repoName: "ai-resume-builder",
      summary: "Tooling to assemble and refine structured résumés with AI support.",
      language: "TypeScript",
      tags: ["GenAI", "TypeScript"],
      cover: "/images/cover-resume-builder.jpg",
      coverAlt: "Curving overlapping matte vellum sheets over warm dark stone",
      span: "6",
      tone: "soft",
      repoUrl: LINKS.repo("ai-resume-builder"),
    },
    {
      slug: "crop-forecast-pro",
      title: "Crop Forecast Pro",
      repoName: "crop-forecast-pro",
      summary: "Precision agriculture with machine learning, Streamlit and Power BI.",
      language: "Python",
      tags: ["Machine learning", "Streamlit", "Power BI"],
      cover: "/images/cover-crop-forecast.jpg",
      coverAlt: "Abstract topographic contour waves in deep forest green with soft crimson ridges",
      span: "6",
      tone: "inverse",
      repoUrl: LINKS.repo("crop-forecast-pro"),
    },
  ] satisfies ProjectItem[],
  about: {
    heading: "About me",
    lead: "I turn messy data and stubborn problems into systems that actually earn their keep—usually with a quiet sense of humour and a slightly over-caffeinated terminal.",
    paragraphs: [
      "My foundation comes from a BCA in AI and Data Science at Yenepoya University (Bengaluru Off-Campus, 8.59 CGPA, alongside industry programmes with IBM and TCS iON), followed by an M.Sc. in Computer Science (Artificial Intelligence) at Digital University Kerala (formerly IIITM-K).",
      "I enjoy the whole stretch between a curious question and a dependable deployment—building GenAI and RAG applications, real-time cloud data pipelines and predictive models that hold up beyond a Jupyter notebook. If your team is tackling a problem where thoughtful engineering genuinely matters, I'd love to talk.",
    ],
  },
  skills: {
    heading: "Skills and tools",
    groups: [
      {
        title: "Machine intelligence and deep learning",
        tone: "soft" as const,
        span: "lg:col-span-4",
        items: [
          "PyTorch",
          "TensorFlow",
          "Deep Learning / Neural Networks",
          "Machine Learning",
          "NLP",
          "Computer Vision",
        ],
      },
      {
        title: "Data science libraries",
        tone: "neutral" as const,
        span: "lg:col-span-4",
        items: ["Pandas", "NumPy", "Scikit-learn", "Matplotlib", "Seaborn"],
      },
      {
        title: "Data analytics and BI",
        tone: "card2" as const,
        span: "lg:col-span-4",
        items: [
          "Power BI",
          "Excel",
          "Tableau (DAX)",
          "Data Cleaning",
          "Data Modelling & Visualisation",
          "Exploratory Data Analysis (EDA)",
        ],
      },
      {
        title: "Mathematics for AI",
        tone: "neutral" as const,
        span: "lg:col-span-4",
        items: ["Linear Algebra", "Statistics and Probability", "Calculus"],
      },
      {
        title: "Languages and core",
        tone: "card2" as const,
        span: "lg:col-span-4",
        items: ["Python", "SQL", "R"],
      },
      {
        title: "Generative AI and frameworks",
        tone: "soft" as const,
        span: "lg:col-span-4",
        items: [
          "LangChain",
          "Hugging Face",
          "OpenRouter",
          "RAG",
          "LLM Applications",
        ],
      },
      {
        title: "Infrastructure, backend and tools",
        tone: "neutral" as const,
        span: "lg:col-span-12",
        items: [
          "FastAPI",
          "Docker",
          "Firebase",
          "Supabase",
          "GitHub",
          "Vercel",
          "REST APIs",
        ],
      },
    ],
  },
  experience: {
    heading: COPY.headings.experience,
    entries: [
      {
        label: "Networkers Home",
        title: "AI Intern",
        detail: "Engineered machine learning models for network optimisation.",
        certificateUrl: LINKS.networkersHomeInternship,
      },
      {
        label: "IBM",
        title: "Machine Learning Internship",
        detail: "Executed applied AI and machine learning programmes focusing on industrial solutions.",
        certificateUrl: undefined as string | undefined,
      },
      {
        label: "TCS iON",
        title: "Big Data and Logistics Intelligence (Project-based)",
        detail: "End-to-end cloud big data solution for real-time logistics intelligence.",
        certificateUrl: LINKS.tcsInternship,
      },
    ],
  },
  education: {
    heading: COPY.headings.education,
    entries: [
      {
        label: "Postgraduate",
        title: "M.Sc. in Computer Science (Artificial Intelligence)",
        detail: "Kerala University of Digital Sciences, Innovation and Technology (Digital University Kerala · formerly IIITM-K).",
      },
      {
        label: "Undergraduate",
        title: "BCA in AI and Data Science · 8.59 CGPA",
        detail: "Yenepoya University, Bengaluru Off-Campus — built with industry partnerships alongside IBM and TCS iON.",
      },
    ],
  },
  contact: {
    heading: "Let's work together",
    lead: "Have a role or a project in mind? Send me a message.",
    nameLabel: "Name",
    emailLabel: "Email",
    messageLabel: "Message",
    submitLabel: "Send message",
    successMessage: "Thank you. Your message has been sent.",
    errorMessage: "Your message could not be sent. Please email me directly.",
    socials: [
      { label: "GitHub", href: LINKS.github },
      { label: "LinkedIn", href: LINKS.linkedin },
      { label: "Kaggle", href: LINKS.kaggle },
      { label: "X", href: LINKS.x },
    ] satisfies SocialLink[],
  },
  caseStudy: {
    backLabel: "Back to projects",
    codeLabel: "View code",
    demoLabel: "Live demo",
    problemHeading: "The problem",
    approachHeading: "The approach",
    resultHeading: "The result",
    nextHeading: "Next project",
  },
  notFound: {
    heading: "Page not found.",
    body: "The page you are looking for does not exist or has moved.",
    cta: "Return home",
  },
};

export function getProject(slug: string): ProjectItem | undefined {
  return PORTFOLIO.projects.find((p) => p.slug === slug);
}

export function getNextProject(slug: string): ProjectItem {
  const index = PORTFOLIO.projects.findIndex((p) => p.slug === slug);
  return PORTFOLIO.projects[(index + 1) % PORTFOLIO.projects.length];
}
