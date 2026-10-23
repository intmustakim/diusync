import type { SiteConfig, FooterSection, PromotionPackage, FeedbackConfig } from "./types";

export const DEFAULT_PROMOTION_PACKAGES: PromotionPackage[] = [
  {
    id: "pkg-starter",
    name: "Weekly Spotlight",
    tagline: "Ideal for student ventures, club events & quick campus announcements",
    price: "৳ 1,500",
    duration: "7 Days Live",
    features: [
      "Homepage banner placement",
      "Custom title & action button link",
      "Mobile & desktop responsive display",
      "Direct referral link to Facebook/Website",
      "Basic performance tracking",
    ],
    popular: false,
    badge: "Event Friendly",
  },
  {
    id: "pkg-brand",
    name: "Campus Pro Partner",
    tagline: "Our most popular package for hostels, coaching, tech brands & campus businesses",
    price: "৳ 3,500",
    duration: "15 Days Live",
    features: [
      "Top priority homepage banner visibility",
      "Custom brand badges (e.g. Campus Partner, 20% Off)",
      "Targeted DIU student demographic",
      "WhatsApp & direct phone click support",
      "Dedicated promotional post inclusion",
      "Priority customer review & approval",
    ],
    popular: true,
    badge: "Most Popular",
  },
  {
    id: "pkg-semester",
    name: "Semester Titan",
    tagline: "Long-term partnership with prime placement throughout mid-term or finals",
    price: "৳ 6,000",
    duration: "30 Days Live",
    features: [
      "Continuous 30-day prime banner placement",
      "Multiple promotional banner rotations",
      "Verified Partner badge on banner",
      "High-frequency exposure across campus routines",
      "Direct maintainer assistance & analytics recap",
    ],
    popular: false,
    badge: "Maximum Reach",
  },
];

export const DEFAULT_PROMOTION_POLICIES: string[] = [
  "All promotional campaigns must provide genuine value, student discounts, or campus-relevant services to DIU students.",
  "Misleading, illegal, political, gambling, or adult promotional content is strictly prohibited.",
  "Every live campaign clearly displays a 'Sponsored' or 'Partner' badge to uphold community trust and transparency.",
  "Our team reviews requests and contacts applicants within 12–24 hours via WhatsApp or Phone to verify banner creative and terms.",
  "Promotion banners are activated on the homepage as soon as the mutual agreement is approved by the admin team.",
];

export const DEFAULT_FOOTER_SECTIONS: FooterSection[] = [
  {
    id: "sec-resources",
    title: "RESOURCES",
    links: [
      { id: "l6", label: "Favorite Tools", url: "/routine/my-routine", icon: "Heart" },
      { id: "l-feedback", label: "Feedback & Support", url: "/feedback", icon: "MessageSquareHeart" },
      { id: "l7", label: "Report a Bug", url: "/bug", icon: "Bug" },
      { id: "l8", label: "Technology", url: "/about", icon: "Cpu" },
      { id: "l9", label: "Contributors", url: "/contributor", icon: "Users" },
      { id: "l10", label: "Donate", url: "/about#donate", icon: "HandHeart" },
    ],
  },
  {
    id: "sec-company",
    title: "POLICIES & LEGAL",
    links: [
      { id: "l11", label: "Contact Us", url: "/contact", icon: "Mail" },
      { id: "l-terms", label: "Terms of Service", url: "/terms", icon: "FileText" },
      { id: "l12", label: "Privacy Policy", url: "/privacy", icon: "Lock" },
      { id: "l13", label: "Cookie Policy", url: "/cookies", icon: "Cookie" },
      { id: "l14", label: "DMCA Policy", url: "/dmca", icon: "Scale" },
      { id: "l15", label: "Advertise", url: "/promotion", icon: "Megaphone" },
    ],
  },
  {
    id: "sec-social",
    title: "SOCIAL",
    links: [
      { id: "l16", label: "GitHub", url: "https://github.com", icon: "Github" },
      { id: "l17", label: "Twitter", url: "https://twitter.com", icon: "Twitter" },
      { id: "l18", label: "LinkedIn", url: "https://linkedin.com", icon: "Linkedin" },
      { id: "l19", label: "YouTube", url: "https://youtube.com", icon: "Youtube" },
    ],
  },
];

export const DEFAULT_FEEDBACK_CONFIG: FeedbackConfig = {
  enabled: true,
  pageTitle: "Support & Community Feedback",
  pageSubtitle: "Have a brilliant suggestion, routine correction, or feature request? Leave your review below or get in touch with our student support maintainers.",
  heroBadge: "Community Voice & Support Desk",
  heroCtaText: "Leave Your Feedback",
  helpDeskTitle: "Direct Student Help Desk",
  helpDeskSubtitle: "Need immediate assistance with a routine issue or have technical questions?",
  telegramLink: "https://t.me/diusync",
  telegramText: "Join our DIU student discussion group for routine announcements and peer support.",
  whatsappNumber: "+8801700000000",
  whatsappText: "Fast support for missing room numbers, teacher initial conflicts, and CR verification.",
  supportEmail: "support@diusync.com",
  bugReportLink: "/bug",
  bugReportText: "Encountered an algorithmic routine parsing glitch? Submit detailed logs directly.",
  bannerBadge: "Your Voice Matters",
  bannerHeading: "Have a thought or suggestion for DIU Sync?",
  bannerSubtitle: "Click below to share your review. It takes less than 60 seconds and helps thousands of DIU students!",
  bannerButtonText: "Leave Your Feedback",
  responseTimeText: "< 2 Hours",
  satisfactionRateText: "98%",
  reviewsWallTitle: "Community Reviews & Suggestions",
  reviewsWallSubtitle: "Real feedback from DIU students, CRs, and faculty members across all departments.",
};

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  branding: {
    siteName: "DIU Sync",
    university: "Daffodil International University",
    department: "All Departments",
    motto: "LEARN | BUILD | GROW",
    logoUrl: "https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png",
    posterLogoUrl: "https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png",
    faviconUrl: "https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png",
    creditText: "DIUSYNC.COM",
  },
  homepage: {
    eyebrow: "DAFFODIL INTERNATIONAL UNIVERSITY",
    heading: "University Class Routine",
    highlight: "Find it instantly.",
    subtitle:
      "Search any department - section or teacher routine from here !",
    ctaText: "Find Routine",
    heroImageUrl: "",
  },
  search: {
    placeholder: "Search batch, section or teacher...",
    examples: ["49", "48", "47", "46", "45"],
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
    sections: DEFAULT_FOOTER_SECTIONS,
    copyright: "© Built for the students of DIU. Not officially affiliated with Daffodil International University.",
    developedBy: "Developed with ❤️ by Students",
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
  contact: {
    title: "Contact",
    email: "",
    phone: "",
    whatsapp: "",
    facebook: "",
    telegram: "",
    instagram: "",
    linkedin: "",
    github: "",
    address: "",
    receiveEmail: "",
  },
  seo: {
    title: "DIUSync — Search Your Department, Batch & Section",
    description:
      "Search the Daffodil International University class routine for any department by batch, section or teacher.",
    ogTitle: "DIUSync — All Departments",
    ogDescription:
      "Find your DIU class routine instantly by department, batch, section or teacher.",
  },
  theme: {
    light: {
      primary: "oklch(0.55 0.2 260)",
      secondary: "oklch(0.96 0.005 260)",
      accent: "oklch(0.96 0.005 260)",
      background: "oklch(1 0 0)",
      foreground: "oklch(0.145 0.005 260)",
    },
    dark: {
      primary: "oklch(0.65 0.2 260)",
      secondary: "oklch(0.22 0.01 260)",
      accent: "oklch(0.25 0.02 260)",
      background: "oklch(0.145 0.005 260)",
      foreground: "oklch(0.98 0 0)",
    },
    radius: "0.875rem",
  },
  maintenance: {
    enabled: false,
    title: "Under Maintenance",
    message: "We are currently uploading a new version of the routine. Please check back soon.",
    timerEndsAt: null,
  },
  examMode: {
    enabled: false,
    term: "mid",
    notice: "Examination Routine is currently in effect.",
    updatedAt: 0,
    updatedBy: "",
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
    headlineTitle: "Promote Your Brand & Reach Thousands of DIU Students",
    headlineSubtitle: "High-impact banner campaigns and campus brand partnerships designed to connect you directly with students and faculty.",
    packages: DEFAULT_PROMOTION_PACKAGES,
    policyNotes: DEFAULT_PROMOTION_POLICIES,
    contactEmail: "",
    contactPhone: "",
    contactWhatsapp: "",
    helplineStatusText: "Direct Maintainer Desk · Typical Response < 1 Hour",
    helplineTitle: "Have Custom Sponsorship Questions or Need Design Help?",
    helplineDescription: "Looking for custom semester contracts, multi-club festival sponsorships, or assistance with banner sizing? Reach our lead maintainers directly.",
    whatsappButtonText: "WhatsApp Chat",
  },
  feedback: DEFAULT_FEEDBACK_CONFIG,
  announcement: "",
};
