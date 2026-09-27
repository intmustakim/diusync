"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged, signOut, updateProfile } from "firebase/auth";
import { ref, onValue, update } from "firebase/database";
import { 
  ArrowLeft, User as UserIcon, GraduationCap, Briefcase, 
  Users, BookOpen, LogOut, Edit2, Camera, Loader2, ListTodo, ChevronRight
} from "lucide-react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [profileData, setProfileData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editPhotoUrl, setEditPhotoUrl] = useState("");
  const [saving, setSaving] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        // Fetch from crRequests to get department, batch, section etc
        const requestsRef = ref(db, 'crRequests');
        onValue(requestsRef, (snapshot) => {
          if (snapshot.exists()) {
            const data = snapshot.val();
            const reqs = Object.entries(data).map(([key, val]: any) => ({ id: key, ...val }));
            const myReq = reqs.find((r) => r.userEmail === currentUser.email);
            if (myReq) {
              setProfileData(myReq);
            }
          }
          setLoading(false);
        });
      } else {
        router.push("/menu");
      }
    });

    return () => unsubscribeAuth();
  }, [router]);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      router.push("/menu");
    } catch (e) {
      console.error("Sign out error", e);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profileData?.id) return;

    try {
      setUploadingImage(true);
      
      const formData = new FormData();
      formData.append('image', file);
      
      const IMGBB_API_KEY = "d16f9e2279ed67d44e6531987b56a995"; 
      
      const res = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, {
        method: 'POST',
        body: formData
      });
      
      const data = await res.json();
      
      if (data.success) {
        const imageUrl = data.data.url;
        setEditPhotoUrl(imageUrl);
      } else {
        throw new Error(data.error?.message || "Upload failed");
      }
    } catch (error: any) {
      console.error("Image upload failed", error);
      alert(`Upload failed: ${error.message}`);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!profileData?.id || !user) return;
    
    try {
      setSaving(true);
      
      await update(ref(db, `crRequests/${profileData.id}`), {
        userName: editName,
        photoURL: editPhotoUrl
      });
      
      await updateProfile(user, {
        displayName: editName,
        photoURL: editPhotoUrl
      });
      
      setProfileData({ 
        ...profileData, 
        userName: editName, 
        photoURL: editPhotoUrl 
      });
      setIsEditing(false);
    } catch (e) {
      console.error("Failed to save profile", e);
      alert("Failed to save profile changes");
    } finally {
      setSaving(false);
    }
  };

  const handleStartEdit = () => {
    setEditName(displayName);
    setEditPhotoUrl(photoUrl || "");
    setIsEditing(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="relative w-16 h-16">
          <div className="absolute inset-0 rounded-full border-t-2 border-primary animate-spin"></div>
          <div className="absolute inset-2 rounded-full border-r-2 border-primary/60 animate-spin-reverse"></div>
        </div>
      </div>
    );
  }

  const displayName = profileData?.userName || user?.displayName || "Unknown User";
  const displayEmail = profileData?.userEmail || user?.email || "";
  const photoUrl = profileData?.photoURL || user?.photoURL;

  const formatDepartment = (dept: string | undefined) => {
    if (!dept) return "Not set";
    if (dept.toUpperCase() === "SWE") return "SWE - Software Engineering";
    return dept;
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };

  return (
    <div className="min-h-screen bg-background text-foreground pb-20 font-sans selection:bg-primary/30">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] rounded-full bg-primary/5 blur-[120px]" />
        <div className="absolute top-[40%] -right-[10%] w-[30%] h-[30%] rounded-full bg-blue-500/5 blur-[100px]" />
      </div>

      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleImageUpload} 
        accept="image/*" 
        className="hidden" 
      />

      <div className="p-4 flex items-center sticky top-0 z-30 bg-background/60 backdrop-blur-xl border-b border-border/40">
        <button 
          onClick={() => router.back()} 
          className="w-10 h-10 flex items-center justify-center rounded-full bg-secondary/50 hover:bg-secondary transition-all hover:scale-105 active:scale-95"
        >
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <h1 className="text-lg font-semibold ml-4">Profile</h1>
      </div>

      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="max-w-md mx-auto px-4 pt-6 pb-8 relative z-10"
      >
        
        <motion.div variants={itemVariants} className="flex flex-col items-center mt-2 mb-8">
          <div className="relative mb-5 group">
            <div className="w-32 h-32 rounded-full p-[3px] bg-gradient-to-tr from-primary via-blue-500 to-indigo-500 shadow-xl shadow-primary/20 transition-transform duration-500 group-hover:scale-105">
              <div className="w-full h-full rounded-full bg-background p-1 relative overflow-hidden">
                {(isEditing ? editPhotoUrl : photoUrl) ? (
                  <img src={isEditing ? editPhotoUrl : photoUrl} alt="Profile" className="w-full h-full rounded-full object-cover" />
                ) : (
                  <img 
                    src={`https://ui-avatars.com/api/?name=${encodeURIComponent(isEditing ? editName || displayName : displayName)}&background=0ea5e9&color=fff&size=256&font-bold=true`} 
                    alt="Profile" 
                    className="w-full h-full rounded-full object-cover" 
                  />
                )}
                {isEditing && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-full">
                    <span className="text-white text-xs font-medium">Change Photo</span>
                  </div>
                )}
              </div>
            </div>
            {isEditing && (
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 w-10 h-10 bg-primary text-primary-foreground rounded-full border-4 border-background flex items-center justify-center hover:scale-110 active:scale-95 transition-all shadow-lg"
                disabled={uploadingImage}
              >
                {uploadingImage ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Camera className="w-4 h-4" />
                )}
              </button>
            )}
          </div>

          <h1 className="text-2xl font-bold tracking-tight mb-1 text-center bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/70">
            {isEditing ? editName || displayName : displayName}
          </h1>
          <p className="text-muted-foreground text-sm mb-4">{displayEmail}</p>
          
          <div className="bg-primary/10 border border-primary/20 rounded-full px-5 py-1.5 flex items-center gap-2 mb-6 shadow-sm">
            <span className="text-xs text-primary font-bold tracking-wide uppercase">
              Student • {formatDepartment(profileData?.department).replace("Not set", "N/A")}
            </span>
          </div>

          <AnimatePresence mode="wait">
            {isEditing ? (
              <motion.div 
                key="editing"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex gap-3 w-full max-w-[260px]"
              >
                <button 
                  onClick={() => setIsEditing(false)}
                  className="flex-1 bg-secondary hover:bg-secondary/80 text-secondary-foreground font-semibold text-sm py-2.5 rounded-full transition-all active:scale-95"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleSaveProfile}
                  disabled={saving || uploadingImage}
                  className="flex-[1.5] bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm py-2.5 rounded-full flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-70 shadow-lg shadow-primary/25"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Edit2 className="w-4 h-4" />}
                  Save
                </button>
              </motion.div>
            ) : (
              <motion.button 
                key="viewing"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                onClick={handleStartEdit}
                className="bg-secondary/80 hover:bg-secondary border border-border/50 text-foreground font-semibold text-sm px-8 py-2.5 rounded-full flex items-center gap-2 transition-all active:scale-95 shadow-sm"
              >
                <Edit2 className="w-4 h-4" />
                Edit Profile
              </motion.button>
            )}
          </AnimatePresence>
        </motion.div>

        <motion.div variants={itemVariants} className="bg-card/50 backdrop-blur-xl rounded-3xl p-6 mb-5 border border-border/40 shadow-sm relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-bl-full translate-x-8 -translate-y-8 group-hover:scale-110 transition-transform duration-700 ease-out" />
          
          <div className="flex items-center gap-3 mb-6 relative z-10">
            <div className="p-2 bg-primary/10 rounded-xl">
              <UserIcon className="w-5 h-5 text-primary" />
            </div>
            <h2 className="text-foreground font-bold">Personal Information</h2>
          </div>

          <div className="space-y-4 relative z-10">
            <InfoRow 
              icon={UserIcon} 
              label="Name" 
              value={displayName}
              isEditing={isEditing}
              editValue={editName}
              onEditChange={setEditName}
              placeholder="Enter your name"
            />
            <InfoRow 
              icon={GraduationCap} 
              label="Department" 
              value={formatDepartment(profileData?.department)} 
            />
            <InfoRow 
              icon={Briefcase} 
              label="Role" 
              value={profileData?.status === 'approved' ? 'Class Representative' : 'Student'} 
            />
            <InfoRow 
              icon={Users} 
              label="Batch" 
              value={profileData?.batch || "Not set"} 
            />
            <InfoRow 
              icon={BookOpen} 
              label="Section" 
              value={profileData?.section || "Not set"} 
            />
          </div>
        </motion.div>

        <motion.div variants={itemVariants} className="mb-5">
          <Link href="/registered-courses" className="group block relative overflow-hidden bg-gradient-to-br from-primary/10 via-blue-500/5 to-transparent hover:from-primary/15 hover:via-blue-500/10 rounded-3xl p-5 border border-primary/20 transition-all duration-300 active:scale-[0.98]">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-br from-primary to-blue-600 rounded-2xl flex items-center justify-center shrink-0 shadow-lg shadow-primary/30 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-500">
                <ListTodo className="w-7 h-7 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-foreground text-base">My Registered Courses</h3>
                <p className="text-xs text-muted-foreground mt-1 font-medium">Add or remove courses to manage your class routine</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-background/50 backdrop-blur-sm border border-border/50 flex items-center justify-center group-hover:bg-background transition-colors">
                <ChevronRight className="w-5 h-5 text-foreground group-hover:text-primary transition-colors group-hover:translate-x-0.5" />
              </div>
            </div>
          </Link>
        </motion.div>

        <motion.div variants={itemVariants}>
          <button 
            onClick={handleSignOut}
            className="w-full bg-destructive/5 hover:bg-destructive/10 rounded-2xl p-4 border border-destructive/20 flex items-center justify-center gap-2 transition-all active:scale-[0.98] group"
          >
            <LogOut className="w-5 h-5 text-destructive group-hover:-translate-x-1 transition-transform" />
            <span className="text-sm font-bold text-destructive">Sign Out</span>
          </button>
        </motion.div>

      </motion.div>
    </div>
  );
}

function InfoRow({ 
  icon: Icon, 
  label, 
  value, 
  isEditing, 
  editValue, 
  onEditChange, 
  placeholder 
}: any) {
  return (
    <div>
      <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5 ml-1">{label}</p>
      <div className="bg-secondary/50 rounded-2xl p-3.5 flex items-center gap-3 border border-border/30 transition-colors focus-within:border-primary/50 focus-within:bg-secondary">
        <Icon className="w-4 h-4 text-muted-foreground" />
        {isEditing && onEditChange ? (
          <input 
            type="text" 
            value={editValue}
            onChange={(e) => onEditChange(e.target.value)}
            className="bg-transparent border-none outline-none text-sm font-bold text-foreground w-full focus:ring-0 p-0"
            placeholder={placeholder}
          />
        ) : (
          <span className="text-sm font-bold text-foreground">{value}</span>
        )}
      </div>
    </div>
  );
}
