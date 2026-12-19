import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import { cn } from "@/lib/utils";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfbfa" },
    { media: "(prefers-color-scheme: dark)", color: "#0e0e0d" },
  ],
};

export const metadata: Metadata = {
  title: {
    default: "DIUSync | Daffodil International University Routine & Academic Hub",
    template: "%s | DIUSync"
  },
  description: "DIUSync is the all-in-one student and academic platform for Daffodil International University (DIU). Access live class routines, question bank past papers, bus transport schedules, empty rooms, hand notes, faculty profiles, and CGPA calculator.",
  keywords: [
    "DIU Question Bank", "DIU Question Papers", "DIU past questions", "DIU exam questions",
    "DIU midterm questions", "DIU final questions", "DIU previous year questions", "DIU quiz questions",
    "DIU Transport", "DIU Bus Schedule", "DIU Bus Routes", "DIU Campus Shuttle",
    "DIU CGPA Calculator", "DIU SGPA Calculator", "DIU Grading System",
    "DIU Faculty Directory", "DIU Teacher Initial", "DIU Empty Classrooms", "DIU Room Finder",
    "DIU CR Directory", "DIU Class Representative", "DIU Notes", "DIU Hand Notes", "DIU Attendance Tracker",
    "DIU Routine", "DIU routine", "DIUSync", "DIU Sync", "DIU-Sync", "DIU Schedule", 
    "DIU Class Routine", "DIU Class Schedule", "DIU Academic Routine", "DIU Academic Schedule", 
    "DIU Student Portal", "DIU Students", "DIU Student", "DIU University", "DIU Campus", 
    "DIU Academic", "DIU Education", "DIU Classes", "DIU Course Routine", "DIU Course Schedule", 
    "DIU Semester Routine", "DIU Semester Schedule", "DIU Exam Routine", "DIU Exam Schedule", 
    "DIU Notice", "DIU Notices", "DIU Academic Notice", "DIU University Notice", 
    "Daffodil International University", "Daffodil International University Routine", 
    "Daffodil University Routine", "Daffodil University Class Routine", "Daffodil University Schedule", 
    "Daffodil International University Schedule", "Daffodil International University Class Schedule", 
    "Daffodil International University Academic Routine", "Daffodil International University Academic Schedule", 
    "Daffodil International University Student", "Daffodil International University Students", 
    "Daffodil University Students", "DIU Bangladesh", "DIU Dhaka", "DIU University Bangladesh", 
    "Daffodil University Bangladesh", "Daffodil International University Bangladesh", "DIUSync Bangladesh", 
    "DIUSync DIU", "DIUSync University", "DIUSync Student", "DIUSync Students", "DIUSync Routine", 
    "DIUSync Schedule", "DIUSync Class Routine", "DIUSync Academic", "DIUSync Academic Routine", 
    "DIUSync Class Schedule", "DIUSync University Routine", "DIUSync Student Portal", "DIUSync Academic Portal", 
    "DIUSync DIU Routine", "DIUSync Daffodil", "DIUSync Daffodil University", "DIUSync Daffodil International University", 
    "DIU routine today", "DIU class today", "DIU classes today", "DIU next class", "DIU next class today", 
    "DIU today's class", "DIU today schedule", "DIU weekly routine", "DIU daily routine", 
    "DIU class routine today", "DIU class schedule today", "DIU current routine", "DIU latest routine", 
    "DIU updated routine", "DIU new routine", "DIU batch routine", "DIU batch schedule", 
    "DIU section routine", "DIU section schedule", "DIU department routine", "DIU department schedule", 
    "DIU student routine", "DIU teacher routine", "DIU faculty routine", "DIU academic calendar", 
    "DIU academic information", "DIU academic updates", "DIU academic resources", "DIU student resources", 
    "DIU student information", "DIU university updates", "DIU announcements", "DIU announcements today", 
    "DIU notices today", "DIU latest notice", "DIU latest update", "DIU class notice", 
    "DIU faculty information", "DIU teacher information", "DIU course information", "DIU course details", 
    "DIU courses", "DIU departments", "DIU faculty", "DIU teachers", "DIU routine কোথায়", 
    "DIU routine কোথায়", "DIU routine kothay", "DIU routine কোথায় পাব", "DIU routine কোথায় পাব", 
    "DIU routine link", "DIU routine website", "DIU routine online", "DIU routine app", 
    "DIU routine portal", "DIU class routine website", "DIU class routine online", "DIU schedule online", 
    "DIU student website", "DIU student app", "DIU academic website", "DIU academic portal", 
    "DIU routine download", "DIU routine PDF", "DIU routine image", "DIU routine check", 
    "DIU routine দেখতে চাই", "DIU class schedule check", "DIU routine Bangladesh", "DIU routine Dhaka", 
    "Daffodil routine Bangladesh", "Daffodil routine Dhaka", "DIU students Bangladesh", 
    "DIU student portal Bangladesh", "DIU academic portal Bangladesh", "DIU class schedule Bangladesh", 
    "DIU university routine Bangladesh", "Daffodil International University students", 
    "Daffodil International University routine Bangladesh", "DIU campus Bangladesh", "DIU education Bangladesh", 
    "Daffodil International University class routine", "Daffodil International University student routine", 
    "Daffodil International University batch routine", "Daffodil International University section routine", 
    "Daffodil International University semester routine", "Daffodil International University latest class routine", 
    "Daffodil International University updated routine", "Daffodil International University today's class", 
    "Daffodil International University weekly class routine", "Daffodil International University course schedule", 
    "Daffodil International University faculty routine", "Daffodil International University academic notice", 
    "DIU latest class routine", "DIU updated class schedule", "DIU student class routine", 
    "DIU batch and section routine", "DIU daily class schedule", "DIU weekly class schedule", 
    "DIU next class schedule", "DIU academic routine online", "DIU routine online Bangladesh", 
    "DIUSync class routine Bangladesh", "DIUSync student academic platform", "DIUSync Daffodil International University", 
    "DIUSync faculty profile", "DIUSync counselling hours", "DIUSync notifications", "DIUSync academic notifications", 
    "DIUSync student routine", "DIUSync teacher routine", "DIUSync department routine", "DIUSync batch routine", 
    "DIUSync section routine", "DIUSync class schedule", "DIUSync academic platform", "DIUSync student platform", 
    "DIUSync university platform", "DIUSync education platform", "DIU Software Engineering routine", 
    "DIU SWE routine", "DIU CSE routine", "DIU EEE routine", "DIU Civil Engineering routine", 
    "DIU BBA routine", "DIU English routine", "DIU Law routine", "DIU Pharmacy routine", 
    "DIU Architecture routine", "DIU Department Routine", "DIU Department Schedule", "DIU routine by batch", 
    "DIU routine by section", "DIU routine by department", "DIU routine by batch and section"
  ],
  authors: [{ name: "DIUSync Team" }],
  creator: "DIUSync",
  publisher: "DIUSync",
  metadataBase: new URL("https://www.diusync.com"),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://www.diusync.com",
    title: "DIUSync | Daffodil International University Routine & Academic Hub",
    description: "Access live DIU class routines, question bank past papers, bus transport schedules, empty rooms, hand notes, faculty profiles, and CGPA calculator for Daffodil International University.",
    siteName: "DIU Sync",
    images: [
      {
        url: "https://www.diusync.com/opengraph-image",
        width: 1200,
        height: 630,
        alt: "DIU Sync - All DIU academic services in one Sync",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "DIUSync | Daffodil International University Routine & Academic Hub",
    description: "Access live DIU class routines, question bank past papers, bus transport schedules, empty rooms, hand notes, and CGPA calculator.",
    images: ["https://www.diusync.com/opengraph-image"],
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "DIUSync",
  },
  ...(process.env.NEXT_PUBLIC_GSC_VERIFICATION
    ? { verification: { google: process.env.NEXT_PUBLIC_GSC_VERIFICATION } }
    : {}),
};
import { Bricolage_Grotesque, Geist } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { VersionNotifier } from "@/components/VersionNotifier";
import { MobileNav } from "@/components/MobileNav";
import { PreferencesProvider } from "@/lib/preferences";
import { LanguageProvider } from "@/lib/i18n/context";
import { MenuSheetProvider } from "@/context/menu-sheet-context";
import { GlobalHeader } from "@/components/GlobalHeader";
import { MenuSheet } from "@/components/MenuSheet";
import { SplashScreen } from "@/components/SplashScreen";
import { NotificationManager } from "@/components/NotificationManager";
import { ThemeVars } from "@/components/ThemeVars";
import { Suspense } from "react";
import { GlobalMaintenanceGuard } from "@/components/maintenance/GlobalMaintenanceGuard";
import { AccountRestrictionGuard } from "@/components/auth/AccountRestrictionGuard";
import { PublicPresenceTracker } from "@/components/PublicPresenceTracker";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["800"],
  variable: "--font-display",
  display: "swap",
});

const geist = Geist({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={cn(bricolage.variable, geist.variable)}
      suppressHydrationWarning
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,800&family=Geist:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <link rel="preconnect" href="https://diusyncs.firebaseapp.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://diusyncs-default-rtdb.firebaseio.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://apis.google.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://diusyncs.firebaseapp.com" />
        <link rel="dns-prefetch" href="https://diusyncs-default-rtdb.firebaseio.com" />
        <link rel="dns-prefetch" href="https://apis.google.com" />
        <meta name="google-adsense-account" content="ca-pub-9069769214349936" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "WebSite",
                  "@id": "https://www.diusync.com/#website",
                  "url": "https://www.diusync.com",
                  "name": "DIUSync",
                  "alternateName": [
                    "DIU Sync",
                    "Daffodil International University Routine & Academic Hub",
                    "DIU Student Portal"
                  ],
                  "description": "Smart student & academic platform for Daffodil International University (DIU).",
                  "potentialAction": {
                    "@type": "SearchAction",
                    "target": {
                      "@type": "EntryPoint",
                      "urlTemplate": "https://www.diusync.com/handnotes?q={search_term_string}"
                    },
                    "query-input": "required name=search_term_string"
                  }
                },
                {
                  "@type": "EducationalOrganization",
                  "@id": "https://daffodilvarsity.edu.bd/#organization",
                  "name": "Daffodil International University",
                  "alternateName": "DIU",
                  "url": "https://daffodilvarsity.edu.bd",
                  "logo": "https://www.diusync.com/logo.png"
                }
              ]
            })
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  if ('caches' in window) {
                    caches.keys().then(function(names) {
                      names.forEach(function(name) {
                        if (name.indexOf('offlineCache') !== -1 || name.indexOf('next-static') !== -1 || name.indexOf('diusync-safe-fallback') !== -1 || name === 'pages' || name === 'start-url') {
                          caches.delete(name);
                        }
                      });
                    });
                  }
                  if ('serviceWorker' in navigator) {
                    window.addEventListener('load', function() {
                      navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then(function(reg) {
                        reg.update();
                      }).catch(function() {});
                    });
                  }
                  // Auto-recover once if a stale JS/CSS chunk ever fails to load
                  window.addEventListener('error', function(ev) {
                    var target = ev && ev.target;
                    var isAssetErr = target && (target.tagName === 'SCRIPT' || target.tagName === 'LINK');
                    var msg = (ev && ev.message) || '';
                    if (isAssetErr || msg.indexOf('ChunkLoadError') !== -1 || msg.indexOf('Loading chunk') !== -1) {
                      if (!sessionStorage.getItem('diu_chunk_reload')) {
                        sessionStorage.setItem('diu_chunk_reload', '1');
                        window.location.reload();
                      }
                    }
                  }, true);
                } catch (e) {}
              })();
            `
          }}
        />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[var(--bg)] font-sans antialiased text-[var(--fg)]"
      >
        <Script
          id="google-adsense"
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9069769214349936"
          strategy="afterInteractive"
          crossOrigin="anonymous"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              const isPWA = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone || document.referrer.includes('android-app://');
              document.addEventListener('contextmenu', event => {
                if (isPWA()) event.preventDefault();
              });
              document.addEventListener('copy', event => {
                if (isPWA()) {
                  const target = event.target;
                  if (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA' && !target.isContentEditable) {
                    event.preventDefault();
                  }
                }
              });
            `
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              "name": "DIU Sync",
              "url": "https://www.diusync.com/",
              "logo": "https://www.diusync.com/logo.png",
              "sameAs": []
            }),
          }}
        />
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <LanguageProvider>
            <ThemeVars />
            <PreferencesProvider>
              <MenuSheetProvider>
                <SplashScreen>
                  <Suspense fallback={null}>
                    <GlobalMaintenanceGuard>
                      <div className="flex min-h-screen w-full flex-col items-center">
                        <GlobalHeader />
                        <div className="flex-1 w-full flex flex-col items-center">{children}</div>
                      </div>
                      <MobileNav />
                      <MenuSheet />
                      <Toaster />
                      <VersionNotifier />
                      <NotificationManager />
                      <AccountRestrictionGuard />
                      <PublicPresenceTracker />
                    </GlobalMaintenanceGuard>
                  </Suspense>
                </SplashScreen>
              </MenuSheetProvider>
            </PreferencesProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

