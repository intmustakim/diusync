import type { SiteConfig } from "./types";

/** Emergency fallback only — the real content lives in Firebase Realtime Database. */
export const DEFAULT_SITE_CONFIG: SiteConfig = {
  branding: {
    siteName: "DIUSync",
    university: "Daffodil International University",
    department: "All Departments",
    motto: "LEARN | BUILD | GROW",
    logoUrl: "https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png",
    posterLogoUrl: "",
    faviconUrl: "https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png",
    creditText: "",
  },
  homepage: {
    eyebrow: "COMMUNITY INITIATIVE",
    heading: "University Class Routine",
    highlight: "Find it instantly.",
    subtitle:
      "Search any department, batch, section or teacher from the DIU class routine.",
    ctaText: "Find Routine",
    heroImageUrl: "",
  },
  search: {
    placeholder: "Search batch, section or teacher...",
    examples: ["48K", "48A", "47C", "49N"],
  },
  features: [
    {
      title: "Algorithm-Powered Parsing",
      description:
        "Routine documents are read, structured, and verified automatically by our advanced parsing algorithms.",
    },
    {
      title: "Smart Search",
      description:
        "Type 48K, 48-K or a teacher's initials like SD — every format resolves to the right routine.",
    },
    {
      title: "Every Department",
      description:
        "Routines for every department of the university, each kept separate and up to date.",
    },
    {
      title: "Conflict Detection",
      description:
        "Our system automatically detects and flags room and schedule conflicts to ensure data integrity.",
    },
    {
      title: "Mobile Friendly",
      description:
        "Check your classes on the go with a beautifully responsive and lightning-fast interface.",
    },
    {
      title: "Live Updates",
      description:
        "When the administration publishes a new routine, it reflects here almost instantly.",
    },
  ],
  routine: {
    title: "Class Routine",
    subtitle: "Class Routine",
    notice: "",
    footerNotice: "",
  },
  footer: {
    heading: "DIUSync Portal",
    description: "An independent, community-driven class routine portal for DIU students.",
    links: [],
    copyright: "© Built for the students of DIU. Not officially affiliated with Daffodil International University.",
  },
  messages: {
    loading: "Loading routine...",
    notFound: "We could not find that batch and section.",
    noRoutine: "No routine has been published yet.",
    error: "Something went wrong while loading data.",
    aiProcessing: "Parsing your document...",
    freeToday: "You're free today.",
  },
  about: {
    title: "About",
    description:
      "The community-driven class routine portal for every department at Daffodil International University.",
  },
  contact: { title: "Contact", email: "", phone: "" },
  seo: {
    title: "DIUSync — Search Your Department, Batch & Section",
    description:
      "Search the Daffodil International University class routine for any department by batch, section or teacher.",
    ogTitle: "DIUSync — All Departments",
    ogDescription:
      "Find your DIU class routine instantly by department, batch, section or teacher.",
  },
  theme: {
    primary: "",
    secondary: "",
    accent: "",
    background: "",
    foreground: "",
    radius: "",
  },
  maintenance: {
    enabled: false,
    title: "Under Maintenance",
    message: "We are currently uploading a new version of the routine. Please check back soon.",
    timerEndsAt: null,
  },
  promotion: {
    enabled: false,
    imageUrl: "",
    primaryBadge: "",
    secondaryBadge: "",
    title: "",
    description: "",
    buttonText: "",
    buttonLink: "",
  },
  announcement: "",
};
