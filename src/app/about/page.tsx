"use client";

import Link from "next/link";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import { useSiteConfig, useContributors } from "@/lib/db";
import { Brain, Search, Shield, Code, Briefcase, ExternalLink, Info, BookOpen, Map, Settings, Bell, Download, MonitorSmartphone, GraduationCap, CalendarClock, UserCheck, Droplet, Calculator, Users, Link as LinkIcon, HandHeart, Mail } from "lucide-react";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { PageLoader } from "@/components/PageLoader";

function FeatureCard({ icon: Icon, title, description }: { icon: any, title: string, description: string }) {
  return (
    <div className="bg-card border border-border/50 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
      <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 border border-primary/20">
        <Icon className="h-6 w-6 text-primary" />
      </div>
      <h3 className="text-lg font-bold mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
    </div>
  );
}

export default function About() {
  const { config, loading: configLoading } = useSiteConfig();
  const { contributors, loading: contributorsLoading } = useContributors();
  useTrackVisit();

  const isLoading = useMinLoadingTime(configLoading || contributorsLoading);

  if (isLoading) {
    return <PageLoader />;
  }

  return (
    <div className="flex min-h-screen flex-col">

      
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-border/40 bg-secondary/20 pt-24 pb-16">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-primary/5 blur-[120px] rounded-full pointer-events-none" />
        <div className="mx-auto max-w-5xl px-4 relative z-10 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6 border border-primary/20">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
            </span>
            Community Initiative
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-6">
            Simplifying Class Routines
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            {config.about.description} We built this platform to make finding your daily class schedule as effortless as possible. No more digging through PDFs.
          </p>
        </div>
      </section>

      <main className="flex-1">
        {/* Features Section */}
        <section className="mx-auto max-w-5xl px-4 py-20">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold tracking-tight mb-4">Core Platform Features</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              A seamless experience powered by modern technology to bring you accurate data instantly.
            </p>
          </div>
          
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <FeatureCard
              icon={CalendarClock}
              title="Class Routine Sync"
              description="Automatically saves your batch and section so you never have to select them twice. Instant offline access."
            />
            <FeatureCard
              icon={Map}
              title="Empty Room Finder"
              description="Instantly locate vacant rooms for group studies or club meetings using real-time schedule cross-referencing."
            />
            <FeatureCard
              icon={UserCheck}
              title="Faculty Portal"
              description="Dedicated workspaces for teachers to manage their routines, upload study materials, and broadcast updates."
            />
          </div>
        </section>

        {/* Comprehensive User Guide Section */}
        <section className="border-t border-border/40 bg-card py-20">
          <div className="mx-auto max-w-5xl px-4">
            <div className="mb-16">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/10 text-blue-500 text-sm font-medium mb-4 border border-blue-500/20">
                <Info className="h-4 w-4" />
                Comprehensive Guide
              </div>
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4 text-foreground">How to Use the Website</h2>
              <p className="text-lg text-muted-foreground max-w-3xl leading-relaxed">
                We've built this platform with a ton of hidden features to make your academic life easier. If you're stuck or just want to learn what the app can do, read this guide!
              </p>
            </div>

            <div className="space-y-12">
              {/* Feature 1 */}
              <div className="flex flex-col md:flex-row gap-8 bg-background p-8 rounded-3xl border border-border/50 shadow-sm hover:shadow-md transition-shadow">
                <div className="shrink-0 flex items-center justify-center h-16 w-16 rounded-2xl bg-primary/10 text-primary border border-primary/20">
                  <CalendarClock className="h-8 w-8" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold mb-3">1. Finding Your Class Routine</h3>
                  <div className="space-y-3 text-muted-foreground leading-relaxed">
                    <p><strong>Goal:</strong> Check what classes you have today instantly.</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>Go to the <span className="text-foreground font-semibold">Routine</span> page from the menu.</li>
                      <li>Select your <span className="text-foreground font-semibold">Shift</span> (Day/Evening), <span className="text-foreground font-semibold">Batch</span>, and <span className="text-foreground font-semibold">Section</span>.</li>
                      <li>The app will automatically filter the massive routine file and show only your classes!</li>
                      <li><strong>Magic Trick:</strong> The website remembers your selection. The next time you open the app, your routine will load instantly without you clicking anything.</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Feature 2 */}
              <div className="flex flex-col md:flex-row gap-8 bg-background p-8 rounded-3xl border border-border/50 shadow-sm hover:shadow-md transition-shadow">
                <div className="shrink-0 flex items-center justify-center h-16 w-16 rounded-2xl bg-orange-500/10 text-orange-500 border border-orange-500/20">
                  <Map className="h-8 w-8" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold mb-3">2. Locating Empty Rooms</h3>
                  <div className="space-y-3 text-muted-foreground leading-relaxed">
                    <p><strong>Goal:</strong> Find a quiet, empty classroom to study or hang out in.</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>Go to the <span className="text-foreground font-semibold">Rooms</span> page from the menu.</li>
                      <li>The system automatically detects the current day and time, and instantly shows you which rooms are empty right now.</li>
                      <li>Want to plan for later? Use the day/time dropdowns to check room availability in the future.</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Feature 3 */}
              <div className="flex flex-col md:flex-row gap-8 bg-background p-8 rounded-3xl border border-border/50 shadow-sm hover:shadow-md transition-shadow">
                <div className="shrink-0 flex items-center justify-center h-16 w-16 rounded-2xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                  <UserCheck className="h-8 w-8" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold mb-3">3. Faculty Portal & Dashboard</h3>
                  <div className="space-y-3 text-muted-foreground leading-relaxed">
                    <p><strong>Goal:</strong> Allow teachers to manage their personalized schedules and upload materials.</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>Teachers can go to the <span className="text-foreground font-semibold">Faculty Login</span> page. Students can also view this page as a guest.</li>
                      <li>Once logged in, teachers access a powerful <span className="text-foreground font-semibold">Dashboard</span> where they see their personal routine across all batches they teach.</li>
                      <li>Teachers can manage their assigned rooms, view their specific registered courses, and upload study notes directly for students.</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Feature 4 */}
              <div className="flex flex-col md:flex-row gap-8 bg-background p-8 rounded-3xl border border-border/50 shadow-sm hover:shadow-md transition-shadow">
                <div className="shrink-0 flex items-center justify-center h-16 w-16 rounded-2xl bg-purple-500/10 text-purple-500 border border-purple-500/20">
                  <BookOpen className="h-8 w-8" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold mb-3">4. Study Notes & Registered Courses</h3>
                  <div className="space-y-3 text-muted-foreground leading-relaxed">
                    <p><strong>Goal:</strong> Access academic resources efficiently.</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>Check out the <span className="text-foreground font-semibold">Notes</span> page from the menu to find study materials, lecture slides, and PDF notes uploaded by faculty.</li>
                      <li>The <span className="text-foreground font-semibold">Registered Courses</span> page lists all active courses being taught in the current semester, including the course code, title, and assigned teacher.</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Feature 5 */}
              <div className="flex flex-col md:flex-row gap-8 bg-background p-8 rounded-3xl border border-border/50 shadow-sm hover:shadow-md transition-shadow">
                <div className="shrink-0 flex items-center justify-center h-16 w-16 rounded-2xl bg-cyan-500/10 text-cyan-500 border border-cyan-500/20">
                  <MonitorSmartphone className="h-8 w-8" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold mb-3">5. App Installation & Offline Mode</h3>
                  <div className="space-y-3 text-muted-foreground leading-relaxed">
                    <p><strong>Goal:</strong> Use the website like a native mobile app without internet.</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>This website is a Progressive Web App (PWA). If you are on a mobile browser (Chrome/Safari), look for the <strong>"Add to Home Screen"</strong> or <strong>"Install App"</strong> prompt.</li>
                      <li>Once installed, the app works <strong>offline</strong>! It caches the database so you can check your routine even when you don't have WiFi or mobile data.</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Feature 6 */}
              <div className="flex flex-col md:flex-row gap-8 bg-background p-8 rounded-3xl border border-border/50 shadow-sm hover:shadow-md transition-shadow">
                <div className="shrink-0 flex items-center justify-center h-16 w-16 rounded-2xl bg-zinc-500/10 text-zinc-500 border border-zinc-500/20">
                  <Settings className="h-8 w-8" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold mb-3">6. Settings & Notifications</h3>
                  <div className="space-y-3 text-muted-foreground leading-relaxed">
                    <p><strong>Goal:</strong> Customize the app experience.</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>Click the <span className="text-foreground font-semibold">Settings (Gear)</span> icon in the bottom menu (or top navigation). Here you can toggle between <strong>Light Mode</strong> and <strong>Dark Mode</strong>, or reset your local data cache if things act weird.</li>
                      <li>Click the <span className="text-foreground font-semibold">Bell</span> icon to view <strong>Broadcast Notifications</strong> from the admins (like unexpected holidays, exam schedules, etc).</li>
                    </ul>
                  </div>
                </div>
              </div>
              {/* Feature 7 */}
              <div className="flex flex-col md:flex-row gap-8 bg-background p-8 rounded-3xl border border-border/50 shadow-sm hover:shadow-md transition-shadow">
                <div className="shrink-0 flex items-center justify-center h-16 w-16 rounded-2xl bg-red-500/10 text-red-500 border border-red-500/20">
                  <Droplet className="h-8 w-8" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold mb-3">7. Blood Donors</h3>
                  <div className="space-y-3 text-muted-foreground leading-relaxed">
                    <p><strong>Goal:</strong> Find blood donors in emergency situations quickly.</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>Go to the <span className="text-foreground font-semibold">Blood Donors</span> page from the main menu.</li>
                      <li>You can search for donors by their blood group, location, or department.</li>
                      <li>You can also register yourself as a blood donor to help others in need!</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Feature 8 */}
              <div className="flex flex-col md:flex-row gap-8 bg-background p-8 rounded-3xl border border-border/50 shadow-sm hover:shadow-md transition-shadow">
                <div className="shrink-0 flex items-center justify-center h-16 w-16 rounded-2xl bg-blue-500/10 text-blue-500 border border-blue-500/20">
                  <Calculator className="h-8 w-8" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold mb-3">8. CGPA Calculator</h3>
                  <div className="space-y-3 text-muted-foreground leading-relaxed">
                    <p><strong>Goal:</strong> Calculate and track your semester CGPA effortlessly.</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>Open the <span className="text-foreground font-semibold">CGPA Calculator</span> from the menu.</li>
                      <li>Add your courses, credits, and expected or achieved grades.</li>
                      <li>The calculator instantly updates your total CGPA for the semester.</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Feature 9 */}
              <div className="flex flex-col md:flex-row gap-8 bg-background p-8 rounded-3xl border border-border/50 shadow-sm hover:shadow-md transition-shadow">
                <div className="shrink-0 flex items-center justify-center h-16 w-16 rounded-2xl bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">
                  <LinkIcon className="h-8 w-8" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold mb-3">9. Quick Links</h3>
                  <div className="space-y-3 text-muted-foreground leading-relaxed">
                    <p><strong>Goal:</strong> Access all essential university portals from one place.</p>
                    <ul className="list-disc list-inside space-y-1 ml-2">
                      <li>No need to bookmark multiple DIU websites. The <span className="text-foreground font-semibold">Quick Links</span> section has everything.</li>
                      <li>Directly jump to the Student Portal, BLC, Smart DIU, and other important university resources.</li>
                    </ul>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* Developers & Contributors Preview Section */}
        <section id="contributors" className="border-t border-border/40 bg-secondary/10 py-16 sm:py-20">
          <div className="mx-auto max-w-5xl px-4">
            <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-card via-card/90 to-primary/5 p-8 sm:p-12 shadow-sm flex flex-col md:flex-row items-center justify-between gap-8">
              <div className="max-w-xl text-center md:text-left space-y-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider">
                  <Users className="h-3.5 w-3.5" />
                  Community & Team
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                  Developers & Contributors
                </h2>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                  Meet the passionate students, engineers, and mentors who built and maintain DIUSync. Check out their profiles, roles, and open source contributions on our dedicated page.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-5 shrink-0">
                {/* Avatars Preview */}
                {contributors.length > 0 && (
                  <div className="flex -space-x-3 overflow-hidden p-1">
                    {contributors.slice(0, 5).map((c, i) => (
                      <div
                        key={c.id || i}
                        className="inline-block h-11 w-11 rounded-full ring-2 ring-background bg-secondary overflow-hidden shrink-0 shadow-xs"
                      >
                        {c.imageUrl ? (
                          <img src={c.imageUrl} alt={c.name} className="h-full w-full object-cover" />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center font-bold text-xs text-muted-foreground">
                            {c.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                      </div>
                    ))}
                    {contributors.length > 5 && (
                      <div className="inline-flex h-11 w-11 rounded-full ring-2 ring-background bg-primary/15 text-primary items-center justify-center text-xs font-bold shrink-0">
                        +{contributors.length - 5}
                      </div>
                    )}
                  </div>
                )}

                <Link
                  href="/contributor"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-all shadow-sm group"
                >
                  <span>Meet All Contributors</span>
                  <ExternalLink className="h-4 w-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </Link>
              </div>
            </div>
          
            {/* Community Support & Voluntary Contribution Section */}
            <div id="donate" className="scroll-mt-24 mt-12 p-6 sm:p-8 rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/5 via-card to-card text-left space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20 shadow-xs">
                  <HandHeart className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">Support Our Student Project</h3>
                  <p className="text-xs text-muted-foreground">Free, independent, and student-maintained academic infrastructure.</p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                DIUSync is operated voluntarily by engineering students without administrative funding. We cover cloud database hosting, real-time PDF parsing compute, and domain fees out of pocket. If you find DIUSync helpful in your university life, consider supporting the project by sharing it with classmates, submitting routine corrections, or volunteering as a contributor.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/feedback"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground font-semibold text-xs hover:bg-primary/90 transition-all shadow-xs"
                >
                  <HandHeart className="h-3.5 w-3.5" />
                  <span>Send Support or Feedback</span>
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-card text-foreground font-semibold text-xs hover:bg-secondary transition-all shadow-xs"
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>Contact Maintainers</span>
                </Link>
              </div>
            </div>

            {/* Contact Information (if any) */}
            {(config.contact.email || config.contact.phone) && (
              <div className="text-center mt-16 pt-12 border-t border-border/30">
                <h3 className="text-lg font-semibold mb-4">Get in Touch</h3>
                <div className="flex flex-col items-center gap-2 text-muted-foreground text-sm">
                  {config.contact.email && <p>{config.contact.email}</p>}
                  {config.contact.phone && <p>{config.contact.phone}</p>}
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
      
      <SiteFooter />
    </div>
  );
}
