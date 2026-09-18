"use client";
import { SiteHeader } from "@/components/SiteHeader";
import { useTrackVisit } from "@/lib/analytics";
import { SiteFooter } from "@/components/SiteFooter";
import { useSiteConfig, useContributors } from "@/lib/db";
import { Brain, Search, Shield, Code, Briefcase, ExternalLink } from "lucide-react";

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
  const { config } = useSiteConfig();
  const { contributors } = useContributors();
  useTrackVisit();

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      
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
            <h2 className="text-3xl font-bold tracking-tight mb-4">How It Works</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              A seamless experience powered by modern technology to bring you accurate routine data instantly.
            </p>
          </div>
          
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {config.features.map((feature, idx) => (
              <FeatureCard
                key={idx}
                icon={idx === 0 ? Code : idx === 1 ? Search : Shield} // Simple fallback mapping
                title={feature.title}
                description={feature.description}
              />
            ))}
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

            <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto mb-12">
              {/* Lead Developer Cards (Dynamic) */}
              {contributors.filter(c => c.isLead).map(lead => (
                <div key={lead.id} className="relative w-full max-w-5xl mx-auto col-span-full mb-12 group">
                  {/* Animated Background Glow */}
                  <div className="absolute -inset-1 bg-gradient-to-r from-primary/30 via-blue-500/30 to-purple-500/30 rounded-[3rem] blur-xl opacity-50 group-hover:opacity-100 transition duration-700"></div>
                  
                  <div className="relative bg-card/90 backdrop-blur-2xl border border-white/20 dark:border-white/5 rounded-[3rem] p-8 sm:p-12 shadow-2xl overflow-hidden flex flex-col md:flex-row items-center md:items-start gap-8 sm:gap-14">
                    {/* Decorative Background Quote */}
                    <div className="absolute -top-12 -right-8 text-[250px] text-primary/5 font-serif font-black select-none pointer-events-none transform rotate-12 leading-none">"</div>
                    <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-primary/10 rounded-full blur-[80px] pointer-events-none"></div>
                    
                    {/* Image Section */}
                    <div className="relative shrink-0 z-10 group/img perspective-1000">
                      <div className="absolute inset-0 bg-gradient-to-br from-blue-500 to-purple-600 rounded-[2.5rem] transform rotate-6 group-hover/img:rotate-12 transition-transform duration-500 opacity-70"></div>
                      <div className="relative h-44 w-44 sm:h-56 sm:w-56 rounded-[2.5rem] overflow-hidden border-4 border-background bg-secondary shadow-xl z-10 transition-transform duration-500 group-hover/img:-translate-y-2 group-hover/img:shadow-2xl">
                        <img src={lead.imageUrl || "https://mustakim.iam.bd/assets/images/profile.jpg"} alt={lead.name} className="h-full w-full object-cover transition-transform duration-700 group-hover/img:scale-110" 
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23ccc"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>';
                          }}
                        />
                      </div>
                    </div>

                    {/* Content Section */}
                    <div className="flex-1 text-center md:text-left relative z-10 pt-2 md:pt-4">
                      <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-extrabold tracking-widest uppercase mb-6 border border-primary/20 shadow-sm backdrop-blur-sm">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                        </span>
                        {lead.role || "Lead Developer & UI/UX"}
                      </div>
                      
                      <h3 className="text-3xl sm:text-5xl font-extrabold mb-5 tracking-tight text-foreground">
                        {lead.name}
                      </h3>
                      
                      <p className="text-base sm:text-lg text-muted-foreground mb-8 leading-relaxed font-medium max-w-2xl italic">
                        "{lead.description || "Passionate frontend developer. Specializing in HTML, CSS & JS, transforming complex ideas into simple, beautiful, user-friendly designs."}"
                      </p>
                      
                      <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
                        {lead.linkedinUrl && (
                          <a href={lead.linkedinUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm text-white font-bold tracking-wide bg-[#0077b5] hover:bg-[#006097] transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-[#0077b5]/30 px-6 py-3.5 rounded-2xl">
                            <Briefcase className="h-4 w-4" /> Connect on LinkedIn
                          </a>
                        )}
                        {lead.portfolioUrl && (
                          <a href={lead.portfolioUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm text-primary font-bold tracking-wide bg-primary/10 hover:bg-primary/20 border border-primary/20 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg px-6 py-3.5 rounded-2xl">
                            <ExternalLink className="h-4 w-4" /> View Portfolio
                          </a>
                        )}
                        {lead.githubUrl && (
                          <a href={lead.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm text-white dark:text-black font-bold tracking-wide bg-[#24292e] dark:bg-white hover:opacity-80 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg px-6 py-3.5 rounded-2xl">
                            <Code className="h-4 w-4" /> GitHub
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {/* Dynamic Contributors (excluding leads) */}
              {contributors.filter(c => !c.isLead).map((contributor) => (
                <div key={contributor.id} className="group relative bg-card border border-border/50 hover:border-primary/30 rounded-3xl p-6 sm:p-8 shadow-sm hover:shadow-xl hover:shadow-primary/5 active:scale-[0.98] transition-all duration-300 flex flex-col sm:flex-row gap-6 sm:gap-8 items-center sm:items-start overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-[50px] pointer-events-none group-hover:bg-primary/10 transition-colors duration-500" />
                  
                  <div className="relative h-24 w-24 sm:h-28 sm:w-28 shrink-0 rounded-[1.5rem] overflow-hidden border-2 border-background bg-secondary shadow-md flex items-center justify-center text-4xl font-black text-muted-foreground transition-transform duration-500 group-hover:-translate-y-1 group-hover:shadow-lg">
                    {contributor.imageUrl ? (
                      <img src={contributor.imageUrl} alt={contributor.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
                    ) : (
                      (contributor.name || "?").charAt(0).toUpperCase()
                    )}
                  </div>
                  
                  <div className="text-center sm:text-left flex-1 z-10 pt-1">
                    <div className="inline-block px-3 py-1 rounded-full bg-secondary border border-border/50 text-secondary-foreground text-[10px] sm:text-xs font-bold tracking-wider uppercase mb-3 shadow-sm">
                      {contributor.role}
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold mb-2 group-hover:text-primary transition-colors">{contributor.name}</h3>
                    
                    {contributor.description && (
                      <p className="text-sm text-muted-foreground mb-4 leading-relaxed line-clamp-3 italic">
                        "{contributor.description}"
                      </p>
                    )}
                    
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 mt-auto pt-2">
                      {contributor.githubUrl && (
                        <a href={contributor.githubUrl} target="_blank" rel="noreferrer" className="flex items-center justify-center h-10 w-10 text-muted-foreground hover:text-foreground hover:bg-secondary border border-transparent hover:border-border rounded-xl transition-all shadow-sm hover:shadow-md">
                          <Code className="h-4 w-4" />
                        </a>
                      )}
                      {contributor.linkedinUrl && (
                        <a href={contributor.linkedinUrl} target="_blank" rel="noreferrer" className="flex items-center justify-center h-10 w-10 text-[#0077b5] bg-[#0077b5]/5 hover:bg-[#0077b5]/10 border border-transparent hover:border-[#0077b5]/20 rounded-xl transition-all shadow-sm hover:shadow-md">
                          <Briefcase className="h-4 w-4" />
                        </a>
                      )}
                      {contributor.portfolioUrl && (
                        <a href={contributor.portfolioUrl} target="_blank" rel="noreferrer" className="flex items-center justify-center h-10 w-10 text-primary bg-primary/5 hover:bg-primary/10 border border-transparent hover:border-primary/20 rounded-xl transition-all shadow-sm hover:shadow-md">
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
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
