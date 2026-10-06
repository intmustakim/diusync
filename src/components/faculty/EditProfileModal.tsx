import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Teacher } from "@/lib/types";
import { db } from "@/lib/firebase";
import { ref, update } from "firebase/database";
import { X, Upload, Loader2, Save, Image as ImageIcon } from "lucide-react";

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  faculty: Teacher;
}

const IMGBB_API_KEY = "d16f9e2279ed67d44e6531987b56a995";

export default function EditProfileModal({ isOpen, onClose, faculty }: EditProfileModalProps) {
  const [phone, setPhone] = useState(faculty.number || "");
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [imageUrl, setImageUrl] = useState(faculty.imageUrl || "");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploading(true);
      const formData = new FormData();
      formData.append("image", file);

      const res = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (data.success) {
        setImageUrl(data.data.url);
      } else {
        alert("Failed to upload image to ImgBB.");
      }
    } catch (error) {
      console.error("Upload error:", error);
      alert("Error uploading image.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      const teacherRef = ref(db, `teachers/${faculty.id}`);
      await update(teacherRef, {
        number: phone,
        imageUrl: imageUrl,
      });
      onClose();
    } catch (error) {
      console.error("Save error:", error);
      alert("Error saving profile.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
          />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-card w-full max-w-md rounded-[24px] overflow-hidden shadow-2xl pointer-events-auto flex flex-col max-h-[90vh]"
            >
              <div className="flex items-center justify-between p-6 border-b border-border/40 shrink-0">
                <h2 className="text-xl font-bold text-foreground">Edit Profile</h2>
                <button
                  onClick={onClose}
                  className="p-2 rounded-full hover:bg-muted text-muted-foreground transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto">
                {/* Email and Initial (Read Only) */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div>
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 block">Initial</label>
                    <input 
                      type="text" 
                      value={faculty.initial} 
                      readOnly 
                      className="w-full bg-muted/50 border border-border/50 rounded-xl px-4 py-3 text-foreground opacity-70 cursor-not-allowed outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 block">Email</label>
                    <input 
                      type="text" 
                      value={faculty.email || ""} 
                      readOnly 
                      className="w-full bg-muted/50 border border-border/50 rounded-xl px-4 py-3 text-foreground opacity-70 cursor-not-allowed outline-none"
                    />
                  </div>
                </div>

                {/* Phone Number */}
                <div className="mb-6">
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 block">Phone Number</label>
                  <input 
                    type="text" 
                    value={phone} 
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Enter your phone number"
                    className="w-full bg-background border border-border rounded-xl px-4 py-3 text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                  />
                </div>

                {/* Profile Image */}
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 block">Profile Image</label>
                  
                  <div className="flex items-center gap-6">
                    <div className="w-24 h-24 rounded-2xl overflow-hidden bg-muted border-2 border-dashed border-border flex items-center justify-center shrink-0">
                      {isUploading ? (
                        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                      ) : imageUrl ? (
                        <img src={imageUrl} alt="Profile preview" className="w-full h-full object-cover" />
                      ) : (
                        <ImageIcon className="w-8 h-8 text-muted-foreground" />
                      )}
                    </div>
                    
                    <div className="flex-1">
                      <input 
                        type="file" 
                        accept="image/*"
                        ref={fileInputRef}
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploading}
                        className="flex items-center gap-2 bg-secondary text-secondary-foreground px-4 py-2 rounded-xl font-bold hover:bg-secondary/80 transition-colors disabled:opacity-50"
                      >
                        <Upload className="w-4 h-4" />
                        {imageUrl ? "Change Image" : "Upload Image"}
                      </button>
                      <p className="text-xs text-muted-foreground mt-2">
                        Upload a square image (JPG, PNG). Max size 5MB. Hosted securely on ImgBB.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6 border-t border-border/40 shrink-0 bg-card">
                <button
                  onClick={handleSave}
                  disabled={isSaving || isUploading}
                  className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground py-4 rounded-xl font-bold hover:bg-primary/90 transition-colors disabled:opacity-50"
                >
                  {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                  Save Changes
                </button>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
