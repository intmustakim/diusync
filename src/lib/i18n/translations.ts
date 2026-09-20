export type Language = 'en' | 'bn';

export const translations = {
  en: {
    // Navigation
    dashboard: "Dashboard",
    routine: "Routine",
    rooms: "Rooms",
    menu: "Menu",
    facultyPortal: "Faculty Portal",
    facultyLogin: "Faculty Login",
    
    // Settings & Drawers
    settings: "Settings",
    notifications: "Notifications",
    language: "Language",
    languageDescription: "Choose your preferred language",
    minimalMode: "Minimal Mode",
    minimalModeDescription: "Hide stats and extra visual elements",
    offlineMode: "Offline Mode",
    offlineModeDescription: "Aggressively cache pages for offline use",
    systemTheme: "System Theme",
    lightTheme: "Light",
    darkTheme: "Dark",
    saveChanges: "Save Changes",
    close: "Close",
    
    // Homepage
    jumpToMyRoutine: "Jump to My Routine",
    jumpToMyProfile: "Jump to My Profile",
    batch: "Batch",
    departments: "Departments",
    sections: "Sections",
    browseAllBatches: "Browse all",
    searchPlaceholder: "Search for batch, teacher, room...",
    
    // Misc
    noNotifications: "No new notifications",
    markAsRead: "Mark as Read",
    aboutDevelopers: "About / User Guide",
    privacyPolicy: "Privacy Policy",
    
    // Faculty Portal
    email: "Email Address",
    password: "Password",
    login: "Log In",
    logout: "Log Out",
    welcome: "Welcome back",
    myRoutine: "My Routine",
    uploadNotes: "Upload Notes",
    
    // Dynamic Firebase Defaults
    "Daffodil International University": "Daffodil International University",
    "LEARN | BUILD | GROW": "LEARN | BUILD | GROW",
    "University Class Routine": "University Class Routine",
    "Find it instantly.": "Find it instantly.",
    "Search any department, batch, section or teacher from the DIU class routine.": "Search any department, batch, section or teacher from the DIU class routine.",
    "Find Routine": "Find Routine",
    "Search batch, section or teacher...": "Search batch, section or teacher...",
    "An independent, community-driven class routine portal for DIU students.": "An independent, community-driven class routine portal for DIU students.",
  },
  bn: {
    // Navigation
    dashboard: "ড্যাশবোর্ড",
    routine: "রুটিন",
    rooms: "রুম",
    menu: "মেন্যু",
    facultyPortal: "শিক্ষক পোর্টাল",
    facultyLogin: "শিক্ষক লগইন",
    
    // Settings & Drawers
    settings: "সেটিংস",
    notifications: "বিজ্ঞপ্তি",
    language: "ভাষা (Language)",
    languageDescription: "আপনার পছন্দের ভাষা নির্বাচন করুন",
    minimalMode: "সাধারণ মোড (Minimal)",
    minimalModeDescription: "অতিরিক্ত পরিসংখ্যান এবং ভিজ্যুয়াল উপাদানগুলো আড়াল করুন",
    offlineMode: "অফলাইন মোড",
    offlineModeDescription: "ইন্টারনেট ছাড়া ব্যবহারের জন্য পেজ সেভ করে রাখুন",
    systemTheme: "সিস্টেম থিম",
    lightTheme: "লাইট",
    darkTheme: "ডার্ক",
    saveChanges: "সংরক্ষণ করুন",
    close: "বন্ধ করুন",
    
    // Homepage
    jumpToMyRoutine: "আমার রুটিনে যান",
    jumpToMyProfile: "আমার প্রোফাইলে যান",
    batch: "ব্যাচ",
    departments: "ডিপার্টমেন্ট",
    sections: "সেকশন",
    browseAllBatches: "সবগুলো ব্যাচ দেখুন",
    searchPlaceholder: "ব্যাচ, শিক্ষক বা রুম খুঁজুন...",
    
    // Misc
    noNotifications: "কোনো নতুন বিজ্ঞপ্তি নেই",
    markAsRead: "পড়া হয়েছে",
    aboutDevelopers: "অ্যাপ সম্পর্কে / গাইড",
    privacyPolicy: "গোপনীয়তা নীতি",
    
    // Faculty Portal
    email: "ইমেইল অ্যাড্রেস",
    password: "পাসওয়ার্ড",
    login: "লগইন করুন",
    logout: "লগআউট",
    welcome: "স্বাগতম",
    myRoutine: "আমার রুটিন",
    uploadNotes: "নোট আপলোড করুন",
    
    // Dynamic Firebase Defaults
    "Daffodil International University": "ড্যাফোডিল ইন্টারন্যাশনাল ইউনিভার্সিটি",
    "LEARN | BUILD | GROW": "শিখুন | তৈরি করুন | বেড়ে উঠুন",
    "University Class Routine": "বিশ্ববিদ্যালয় ক্লাস রুটিন",
    "Find it instantly.": "খুঁজে পান মুহূর্তেই।",
    "Search any department, batch, section or teacher from the DIU class routine.": "ডিআইইউ ক্লাস রুটিন থেকে যেকোনো ডিপার্টমেন্ট, ব্যাচ, সেকশন বা শিক্ষক খুঁজুন।",
    "Find Routine": "রুটিন খুঁজুন",
    "Search batch, section or teacher...": "ব্যাচ, সেকশন বা শিক্ষক খুঁজুন...",
    "An independent, community-driven class routine portal for DIU students.": "ডিআইইউ শিক্ষার্থীদের জন্য একটি স্বাধীন, কমিউনিটি-চালিত ক্লাস রুটিন পোর্টাল।",
  }
};

export type TranslationKeys = keyof typeof translations.en;
