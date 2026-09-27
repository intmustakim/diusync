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
import { useDepartments, useActiveVersionId, useDirectory } from "@/lib/db";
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
    let unsubscribeDb: () => void;
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const requestsRef = ref(db, 'crRequests');
        unsubscribeDb = onValue(requestsRef, (snapshot) => {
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
          }
        });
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
      const res = await signInWithPopup(auth, provider);
      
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
    } finally {
      setLoading(false);
    }
  };

  return (
    <Drawer open={open} onOpenChange={handleOpenChange}>
      {children && (
        <DrawerTrigger asChild>
          {children}
        </DrawerTrigger>
      )}
      <DrawerContent className="bg-[#1a1c23] border-none text-slate-100 flex flex-col h-auto max-h-[95vh] px-2 outline-none max-w-lg mx-auto w-full">
        <div className="absolute top-4 left-4 z-50">
          <DrawerClose className="p-2 bg-transparent hover:bg-slate-800 rounded-full transition-colors text-slate-300">
            <X className="w-5 h-5" />
          </DrawerClose>
        </div>

        <div className="flex-1 overflow-y-auto hide-scrollbar pt-12 pb-6 px-2 sm:px-4">
          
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

        </div>
      </DrawerContent>
    </Drawer>
  );
}

function IntroStep({ onRequestClick }: { onRequestClick: () => void }) {
  return (
    <>
      <div className="flex flex-col items-center text-center mb-4">
        <div className="w-12 h-12 bg-blue-900/40 rounded-full flex items-center justify-center mb-3 relative">
          <Sparkles className="w-6 h-6 text-blue-500" />
        </div>
        <DrawerTitle className="text-xl font-bold mb-1">Get CR Access</DrawerTitle>
        <DrawerDescription className="text-slate-400 text-xs max-w-xs mx-auto mb-3">
          Unlock section management and announcement tools for your batch
        </DrawerDescription>
        <div className="bg-blue-900/50 text-blue-400 text-[10px] font-semibold px-3 py-1 rounded-full">
          CR Features
        </div>
      </div>

      <div className="space-y-2 mb-4">
        <FeatureItem 
          icon={<Calendar className="w-4 h-4 text-blue-400" />}
          iconBg="bg-blue-900/30"
          title="Manage Class Updates"
          description="Cancel classes, reschedule to new slots, or add makeup classes. Your section gets instant updates."
        />
        <FeatureItem 
          icon={<Clock className="w-4 h-4 text-purple-400" />}
          iconBg="bg-purple-900/30"
          title="Add Exams & Deadlines"
          description="Post upcoming lab evaluations, exams, quiz dates, and deadlines."
        />
        <FeatureItem 
          icon={<Megaphone className="w-4 h-4 text-indigo-400" />}
          iconBg="bg-indigo-900/30"
          title="Send Announcements"
          description="Broadcast important notices to your entire batch-section."
        />
        <FeatureItem 
          icon={<Bell className="w-4 h-4 text-rose-400" />}
          iconBg="bg-rose-900/30"
          title="Real-time Notifications"
          description="Every update pushes instant notifications so classmates stay on track."
        />
        <FeatureItem 
          icon={<Users className="w-4 h-4 text-blue-500" />}
          iconBg="bg-blue-900/30"
          title="Section Management Badge"
          description="Get a verified CR badge on your profile."
        />
      </div>

      <div className="bg-[#13141a] rounded-xl p-2.5 sm:p-3 flex items-center justify-between mb-3 border border-slate-800">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-blue-600 flex items-center justify-center text-[10px] sm:text-xs font-bold">1</div>
          <span className="text-[10px] sm:text-xs font-medium text-slate-100">Submit</span>
        </div>
        <Clock className="w-3 h-3 sm:w-4 sm:h-4 text-slate-500" />
        <div className="flex items-center gap-1.5 sm:gap-2 opacity-50">
          <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-slate-800 flex items-center justify-center text-[10px] sm:text-xs font-bold text-slate-400">2</div>
          <span className="text-[10px] sm:text-xs font-medium text-slate-300">Verification</span>
        </div>
        <Check className="w-3 h-3 sm:w-4 sm:h-4 text-slate-500 opacity-50" />
        <div className="flex items-center gap-1.5 sm:gap-2 opacity-50">
          <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-slate-800 flex items-center justify-center text-[10px] sm:text-xs font-bold text-slate-400">3</div>
          <span className="text-[10px] sm:text-xs font-medium text-slate-300">Activated</span>
        </div>
      </div>

      <div className="bg-blue-900/30 border border-blue-900/50 rounded-xl p-3 flex items-start gap-2.5 mb-3">
        <Sparkles className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
        <p className="text-[11px] font-medium text-blue-200 leading-snug">
          When approved, you will become the CR exclusively for the specific department, batch, and section you select. 
          Your updates will only be visible to students who have saved that exact section's routine.
        </p>
      </div>

      <div className="bg-red-900/30 border border-red-900/50 rounded-xl p-3 flex items-start gap-2.5 mb-3">
        <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
        <p className="text-[11px] font-medium text-red-200 leading-snug">
          CR Access is only for officially elected CRs.
        </p>
      </div>

      <p className="text-[10px] text-center text-slate-400 px-2 mb-3">
        Your request will be verified by the app admins before access is granted.
      </p>

      <button 
        onClick={onRequestClick}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors text-sm"
      >
        <Sparkles className="w-4 h-4" />
        Request CR Access
      </button>
    </>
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
  return (
    <div className="flex flex-col items-center">
      <DrawerTitle className="text-2xl font-bold mb-2">Personal Details</DrawerTitle>
      <DrawerDescription className="text-slate-400 text-sm text-center max-w-sm mb-6">
        Enter your personal information for verification
      </DrawerDescription>

      <div className="w-full space-y-4 mb-8">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-400 ml-1">Full Name</label>
          <input 
            type="text" 
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your full name" 
            className="w-full bg-[#13141a] border border-slate-800/80 rounded-xl py-4 px-4 text-sm text-slate-100 focus:outline-none focus:border-blue-500/50 focus:bg-[#1a1d27] transition-all"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-400 ml-1">Student ID</label>
          <input 
            type="text" 
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            placeholder="e.g. 232-35-XXX" 
            className="w-full bg-[#13141a] border border-slate-800/80 rounded-xl py-4 px-4 text-sm text-slate-100 focus:outline-none focus:border-blue-500/50 focus:bg-[#1a1d27] transition-all"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-400 ml-1">Phone Number</label>
          <input 
            type="tel" 
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. 01XXXXXXXXX" 
            className="w-full bg-[#13141a] border border-slate-800/80 rounded-xl py-4 px-4 text-sm text-slate-100 focus:outline-none focus:border-blue-500/50 focus:bg-[#1a1d27] transition-all"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-emerald-400/80 ml-1">WhatsApp Number</label>
            <input 
              type="tel" 
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="e.g. 01XXXXXXXXX" 
              className="w-full bg-[#13141a] border border-slate-800/80 rounded-xl py-4 px-4 text-sm text-slate-100 focus:outline-none focus:border-emerald-500/50 focus:bg-[#151a1e] transition-all"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#0088cc]/80 ml-1">Telegram Number</label>
            <input 
              type="tel" 
              value={telegramNumber}
              onChange={(e) => setTelegramNumber(e.target.value)}
              placeholder="e.g. 01XXXXXXXXX" 
              className="w-full bg-[#13141a] border border-slate-800/80 rounded-xl py-4 px-4 text-sm text-slate-100 focus:outline-none focus:border-[#0088cc]/50 focus:bg-[#1a1d27] transition-all"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-blue-400/80 ml-1">Facebook Profile Link</label>
          <input 
            type="url" 
            value={facebookId}
            onChange={(e) => setFacebookId(e.target.value)}
            placeholder="e.g. https://facebook.com/username" 
            className="w-full bg-[#13141a] border border-slate-800/80 rounded-xl py-4 px-4 text-sm text-slate-100 focus:outline-none focus:border-blue-500/50 focus:bg-[#1a1d27] transition-all"
          />
        </div>
      </div>

      <button 
        onClick={onNext}
        disabled={!name.trim() || !studentId.trim() || !phone.trim() || !whatsapp.trim()}
        className="w-full bg-blue-600 disabled:bg-blue-600/50 disabled:cursor-not-allowed hover:bg-blue-700 text-white font-semibold py-4 rounded-2xl flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-lg shadow-blue-900/20"
      >
        Continue
        <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
}

function LoginStep({ onLogin, loading }: { onLogin: () => void, loading: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10">
      <div className="w-20 h-20 bg-blue-900/30 rounded-full flex items-center justify-center mb-6">
        <ShieldCheck className="w-10 h-10 text-blue-500" />
      </div>
      <h3 className="text-2xl font-bold mb-3">Sign in Required</h3>
      <p className="text-slate-400 text-sm max-w-sm mb-4">
        You need to sign in with your Google account to request and manage CR access for your section.
      </p>
      
      <div className="bg-amber-900/20 border border-amber-900/50 rounded-xl p-3 mb-8 flex items-start gap-3 text-left">
        <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        <p className="text-xs font-medium text-amber-200">
          You must log in using your university-provided email address (e.g. 232-35-001@diu.edu.bd). Personal emails will be rejected.
        </p>
      </div>
      <button 
        onClick={onLogin}
        disabled={loading}
        className="w-full sm:w-auto px-8 bg-white hover:bg-slate-100 text-slate-900 font-semibold py-3.5 rounded-xl flex items-center justify-center gap-3 transition-colors disabled:opacity-50"
      >
        <SiGoogle className="w-5 h-5" />
        {loading ? "Signing in..." : "Continue with Google"}
      </button>
    </div>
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
        <h3 className="text-2xl font-bold mb-2">Class Details</h3>
        <p className="text-slate-400 text-sm">Enter the batch and section you represent</p>
      </div>

      <div className="space-y-4 mb-8">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-400 ml-1">Department</label>
          <Select value={department} onValueChange={(val) => { setDepartment(val); setBatch(""); setSection(""); }}>
            <SelectTrigger className="w-full bg-[#13141a] border border-slate-800/80 py-6 text-sm text-slate-100 rounded-xl pl-4 pr-4 hover:border-blue-500/50 hover:bg-[#1a1d27] transition-all">
              <div className="flex items-center gap-3">
                <Building2 className="w-5 h-5 text-slate-400" />
                <SelectValue placeholder="Select Department" />
              </div>
            </SelectTrigger>
            <SelectContent className="max-h-[300px]">
              {departments.map(d => (
                <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-400 ml-1">Batch</label>
          <Select value={batch} onValueChange={(val) => { setBatch(val); setSection(""); }} disabled={!department || batches.length === 0}>
            <SelectTrigger className="w-full bg-[#13141a] border border-slate-800/80 py-6 text-sm text-slate-100 rounded-xl pl-4 pr-4 hover:border-blue-500/50 hover:bg-[#1a1d27] transition-all disabled:opacity-50">
              <div className="flex items-center gap-3">
                <GraduationCap className="w-5 h-5 text-slate-400" />
                <SelectValue placeholder={dirLoading ? "Loading batches..." : "Select Batch"} />
              </div>
            </SelectTrigger>
            <SelectContent className="max-h-[300px]">
              {batches.map(b => (
                <SelectItem key={b} value={b}>Batch {b}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-400 ml-1">Section</label>
          <Select value={section} onValueChange={setSection} disabled={!batch || sections.length === 0}>
            <SelectTrigger className="w-full bg-[#13141a] border border-slate-800/80 py-6 text-sm text-slate-100 rounded-xl pl-4 pr-4 hover:border-blue-500/50 hover:bg-[#1a1d27] transition-all disabled:opacity-50">
              <div className="flex items-center gap-3">
                <Users className="w-5 h-5 text-slate-400" />
                <SelectValue placeholder="Select Section" />
              </div>
            </SelectTrigger>
            <SelectContent className="max-h-[300px]">
              {sections.map(s => (
                <SelectItem key={s} value={s}>Section {s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <button 
        onClick={onSubmit}
        disabled={!isFormValid || loading}
        className="w-full bg-blue-600 disabled:bg-blue-600/50 disabled:cursor-not-allowed hover:bg-blue-700 text-white font-semibold py-4 rounded-2xl flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-lg shadow-blue-900/20"
      >
        <Send className="w-5 h-5" />
        {loading ? "Submitting..." : "Submit Request"}
      </button>
    </div>
  );
}

function SuccessStep({ section, onClose }: { section: string, onClose: () => void }) {
  const [fastTrackLinks, setFastTrackLinks] = useState<any[]>([]);
  const [communityLinks, setCommunityLinks] = useState<any[]>([]);

  useEffect(() => {
    const settingsRef = ref(db, 'crSettings');
    const unsubscribe = onValue(settingsRef, (snapshot) => {
      if (snapshot.exists()) {
        setFastTrackLinks(snapshot.val().fastTrackLinks || []);
        setCommunityLinks(snapshot.val().communityLinks || []);
      }
    });
    return () => unsubscribe();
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
    <div className="flex flex-col items-center py-6">
      <div className="w-20 h-20 bg-blue-900/40 rounded-full flex items-center justify-center mb-6 border border-blue-800/50">
        <Check className="w-10 h-10 text-blue-500" strokeWidth={3} />
      </div>
      
      <h3 className="text-2xl font-bold mb-2">Request Submitted!</h3>
      <p className="text-slate-400 text-sm text-center max-w-sm mb-4">
        Your CR request has been submitted to the DIU Campus Schedule admin team
      </p>
      
      <div className="bg-blue-900/50 text-blue-400 text-xs font-semibold px-4 py-1.5 rounded-full mb-8">
        Section {section.toUpperCase()}
      </div>

      <div className="w-full bg-[#13141a] rounded-2xl p-5 mb-4 border border-slate-800/80">
        <h4 className="text-sm font-semibold mb-6">Verification Timeline</h4>
        
        <div className="relative pl-8 space-y-6">
          <div className="absolute left-3 top-2 bottom-4 w-px bg-slate-800" />
          
          <div className="relative">
            <div className="absolute -left-[37px] top-0 w-7 h-7 bg-blue-900/40 border-2 border-[#13141a] rounded-full flex items-center justify-center">
              <Clock className="w-3.5 h-3.5 text-blue-400" />
            </div>
            <h5 className="text-sm font-medium text-slate-100">Request Submitted</h5>
            <p className="text-xs text-slate-400 mt-1">Sent to DIU Campus Schedule admin team</p>
          </div>
          
          <div className="relative">
            <div className="absolute -left-[37px] top-0 w-7 h-7 bg-slate-800 border-2 border-[#13141a] rounded-full flex items-center justify-center">
              <div className="w-2 h-2 bg-slate-500 rounded-full" />
            </div>
            <h5 className="text-sm font-medium text-slate-400">Verification in Progress</h5>
            <p className="text-xs text-slate-500 mt-1">Verifying batch, section & details with our CR database</p>
          </div>
          
          <div className="relative">
            <div className="absolute -left-[37px] top-0 w-7 h-7 bg-slate-800 border-2 border-[#13141a] rounded-full flex items-center justify-center">
              <div className="w-2 h-2 bg-slate-500 rounded-full" />
            </div>
            <h5 className="text-sm font-medium text-slate-400">CR Access Unlocked</h5>
            <p className="text-xs text-slate-500 mt-1">Manage class updates, exams & announcements</p>
          </div>
        </div>
      </div>

      <div className="w-full bg-[#13141a] rounded-2xl p-5 mb-8 border border-slate-800/80">
        {(fastTrackLinks.length > 0 || communityLinks.length === 0) && (
          <>
            <div className="flex justify-center items-center gap-2 mb-3">
              <Sparkles className="w-4 h-4 text-blue-400" />
              <h4 className="text-sm font-semibold">Fast-Track Approval</h4>
            </div>
            <p className="text-xs text-slate-400 text-center mb-5">
              Share your batch, section, and other details in our CR Request Channel to verify immediately:
            </p>
            
            <div className="flex flex-wrap justify-center gap-3 mb-5">
              {fastTrackLinks.length > 0 ? fastTrackLinks.map(link => (
                <a 
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-[140px] bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-600/30 text-indigo-300 py-2.5 rounded-xl flex items-center justify-center gap-2 text-xs font-medium transition-colors"
                >
                  {getPlatformIcon(link.platform)}
                  {link.label}
                </a>
              )) : (
                <p className="text-xs text-slate-500 py-2">No fast-track channels configured.</p>
              )}
            </div>
          </>
        )}

        {communityLinks.length > 0 && (
          <>
            {fastTrackLinks.length > 0 && (
              <div className="relative text-center mb-5 mt-2">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-800"></div></div>
                <span className="relative bg-[#13141a] px-3 text-[10px] text-slate-500 font-medium">General Student Community</span>
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-3">
              {communityLinks.map(link => (
                <a 
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-[140px] bg-transparent hover:bg-slate-800 border border-slate-700 text-slate-300 py-2.5 rounded-xl flex items-center justify-center gap-2 text-xs font-medium transition-colors"
                >
                  {getPlatformIcon(link.platform, "w-4 h-4 text-slate-400")}
                  {link.label}
                </a>
              ))}
            </div>
          </>
        )}
      </div>

      <button 
        onClick={onClose}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 rounded-xl transition-colors"
      >
        Done
      </button>
    </div>
  );
}

function FeatureItem({ icon, iconBg, title, description }: any) {
  return (
    <div className="bg-[#13141a] rounded-xl p-2.5 sm:p-3 flex gap-3 border border-slate-800/60 items-center">
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${iconBg}`}>
        {icon}
      </div>
      <div>
        <h4 className="font-semibold text-slate-100 mb-0.5 text-sm">{title}</h4>
        <p className="text-[10px] text-slate-400 leading-snug">{description}</p>
      </div>
    </div>
  );
}
