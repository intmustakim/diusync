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
  }
};

export type TranslationKeys = keyof typeof translations.en;
