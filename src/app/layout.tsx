import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: {
    default: "DIUSync - DIU Routine & Academic Dashboard",
    template: "%s | DIUSync"
  },
  description: "Smart class routines, academic dashboard, faculty info, empty rooms, and student counseling hours for Daffodil International University (DIU).",
  keywords: [
    "DIU", "DIU ROUTINE", "diu routine", "diuroutine", "diu-routine", 
    "diusync", "diu sync", "diu-sync", "Daffodil International University", 
    "DIU class schedule", "DIU academic", "DIU faculty", "DIU empty rooms", 
    "DIU smart routine", "DIU student portal", "Daffodil varsity routine"
  ],
  authors: [{ name: "DIUSync" }],
  creator: "DIUSync",
  publisher: "DIUSync",
  metadataBase: new URL("https://diusync.com"),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://diusync.com",
    title: "DIUSync - DIU Routine & Academic Dashboard",
    description: "Smart class routines, academic dashboard, faculty info, empty rooms, and student counseling hours for Daffodil International University.",
    siteName: "DIUSync",
    images: [
      {
        url: "https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png",
        width: 1200,
        height: 630,
        alt: "DIUSync - DIU Routine & Academic Dashboard",
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "DIUSync - DIU Routine & Academic Dashboard",
    description: "Smart class routines, academic dashboard, faculty info, empty rooms, and student counseling hours for Daffodil International University.",
    images: ["https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png"],
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "DIUSync",
  },
  verification: {
    google: "YOUR_GOOGLE_SEARCH_CONSOLE_VERIFICATION_CODE",
  },
};
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { VersionNotifier } from "@/components/VersionNotifier";
import { MobileNav } from "@/components/MobileNav";
import { PreferencesProvider } from "@/lib/preferences";
import { LanguageProvider } from "@/lib/i18n/context";
import { GlobalHeader } from "@/components/GlobalHeader";
import { SplashScreen } from "@/components/SplashScreen";
import { NotificationManager } from "@/components/NotificationManager";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className={cn(
          "min-h-screen bg-background font-sans antialiased text-foreground",
          inter.variable
        )}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              "name": "DIUSync",
              "url": "https://diusync.com/",
              "potentialAction": {
                "@type": "SearchAction",
                "target": "https://diusync.com/batches",
                "query-input": "required name=search_term_string"
              }
            }),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              "name": "DIUSync",
              "url": "https://diusync.com/",
              "logo": "https://i.ibb.co/2YNMx5Nt/0d0936ac-fda2-4dd3-81ee-f70561418b42.png",
              "sameAs": []
            }),
          }}
        />
        <div id="google_translate_element" style={{ display: "none" }}></div>
        <script
          type="text/javascript"
          dangerouslySetInnerHTML={{
            __html: `
              function googleTranslateElementInit() {
                new google.translate.TranslateElement({pageLanguage: 'en', includedLanguages: 'bn,en', autoDisplay: false}, 'google_translate_element');
              }
            `,
          }}
        />
        <script
          type="text/javascript"
          src="//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit"
        />
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <LanguageProvider>
            <PreferencesProvider>
              <SplashScreen>
                <div className="flex min-h-screen flex-col">
                  <GlobalHeader />
                  <main className="flex-1">{children}</main>
                </div>
                <MobileNav />
                <Toaster />
                <VersionNotifier />
                <NotificationManager />
              </SplashScreen>
            </PreferencesProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
