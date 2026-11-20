"use client";

import { ReactNode, useState, useEffect } from "react";
import {
  Drawer,
  DrawerContent,
  DrawerTrigger,
  DrawerTitle,
  DrawerDescription,
  DrawerClose
} from "@/components/ui/drawer";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { useDepartments, useActiveVersionId, useDirectory, fetchDbRest } from "@/lib/db";
import {
  Calendar,
  Clock,
  Megaphone,
  Bell,
  Users,
  AlertTriangle,
  Sparkles,
  Check,
  X,
  ChevronRight,
  ShieldCheck,
  Send,
  Building2,
  GraduationCap
} from "lucide-react";
import { auth, db } from "@/lib/firebase";
import { GoogleAuthProvider, signInWithPopup, onAuthStateChanged, User } from "firebase/auth";
import { ref, push, serverTimestamp, onValue, get } from "firebase/database";
import { SiGoogle } from "react-icons/si";
import { FaTelegramPlane, FaFacebookMessenger, FaDiscord, FaWhatsapp, FaGlobe } from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { getFriendlyErrorMessage } from "@/lib/friendly-errors";

type Step = 'intro' | 'login' | 'personal' | 'form' | 'success';

export function CRAccessModal({
  children,
  open: controlledOpen,
  onOpenChange: setControlledOpen
}: {
  children?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [step, setStep] = useState<Step>('intro');
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const [existingRequest, setExistingRequest] = useState<any>(null);

  // Form states
  const [personalName, setPersonalName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [personalPhone, setPersonalPhone] = useState("");
  const [personalWhatsapp, setPersonalWhatsapp] = useState("");
  const [facebookId, setFacebookId] = useState("");
  const [telegramNumber, setTelegramNumber] = useState("");
  const [department, setDepartment] = useState("");
  const [batch, setBatch] = useState("");
  const [section, setSection] = useState("");

  useEffect(() => {
    let unsubscribeDb: (() => void) | undefined;
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      if (unsubscribeDb) {
        unsubscribeDb();
        unsubscribeDb = undefined;
      }
      setUser(currentUser);
      if (currentUser) {
        const requestsRef = ref(db, 'crRequests');
        unsubscribeDb = onValue(
          requestsRef,
          (snapshot) => {
            if (snapshot.exists()) {
              const data = snapshot.val();
              const reqs = Object.values(data) as any[];
              const myReq = reqs.find((r) => r.userEmail === currentUser.email);
              if (myReq) {
                setExistingRequest(myReq);
                if (myReq.status === 'pending') {
                  setSection(myReq.section);
                }
              } else {
                setExistingRequest(null);
              }
            } else {
              setExistingRequest(null);
            }
          },
          (err) => {
            console.warn("CRAccessModal crRequests listener error:", err);
          }
        );
      } else {
        setExistingRequest(null);
      }
    });
    return () => {
      unsubscribeAuth();
      if (unsubscribeDb) unsubscribeDb();
    };
  }, []);

  const handleOpenChange = (isOpen: boolean) => {
    if (!isControlled) {
      setInternalOpen(isOpen);
    }
    if (setControlledOpen) {
      setControlledOpen(isOpen);
    }

    if (!isOpen) {
      setTimeout(() => {
        if (existingRequest?.status === 'pending') {
          setStep('success');
        } else {
          setStep('intro');
        }
        setPersonalName("");
        setStudentId("");
        setPersonalPhone("");
        setPersonalWhatsapp("");
        setFacebookId("");
        setTelegramNumber("");
        setDepartment("");
        setBatch("");
        setSection("");
      }, 300);
    }
  };

  const handleRequestClick = () => {
    if (existingRequest?.status === 'approved') {
      handleOpenChange(false);
    } else if (existingRequest?.status === 'pending') {
      setStep('success');
    } else if (user) {
      setStep('personal');
    } else {
      setStep('login');
    }
  };

  const handleLogin = async () => {
    try {
      setLoading(true);
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      const res = await signInWithPopup(auth, provider);

      try {
        const banSnap = await get(ref(db, `banned_users/${res.user.uid}`));
        if (banSnap.exists() && (banSnap.val()?.banned === true || banSnap.val()?.status === "banned")) {
          await auth.signOut();
          sessionStorage.setItem("account_restricted", "true");
          window.dispatchEvent(new CustomEvent("diu:account-restricted", { detail: { email: res.user.email } }));
          handleOpenChange(false);
          return;
        }
      } catch {
        // Safe ignore if banned_users query fails
      }

      const snapshot = await get(ref(db, 'crRequests'));
      if (snapshot.exists()) {
        const reqs = Object.values(snapshot.val()) as any[];
        const myReq = reqs.find((r) => r.userEmail === res.user.email);
        if (myReq) {
          if (myReq.status === 'approved') {
            handleOpenChange(false);
            return;
          } else if (myReq.status === 'pending') {
            setStep('success');
            return;
          }
        }
      }

      setStep('personal');
    } catch (error) {
      console.error("Login failed:", error);
      toast.error(getFriendlyErrorMessage(error, "Sign-in was not completed. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitRequest = async () => {
    if (!department || !batch || !section || !user) return;

    try {
      setLoading(true);
      const requestsRef = ref(db, 'crRequests');
      await push(requestsRef, {
        userId: user.uid,
        userName: personalName || user.displayName,
        userEmail: user.email,
        userPhoto: user.photoURL,
        studentId,
        personalPhone,
        personalWhatsapp,
        facebookId,
        telegramNumber,
        department,
        batch,
        section,
        status: 'pending',
        createdAt: serverTimestamp()
      });
      setStep('success');
    } catch (error) {
      console.error("Failed to submit request:", error);
      toast.error(getFriendlyErrorMessage(error, "Failed to submit request. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  // Animation variants
  const stepVariants = {
    hidden: { opacity: 0, x: 20 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.3, ease: "easeOut" } },
    exit: { opacity: 0, x: -20, transition: { duration: 0.2, ease: "easeIn" } }
  };

  return (
    <Drawer open={open} onOpenChange={handleOpenChange}>
      {children && (
        <DrawerTrigger asChild>
          {children}
        </DrawerTrigger>
      )}
      <DrawerContent className="bg-card border-border text-foreground flex flex-col h-auto max-h-[92vh] px-4 sm:px-6 outline-none max-w-lg mx-auto w-full overflow-hidden rounded-t-[24px] shadow-2xl">
        <div className="absolute top-4 left-4 z-50">
          <DrawerClose className="p-2 bg-secondary hover:bg-secondary/80 rounded-[8px] transition-colors border border-border">
            <X className="w-5 h-5" />
          </DrawerClose>
        </div>

        <div className="flex-1 overflow-y-auto hide-scrollbar pt-12 pb-8 px-2 sm:px-3 relative z-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              variants={stepVariants as any}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="w-full"
            >
              {step === 'intro' && (
                <IntroStep onRequestClick={handleRequestClick} />
              )}

              {step === 'login' && (
                <LoginStep onLogin={handleLogin} loading={loading} />
              )}

              {step === 'personal' && (
                <PersonalDetailsStep
                  name={personalName}
                  setName={setPersonalName}
                  studentId={studentId}
                  setStudentId={setStudentId}
                  phone={personalPhone}
                  setPhone={setPersonalPhone}
                  whatsapp={personalWhatsapp}
                  setWhatsapp={setPersonalWhatsapp}
                  facebookId={facebookId}
                  setFacebookId={setFacebookId}
                  telegramNumber={telegramNumber}
                  setTelegramNumber={setTelegramNumber}
                  onNext={() => setStep('form')}
                />
              )}

              {step === 'form' && (
                <FormStep
                  department={department}
                  setDepartment={setDepartment}
                  batch={batch}
                  setBatch={setBatch}
                  section={section}
                  setSection={setSection}
                  onSubmit={handleSubmitRequest}
                  loading={loading}
                />
              )}

              {step === 'success' && (
                <SuccessStep section={section} onClose={() => handleOpenChange(false)} />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

function IntroStep({ onRequestClick }: { onRequestClick: () => void }) {
  const container: any = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };
  const item: any = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="flex flex-col">
      <motion.div variants={item} className="flex flex-col items-center text-center mb-6">
        <div className="w-14 h-14 bg-secondary border border-border rounded-[12px] flex items-center justify-center mb-4 text-foreground">
          <Sparkles className="w-7 h-7" />
        </div>
        <DrawerTitle className="text-2xl font-display font-bold tracking-tight mb-2 text-foreground">
          Get CR Access
        </DrawerTitle>
        <DrawerDescription className="text-muted-foreground text-sm max-w-xs mx-auto mb-4 leading-relaxed">
          Unlock powerful section management and announcement tools for your batch.
        </DrawerDescription>
        <div className="bg-secondary border border-border text-muted-foreground text-[11px] font-mono font-semibold px-3 py-1 rounded-[8px] uppercase tracking-wider">
          DIU Sync CR Features
        </div>
      </motion.div>

      <motion.div variants={item} className="space-y-3 mb-6">
        <FeatureItem
          icon={<Calendar className="w-5 h-5 text-blue-500" />}
          iconBg="bg-blue-500/10 border-blue-500/20"
          title="Manage Class Updates"
          description="Cancel, reschedule, or add makeup classes instantly."
        />
        <FeatureItem
          icon={<Clock className="w-5 h-5 text-purple-500" />}
          iconBg="bg-purple-500/10 border-purple-500/20"
          title="Add Exams & Deadlines"
          description="Post upcoming lab evaluations, exams, and quiz dates."
        />
        <FeatureItem
          icon={<Megaphone className="w-5 h-5 text-indigo-500" />}
          iconBg="bg-indigo-500/10 border-indigo-500/20"
          title="Send Announcements"
          description="Broadcast important notices to your entire section."
        />
      </motion.div>

      <motion.div variants={item} className="bg-card/50 backdrop-blur-xl rounded-2xl p-4 flex items-center justify-between mb-4 border border-border/50 shadow-sm relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-bl-full translate-x-4 -translate-y-4 group-hover:scale-110 transition-transform duration-700" />
        <div className="flex items-center gap-2 relative z-10">
          <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-xs font-bold text-primary-foreground shadow-lg shadow-primary/30">1</div>
          <span className="text-xs font-semibold">Submit</span>
        </div>
        <ChevronRight className="w-4 h-4 text-muted-foreground relative z-10" />
        <div className="flex items-center gap-2 opacity-60 relative z-10">
          <div className="w-6 h-6 rounded-full bg-secondary flex items-center justify-center text-xs font-bold text-secondary-foreground">2</div>
          <span className="text-xs font-medium">Verification</span>
        </div>
        <ChevronRight className="w-4 h-4 text-muted-foreground opacity-60 relative z-10" />
        <div className="flex items-center gap-2 opacity-60 relative z-10">
          <div className="w-6 h-6 rounded-full bg-secondary flex items-center justify-center text-xs font-bold text-secondary-foreground">3</div>
          <span className="text-xs font-medium">Activated</span>
        </div>
      </motion.div>

      <motion.div variants={item} className="bg-destructive/10 border border-destructive/20 rounded-2xl p-4 flex items-start gap-3 mb-6 shadow-sm">
        <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
        <p className="text-xs font-medium text-destructive/90 leading-relaxed">
          CR Access is strictly for officially elected CRs. Misuse may result in an account ban.
        </p>
      </motion.div>

      <motion.button
        variants={item}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={onRequestClick}
        className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold py-4 rounded-2xl flex items-center justify-center gap-2 transition-all shadow-xl shadow-primary/25 relative overflow-hidden group"
      >
        <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
        <Sparkles className="w-5 h-5 relative z-10" />
        <span className="relative z-10 text-base">Request CR Access</span>
      </motion.button>
    </motion.div>
  );
}

function PersonalDetailsStep({
  name, setName,
  studentId, setStudentId,
  phone, setPhone,
  whatsapp, setWhatsapp,
  facebookId, setFacebookId,
  telegramNumber, setTelegramNumber,
  onNext
}: {
  name: string, setName: (v: string) => void,
  studentId: string, setStudentId: (v: string) => void,
  phone: string, setPhone: (v: string) => void,
  whatsapp: string, setWhatsapp: (v: string) => void,
  facebookId: string, setFacebookId: (v: string) => void,
  telegramNumber: string, setTelegramNumber: (v: string) => void,
  onNext: () => void
}) {
  const isFormValid = name.trim() && studentId.trim() && phone.trim() && whatsapp.trim();

  return (
    <div className="flex flex-col items-center">
      <DrawerTitle className="text-2xl font-display font-bold mb-2 text-foreground">
        Personal Details
      </DrawerTitle>
      <DrawerDescription className="text-muted-foreground text-sm text-center max-w-sm mb-6">
        Enter your verifiable information
      </DrawerDescription>

      <div className="w-full space-y-4 mb-8">
        <InputField label="Full Name" value={name} onChange={setName} placeholder="John Doe" />
        <InputField label="Student ID" value={studentId} onChange={setStudentId} placeholder="232-35-XXX" />
        <InputField label="Phone Number" value={phone} onChange={setPhone} type="tel" placeholder="01XXXXXXXXX" />

        <div className="grid grid-cols-2 gap-4">
          <InputField label="WhatsApp" value={whatsapp} onChange={setWhatsapp} type="tel" placeholder="01XXXXXXXXX" highlightColor="emerald" />
          <InputField label="Telegram" value={telegramNumber} onChange={setTelegramNumber} type="tel" placeholder="01XXXXXXXXX" highlightColor="blue" />
        </div>

        <InputField label="Facebook Profile" value={facebookId} onChange={setFacebookId} type="url" placeholder="https://facebook.com/user" highlightColor="indigo" />
      </div>

      <motion.button
        whileHover={isFormValid ? { scale: 1.01 } : {}}
        whileTap={isFormValid ? { scale: 0.99 } : {}}
        onClick={onNext}
        disabled={!isFormValid}
        className="w-full bg-foreground disabled:opacity-50 disabled:cursor-not-allowed hover:bg-foreground/90 text-background font-medium py-3 rounded-[8px] flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer"
      >
        Continue
        <ChevronRight className="w-4 h-4" />
      </motion.button>
    </div>
  );
}

function InputField({ label, value, onChange, placeholder, type = "text", highlightColor = "primary" }: any) {
  const getGlowClasses = () => {
    switch (highlightColor) {
      case 'emerald': return 'focus:border-emerald-500/50 focus:ring-emerald-500/20';
      case 'blue': return 'focus:border-blue-500/50 focus:ring-blue-500/20';
      case 'indigo': return 'focus:border-indigo-500/50 focus:ring-indigo-500/20';
      default: return 'focus:border-primary/50 focus:ring-primary/20';
    }
  };

  const getLabelColor = () => {
    switch (highlightColor) {
      case 'emerald': return 'text-emerald-500';
      case 'blue': return 'text-blue-500';
      case 'indigo': return 'text-indigo-500';
      default: return 'text-primary';
    }
  };

  return (
    <div className="space-y-1.5 group">
      <label className={`text-[11px] font-bold uppercase tracking-wider ml-1 transition-colors ${getLabelColor()}`}>
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full bg-secondary/50 border border-border/50 rounded-xl py-3.5 px-4 text-sm text-foreground focus:outline-none focus:ring-4 focus:bg-secondary/80 transition-all shadow-sm ${getGlowClasses()}`}
      />
    </div>
  );
}

function LoginStep({ onLogin, loading }: { onLogin: () => void, loading: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center justify-center text-center py-8"
    >
      <div className="relative mb-6">
        <div className="w-16 h-16 bg-secondary border border-border rounded-[12px] flex items-center justify-center text-foreground">
          <ShieldCheck className="w-8 h-8" />
        </div>
      </div>

      <h3 className="text-2xl font-display font-bold mb-3 tracking-tight text-foreground">Authentication Required</h3>
      <p className="text-muted-foreground text-sm max-w-sm mb-8 leading-relaxed">
        Please sign in with your official university email to continue.
      </p>

      <div className="w-full bg-secondary/40 border border-border rounded-[12px] p-4 mb-8 flex items-start gap-3 text-left shadow-xs">
        <AlertTriangle className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />
        <p className="text-xs font-medium text-muted-foreground leading-relaxed">
          You must log in using your university-provided email address (e.g. 232-35-001@diu.edu.bd). Personal emails will be rejected.
        </p>
      </div>

      <motion.button
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        onClick={onLogin}
        disabled={loading}
        className="w-full px-6 bg-foreground hover:bg-foreground/90 text-background font-medium py-3 rounded-[8px] flex items-center justify-center gap-2.5 transition-all shadow-xs disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
      >
        <SiGoogle className="w-4 h-4" />
        {loading ? "Signing in..." : "Continue with Google"}
      </motion.button>
    </motion.div>
  );
}

function FormStep({
  department, setDepartment,
  batch, setBatch,
  section, setSection,
  onSubmit, loading
}: any) {
  const isFormValid = department.trim() && batch.trim() && section.trim();

  const { departments, loading: deptLoading } = useDepartments();
  const { versionId } = useActiveVersionId(department);
  const { directory, loading: dirLoading } = useDirectory(versionId);

  const batches = Object.keys(directory || {});
  const sections = directory?.[batch] || [];

  return (
    <div className="flex flex-col py-4">
      <div className="text-center mb-8">
        <DrawerTitle className="text-2xl font-display font-bold mb-2 text-foreground">Class Details</DrawerTitle>
        <DrawerDescription className="text-muted-foreground text-sm">Select the batch and section you represent</DrawerDescription>
      </div>

      <div className="space-y-5 mb-10">
        <SelectField
          label="Department"
          icon={<Building2 className="w-5 h-5 text-primary" />}
          value={department}
          onChange={(val: any) => { setDepartment(val); setBatch(""); setSection(""); }}
          options={departments.map(d => ({ value: d.id, label: d.name }))}
          placeholder="Select Department"
          disabled={deptLoading}
        />

        <SelectField
          label="Batch"
          icon={<GraduationCap className="w-5 h-5 text-primary" />}
          value={batch}
          onChange={(val: any) => { setBatch(val); setSection(""); }}
          options={batches.map(b => ({ value: b, label: `Batch ${b}` }))}
          placeholder={dirLoading ? "Loading..." : "Select Batch"}
          disabled={!department || batches.length === 0}
        />

        <SelectField
          label="Section"
          icon={<Users className="w-5 h-5 text-primary" />}
          value={section}
          onChange={setSection}
          options={sections.map(s => ({ value: s, label: `Section ${s}` }))}
          placeholder="Select Section"
          disabled={!batch || sections.length === 0}
        />
      </div>

      <motion.button
        whileHover={isFormValid && !loading ? { scale: 1.02 } : {}}
        whileTap={isFormValid && !loading ? { scale: 0.98 } : {}}
        onClick={onSubmit}
        disabled={!isFormValid || loading}
        className="w-full bg-primary disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary/90 text-primary-foreground font-bold py-4 rounded-2xl flex items-center justify-center gap-2 transition-all shadow-xl shadow-primary/20"
      >
        <Send className="w-5 h-5" />
        {loading ? "Submitting..." : "Submit Request"}
      </motion.button>
    </div>
  );
}

function SelectField({ label, icon, value, onChange, options, placeholder, disabled }: any) {
  return (
    <div className="space-y-1.5">
      <label className="text-[11px] font-bold uppercase tracking-wider text-primary ml-1">{label}</label>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger className="w-full bg-secondary/50 border border-border/50 py-6 text-sm text-foreground rounded-xl pl-4 pr-4 hover:border-primary/50 hover:bg-secondary/80 focus:ring-4 focus:ring-primary/20 transition-all disabled:opacity-50 shadow-sm h-[56px]">
          <div className="flex items-center gap-3">
            {icon}
            <SelectValue placeholder={placeholder} />
          </div>
        </SelectTrigger>
        <SelectContent className="max-h-[300px] bg-background/95 backdrop-blur-xl border-border/50 shadow-xl rounded-xl">
          {options.map((opt: any) => (
            <SelectItem key={opt.value} value={opt.value} className="cursor-pointer focus:bg-primary/10 rounded-lg my-1">
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function SuccessStep({ section, onClose }: { section: string, onClose: () => void }) {
  const [fastTrackLinks, setFastTrackLinks] = useState<any[]>([]);
  const [communityLinks, setCommunityLinks] = useState<any[]>([]);

  useEffect(() => {
    let isActive = true;
    let settled = false;
    const timer = setTimeout(async () => {
      if (settled) return;
      try {
        const restVal = await fetchDbRest<{ fastTrackLinks?: any[]; communityLinks?: any[] }>('crSettings', 5000);
        if (!isActive || settled || !restVal) return;
        setFastTrackLinks(restVal.fastTrackLinks || []);
        setCommunityLinks(restVal.communityLinks || []);
      } catch (err) {
        console.warn("CR settings REST fallback failed:", err);
      }
    }, 2800);

    const settingsRef = ref(db, 'crSettings');
    const unsubscribe = onValue(
      settingsRef,
      (snapshot) => {
        if (!isActive) return;
        settled = true;
        clearTimeout(timer);
        if (snapshot.exists()) {
          setFastTrackLinks(snapshot.val().fastTrackLinks || []);
          setCommunityLinks(snapshot.val().communityLinks || []);
        }
      },
      (err) => {
        console.warn("CR settings listener error:", err);
      }
    );
    return () => {
      isActive = false;
      clearTimeout(timer);
      unsubscribe();
    };
  }, []);

  const getPlatformIcon = (platform: string, className: string = "w-4 h-4") => {
    switch (platform) {
      case 'facebook': return <FaFacebookMessenger className={className} />;
      case 'telegram': return <FaTelegramPlane className={className} />;
      case 'discord': return <FaDiscord className={className} />;
      case 'whatsapp': return <FaWhatsapp className={className} />;
      default: return <FaGlobe className={className} />;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center py-6"
    >
      <div className="relative mb-6">
        <div className="w-16 h-16 bg-secondary border border-border rounded-[12px] flex items-center justify-center text-foreground">
          <Check className="w-8 h-8 text-foreground" strokeWidth={2.5} />
        </div>
      </div>

      <h3 className="text-3xl font-display font-bold mb-2 tracking-tight text-foreground">Submitted!</h3>
      <p className="text-muted-foreground text-sm text-center max-w-sm mb-4">
        Your CR request is under review.
      </p>

      <div className="bg-secondary text-foreground text-xs font-mono font-semibold px-3 py-1 rounded-[8px] mb-8 border border-border uppercase tracking-widest">
        Section {section}
      </div>

      <div className="w-full bg-card rounded-[18px] p-6 mb-4 border border-border shadow-xs">
        <h4 className="text-[11px] font-mono font-bold text-muted-foreground uppercase tracking-wider mb-6 text-center">Verification Timeline</h4>

        <div className="relative space-y-8">
          <div className="absolute left-[13px] top-3 bottom-4 w-[2px] bg-border" />

          <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }} className="relative pl-12">
            <div className="absolute left-0 top-0.5 w-7 h-7 bg-secondary border border-border rounded-full flex items-center justify-center">
              <Check className="w-4 h-4 text-foreground" />
            </div>
            <h5 className="text-sm font-semibold text-foreground">Request Received</h5>
            <p className="text-xs text-muted-foreground mt-1">Sent to the admin team.</p>
          </motion.div>

          <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 }} className="relative pl-12">
            <div className="absolute left-0 top-0.5 w-7 h-7 bg-secondary border border-border rounded-full flex items-center justify-center">
              <Clock className="w-3.5 h-3.5 text-muted-foreground" />
            </div>
            <h5 className="text-sm font-semibold text-foreground">In Review</h5>
            <p className="text-xs text-muted-foreground mt-1">Verifying details with the database.</p>
          </motion.div>
        </div>
      </div>

      <div className="w-full bg-card rounded-[18px] p-6 mb-8 border border-border shadow-xs">
        {(fastTrackLinks.length > 0 || communityLinks.length === 0) && (
          <>
            <div className="flex justify-center items-center gap-2 mb-3">
              <Sparkles className="w-4 h-4 text-foreground" />
              <h4 className="text-sm font-display font-bold text-foreground">Fast-Track Approval</h4>
            </div>
            <p className="text-xs text-muted-foreground text-center mb-5 leading-relaxed">
              Share your details in our community group to get verified instantly:
            </p>

            <div className="flex flex-wrap justify-center gap-2.5 mb-2">
              {fastTrackLinks.length > 0 ? fastTrackLinks.map(link => (
                <motion.a
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-[140px] bg-secondary hover:bg-secondary/80 border border-border text-foreground py-2.5 rounded-[8px] flex items-center justify-center gap-2 text-xs font-medium transition-colors"
                >
                  {getPlatformIcon(link.platform)}
                  {link.label}
                </motion.a>
              )) : (
                <p className="text-xs text-muted-foreground py-2 italic">No fast-track channels configured.</p>
              )}
            </div>
          </>
        )}
      </div>

      <motion.button
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        onClick={onClose}
        className="w-full bg-foreground text-background font-medium py-3 rounded-[8px] transition-all shadow-xs cursor-pointer"
      >
        Done
      </motion.button>
    </motion.div>
  );
}

function FeatureItem({ icon, iconBg, title, description }: any) {
  return (
    <div className="bg-card rounded-[12px] p-4 flex gap-3.5 border border-border shadow-xs items-center hover:bg-secondary/40 transition-colors">
      <div className="w-10 h-10 rounded-[8px] flex items-center justify-center shrink-0 border border-border bg-secondary text-foreground">
        {icon}
      </div>
      <div>
        <h4 className="font-semibold text-foreground mb-0.5 text-sm">{title}</h4>
        <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
      </div>
    </div>
  );
}
