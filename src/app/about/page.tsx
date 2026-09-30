"use client";

import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import { useSiteConfig, useContributors } from "@/lib/db";
import { Brain, Search, Shield, Code, Briefcase, ExternalLink, Info, BookOpen, Map, Settings, Bell, Download, MonitorSmartphone, GraduationCap, CalendarClock, UserCheck, Droplet, Calculator, Link as LinkIcon } from "lucide-react";
import { useMinLoadingTime } from "@/hooks/use-min-loading-time";
import { AboutSkeleton } from "@/components/skeletons/AboutSkeleton";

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
    return <AboutSkeleton />;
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

        {/* Developers & Contributors Section */}
        <section className="border-t border-border/40 bg-secondary/10 py-20">
          <div className="mx-auto max-w-5xl px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold tracking-tight mb-4">Developers & Contributors</h2>
              <p className="text-muted-foreground max-w-xl mx-auto">
                Meet the passionate people who built and maintain this platform for the students.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-10 max-w-5xl mx-auto mb-16">
              {/* Lead Developer Cards (Dynamic) */}
              {contributors.filter(c => c.isLead).map(lead => (
                <div key={lead.id} className="relative w-full max-w-5xl mx-auto col-span-full mb-12 group perspective-1000">
                  {/* Animated Background Glow */}
                  <div className="absolute -inset-1 bg-gradient-to-r from-primary/40 via-blue-500/40 to-purple-500/40 rounded-[3rem] blur-2xl opacity-60 group-hover:opacity-100 transition duration-1000 group-hover:scale-105"></div>
                  
                  <div className="relative bg-card/80 backdrop-blur-3xl border border-white/20 dark:border-white/10 rounded-[3rem] p-8 sm:p-14 shadow-[0_8px_30px_rgb(0,0,0,0.12)] overflow-hidden flex flex-col md:flex-row items-center md:items-start gap-10 sm:gap-16 group-hover:border-primary/50 transition-all duration-700 transform group-hover:-translate-y-1">
                    {/* Decorative Background Quote */}
                    <div className="absolute -top-12 -right-8 text-[250px] text-primary/5 font-serif font-black select-none pointer-events-none transform rotate-12 leading-none group-hover:scale-110 transition-transform duration-700">"</div>
                    <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-primary/10 rounded-full blur-[80px] pointer-events-none group-hover:bg-primary/20 transition-colors duration-700"></div>
                    
                    {/* Image Section */}
                    <div className="relative shrink-0 z-10 group/img">
                      <div className="absolute inset-0 bg-gradient-to-br from-primary to-purple-600 rounded-[2.5rem] transform rotate-6 group-hover/img:rotate-12 transition-transform duration-700 opacity-80 scale-105 blur-sm"></div>
                      <div className="absolute inset-0 bg-gradient-to-br from-primary to-purple-600 rounded-[2.5rem] transform rotate-6 group-hover/img:rotate-12 transition-transform duration-700 opacity-90"></div>
                      <div className="relative h-48 w-48 sm:h-64 sm:w-64 rounded-[2.5rem] overflow-hidden border-4 border-background bg-secondary shadow-2xl z-10 transition-transform duration-700 group-hover/img:-translate-y-3 group-hover/img:shadow-[0_20px_50px_rgba(0,0,0,0.3)]">
                        <img src={lead.imageUrl || "https://mustakim.iam.bd/assets/images/profile.jpg"} alt={lead.name} className="h-full w-full object-cover transition-transform duration-700 group-hover/img:scale-110" 
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23ccc"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>';
                          }}
                        />
                      </div>
                    </div>

                    {/* Content Section */}
                    <div className="flex-1 text-center md:text-left relative z-10 pt-2 md:pt-4">
                      <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-primary/10 text-primary text-xs sm:text-sm font-extrabold tracking-widest uppercase mb-6 border border-primary/20 shadow-sm backdrop-blur-md">
                        <span className="relative flex h-2.5 w-2.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary"></span>
                        </span>
                        {lead.role || "Lead Developer & UI/UX"}
                      </div>
                      
                      <h3 className="text-4xl sm:text-6xl font-black mb-4 tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-foreground via-foreground/90 to-primary drop-shadow-sm">
                        {lead.name}
                      </h3>
                      
                      {(lead.department || lead.batch) && (
                        <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-6">
                          {lead.department && (
                            <span className="text-sm font-bold bg-secondary/90 text-secondary-foreground px-4 py-1.5 rounded-xl border border-border/60 shadow-sm backdrop-blur-sm">
                              {lead.department}
                            </span>
                          )}
                          {lead.batch && (
                            <span className="text-sm font-bold bg-secondary/90 text-secondary-foreground px-4 py-1.5 rounded-xl border border-border/60 shadow-sm backdrop-blur-sm">
                              Batch {lead.batch}
                            </span>
                          )}
                        </div>
                      )}
                      
                      <p className="text-lg sm:text-xl text-muted-foreground/90 mb-10 leading-relaxed font-medium max-w-2xl italic">
                        "{lead.description || "Passionate frontend developer. Specializing in HTML, CSS & JS, transforming complex ideas into simple, beautiful, user-friendly designs."}"
                      </p>
                      
                      <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
                        {lead.linkedinUrl && (
                          <a href={lead.linkedinUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm text-white font-bold tracking-wide bg-[#0077b5] hover:bg-[#006097] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-[#0077b5]/30 px-6 py-3.5 rounded-2xl">
                            <Briefcase className="h-4 w-4" /> Connect on LinkedIn
                          </a>
                        )}
                        {lead.portfolioUrl && (
                          <a href={lead.portfolioUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm text-primary font-bold tracking-wide bg-primary/10 hover:bg-primary/20 border border-primary/20 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl px-6 py-3.5 rounded-2xl backdrop-blur-sm">
                            <ExternalLink className="h-4 w-4" /> View Portfolio
                          </a>
                        )}
                        {lead.githubUrl && (
                          <a href={lead.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm text-white dark:text-black font-bold tracking-wide bg-[#24292e] dark:bg-white hover:opacity-80 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl px-6 py-3.5 rounded-2xl">
                            <Code className="h-4 w-4" /> GitHub
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Advisors Section */}
            {contributors.filter(c => c.isAdvisor).length > 0 && (
              <div className="mb-20">
                <div className="flex flex-col items-center justify-center mb-10">
                    <div className="inline-flex items-center justify-center px-4 py-1.5 rounded-full bg-blue-500/10 text-blue-500 text-sm font-bold tracking-widest uppercase mb-4 border border-blue-500/20 shadow-sm">
                      Guidance & Mentorship
                    </div>
                  </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 sm:gap-8 max-w-6xl mx-auto">
                  {contributors.filter(c => c.isAdvisor).map((advisor) => (
                    <div key={advisor.id} className="group relative bg-card/40 backdrop-blur-2xl border border-border/50 hover:border-blue-500/50 rounded-3xl p-8 shadow-lg hover:shadow-2xl hover:shadow-blue-500/20 transition-all duration-500 overflow-hidden flex flex-col items-center text-center transform hover:-translate-y-2">
                      <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-blue-400 via-blue-500 to-indigo-500 opacity-80 group-hover:opacity-100 transition-opacity" />
                      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
                      
                      <div className="relative mb-6">
                        <div className="absolute inset-0 bg-blue-500/20 rounded-full blur-[25px] scale-125 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                        <div className="relative h-28 w-28 sm:h-32 sm:w-32 rounded-full overflow-hidden border-4 border-background bg-secondary shadow-xl z-10 transition-transform duration-500 group-hover:-translate-y-2 group-hover:shadow-2xl ring-4 ring-blue-500/10 group-hover:ring-blue-500/30">
                          {advisor.imageUrl ? (
                            <img src={advisor.imageUrl} alt={advisor.name} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center text-4xl font-black text-muted-foreground bg-secondary/50">
                              {(advisor.name || "?").charAt(0).toUpperCase()}
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div className="relative z-10 w-full flex-1 flex flex-col">
                        <div className="mb-4">
                          <span className="inline-block px-3 py-1 rounded-full bg-blue-500/10 text-blue-500 text-xs font-bold tracking-widest uppercase shadow-sm border border-blue-500/20 backdrop-blur-sm group-hover:bg-blue-500 group-hover:text-white transition-colors duration-500">
                            {advisor.role || "Advisor"}
                          </span>
                        </div>
                        
                        <h3 className="text-2xl sm:text-3xl font-extrabold mb-1 text-foreground group-hover:text-blue-500 transition-colors tracking-tight">{advisor.name}</h3>
                        {advisor.designation && (
                          <p className="text-sm font-semibold text-blue-500/90 mb-4">{advisor.designation}</p>
                        )}
                        
                        {(advisor.department || advisor.batch) && (
                          <div className="flex flex-wrap items-center justify-center gap-2 mb-5">
                            {advisor.department && (
                              <span className="text-xs font-bold bg-secondary/80 text-secondary-foreground px-3 py-1 rounded-lg border border-border/50 shadow-sm">
                                {advisor.department}
                              </span>
                            )}
                            {advisor.batch && (
                              <span className="text-xs font-bold bg-secondary/80 text-secondary-foreground px-3 py-1 rounded-lg border border-border/50 shadow-sm">
                                Batch {advisor.batch}
                              </span>
                            )}
                          </div>
                        )}

                        {advisor.description && (
                          <p className="text-sm text-muted-foreground/80 mb-8 leading-relaxed line-clamp-3 font-medium">
                            {advisor.description}
                          </p>
                        )}
                        
                        <div className="flex items-center justify-center gap-4 mt-auto pt-6 border-t border-border/40">
                          {advisor.githubUrl && (
                            <a href={advisor.githubUrl} target="_blank" rel="noreferrer" className="flex items-center justify-center h-11 w-11 bg-secondary/50 text-muted-foreground hover:text-foreground hover:bg-secondary border border-transparent hover:border-border rounded-full transition-all hover:-translate-y-1 hover:shadow-md">
                              <Code className="h-5 w-5" />
                            </a>
                          )}
                          {advisor.linkedinUrl && (
                            <a href={advisor.linkedinUrl} target="_blank" rel="noreferrer" className="flex items-center justify-center h-11 w-11 bg-[#0077b5]/5 text-[#0077b5] hover:bg-[#0077b5]/10 border border-transparent hover:border-[#0077b5]/20 rounded-full transition-all hover:-translate-y-1 hover:shadow-md">
                              <Briefcase className="h-5 w-5" />
                            </a>
                          )}
                          {advisor.portfolioUrl && (
                            <a href={advisor.portfolioUrl} target="_blank" rel="noreferrer" className="flex items-center justify-center h-11 w-11 bg-blue-500/5 text-blue-500 hover:bg-blue-500/10 border border-transparent hover:border-blue-500/20 rounded-full transition-all hover:-translate-y-1 hover:shadow-md">
                              <ExternalLink className="h-5 w-5" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Dynamic Contributors (excluding leads and advisors) */}
            {contributors.filter(c => !c.isLead && !c.isAdvisor).length > 0 && (
              <div className="mb-12">
                <div className="flex flex-col items-center justify-center mb-10">
                    <div className="inline-flex items-center justify-center px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-bold tracking-widest uppercase mb-4 border border-primary/20 shadow-sm">
                      Amazing Team
                    </div>
                  </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 sm:gap-8 max-w-6xl mx-auto">
                  {contributors.filter(c => !c.isLead && !c.isAdvisor).map((contributor) => (
                    <div key={contributor.id} className="group relative bg-card/40 backdrop-blur-2xl border border-border/50 hover:border-primary/50 rounded-3xl p-8 shadow-lg hover:shadow-2xl hover:shadow-primary/20 transition-all duration-500 overflow-hidden flex flex-col items-center text-center transform hover:-translate-y-2">
                      <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-primary/80 via-primary to-purple-500 opacity-80 group-hover:opacity-100 transition-opacity" />
                      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
                      
                      <div className="relative mb-6">
                        <div className="absolute inset-0 bg-primary/20 rounded-full blur-[25px] scale-125 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                        <div className="relative h-28 w-28 sm:h-32 sm:w-32 rounded-full overflow-hidden border-4 border-background bg-secondary shadow-xl z-10 transition-transform duration-500 group-hover:-translate-y-2 group-hover:shadow-2xl ring-4 ring-primary/10 group-hover:ring-primary/30">
                          {contributor.imageUrl ? (
                            <img src={contributor.imageUrl} alt={contributor.name} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center text-4xl font-black text-muted-foreground bg-secondary/50">
                              {(contributor.name || "?").charAt(0).toUpperCase()}
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div className="relative z-10 w-full flex-1 flex flex-col">
                        <div className="mb-4">
                          <span className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold tracking-widest uppercase shadow-sm border border-primary/20 backdrop-blur-sm group-hover:bg-primary group-hover:text-primary-foreground transition-colors duration-500">
                            {contributor.role}
                          </span>
                        </div>
                        
                        <h3 className="text-2xl sm:text-3xl font-extrabold mb-3 text-foreground group-hover:text-primary transition-colors tracking-tight">{contributor.name}</h3>
                        
                        {(contributor.department || contributor.batch) && (
                          <div className="flex flex-wrap items-center justify-center gap-2 mb-5">
                            {contributor.department && (
                              <span className="text-xs font-bold bg-secondary/80 text-secondary-foreground px-3 py-1 rounded-lg border border-border/50 shadow-sm">
                                {contributor.department}
                              </span>
                            )}
                            {contributor.batch && (
                              <span className="text-xs font-bold bg-secondary/80 text-secondary-foreground px-3 py-1 rounded-lg border border-border/50 shadow-sm">
                                Batch {contributor.batch}
                              </span>
                            )}
                          </div>
                        )}

                        {contributor.description && (
                          <p className="text-sm text-muted-foreground/80 mb-8 leading-relaxed line-clamp-3 font-medium">
                            {contributor.description}
                          </p>
                        )}
                        
                        <div className="flex items-center justify-center gap-4 mt-auto pt-6 border-t border-border/40">
                          {contributor.githubUrl && (
                            <a href={contributor.githubUrl} target="_blank" rel="noreferrer" className="flex items-center justify-center h-11 w-11 bg-secondary/50 text-muted-foreground hover:text-foreground hover:bg-secondary border border-transparent hover:border-border rounded-full transition-all hover:-translate-y-1 hover:shadow-md">
                              <Code className="h-5 w-5" />
                            </a>
                          )}
                          {contributor.linkedinUrl && (
                            <a href={contributor.linkedinUrl} target="_blank" rel="noreferrer" className="flex items-center justify-center h-11 w-11 bg-[#0077b5]/5 text-[#0077b5] hover:bg-[#0077b5]/10 border border-transparent hover:border-[#0077b5]/20 rounded-full transition-all hover:-translate-y-1 hover:shadow-md">
                              <Briefcase className="h-5 w-5" />
                            </a>
                          )}
                          {contributor.portfolioUrl && (
                            <a href={contributor.portfolioUrl} target="_blank" rel="noreferrer" className="flex items-center justify-center h-11 w-11 bg-primary/5 text-primary hover:bg-primary/10 border border-transparent hover:border-primary/20 rounded-full transition-all hover:-translate-y-1 hover:shadow-md">
                              <ExternalLink className="h-5 w-5" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          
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
