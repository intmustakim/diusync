"use client";

import { useState, useMemo } from "react";
import { Search, X } from "lucide-react";

interface TelegramEmojiPickerProps {
  onSelectEmoji: (emoji: string) => void;
  onClose: () => void;
}

interface EmojiCategory {
  id: string;
  name: string;
  icon: string;
  emojis: string[];
}

export const EMOJI_CATEGORIES: EmojiCategory[] = [
  {
    id: "health-diu",
    name: "Blood Donate & Campus",
    icon: "🩸",
    emojis: [
      // Blood Donation & Healthcare
      "🩸", "🏥", "💉", "🩺", "🚑", "🩹", "🫀", "🫁", "🧬", "💊",
      "👨‍⚕️", "👩‍⚕️", "🧑‍⚕️", "👨‍🔬", "👩‍🔬", "🧑‍🔬", "🔬", "🔭", "🧪", "🧫",
      // University, Academics, DIU & Study
      "🎓", "🏫", "📚", "📖", "📝", "✏️", "✒️", "🖋", "🎒", "💻",
      "🖥", "⌨️", "🖱", "📱", "🔋", "🔌", "📊", "📈", "📉", "📅",
      "📆", "🗓", "🏆", "🥇", "🥈", "🥉", "🏅", "🎖", "🎯", "🚀",
      "💡", "📢", "🔔", "📣", "🎙", "💼", "📌", "📍", "📎", "🇧🇩",
    ],
  },
  {
    id: "smileys",
    name: "Smileys & Emotion",
    icon: "😀",
    emojis: [
      "😀", "😃", "😄", "😁", "😆", "😅", "🤣", "😂", "🙂", "🙃",
      "😉", "😊", "😇", "🥰", "😍", "🤩", "😘", "😗", "😚", "😙",
      "😋", "😛", "😜", "🤪", "😝", "🤑", "🤗", "🤭", "🤫", "🤔",
      "🤐", "🤨", "😐", "😑", "😶", "😏", "😒", "🙄", "😬", "🤥",
      "😌", "😔", "😪", "🤤", "😴", "😷", "🤒", "🤕", "🤢", "🤮",
      "🤧", "🥵", "🥶", "🥴", "😵", "🤯", "🤠", "🥳", "🥸", "😎",
      "🤓", "🧐", "😕", "😟", "🙁", "😮", "😯", "😲", "😳", "🥺",
      "😦", "😧", "😨", "😰", "😥", "😢", "😭", "😱", "😖", "😣",
      "😞", "😓", "😩", "😫", "🥱", "😤", "😡", "😠", "🤬", "💀",
      "☠️", "💩", "🤡", "👹", "👺", "👻", "👽", "👾", "🤖", "🎃",
    ],
  },
  {
    id: "gestures",
    name: "People & Gestures",
    icon: "🖐",
    emojis: [
      "👋", "🤚", "🖐", "✋", "🖖", "👌", "🤌", "🤏", "✌️", "🤞",
      "🫰", "🤟", "🤘", "🤙", "👈", "👉", "👆", "🖕", "👇", "☝️",
      "👍", "👎", "✊", "👊", "🤛", "🤜", "👏", "🙌", "👐", "🤲",
      "🤝", "🙏", "✍️", "💅", "🤳", "💪", "🦾", "🦵", "🦶", "👂",
      "👃", "👀", "👁", "👅", "👄", "🫂", "🗣", "👤", "👥", "🧑‍🎓",
    ],
  },
  {
    id: "hearts",
    name: "Hearts & Love",
    icon: "❤️",
    emojis: [
      "❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "🤎", "💔",
      "❤️‍🔥", "❤️‍🩹", "❣️", "💕", "💞", "💓", "💗", "💖", "💘", "💝",
      "💟", "✨", "⭐", "🌟", "💫", "🔥", "💥", "⚡", "☄️", "🎉",
      "🎊", "🎈", "🎁", "🎂", "🍰", "🧁", "💐", "🌹", "🥀", "🌺",
    ],
  },
  {
    id: "animals",
    name: "Animals & Nature",
    icon: "🐱",
    emojis: [
      "🐶", "🐱", "🐭", "🐹", "🐰", "🦊", "🐻", "🐼", "🐨", "🐯",
      "🦁", "🐮", "🐷", "🐸", "🐵", "🐔", "🐧", "🐦", "🐤", "🦆",
      "🦅", "🦉", "🦇", "🐺", "🐗", "🐴", "🦄", "🐝", "🐛", "🦋",
      "🐌", "🐞", "🐜", "🦟", "🦗", "🕷", "🦂", "🐢", "🐍", "🦎",
      "🐙", "🦑", "🦐", "🦞", "🦀", "🐡", "🐠", "🐟", "🐬", "🐳",
      "🦈", "🐊", "🐅", "🐆", "🦓", "🦍", "🦧", "🐘", "🦛", "🦏",
      "🌲", "🌳", "🌴", "🌵", "🌾", "🌿", "☘️", "🍀", "🍁", "🍂",
      "🍃", "🍄", "🌸", "💮", "🏵", "🌻", "🌼", "🌷", "☀️", "🌤",
      "⛅", "☁️", "🌧", "⛈", "🌨", "❄️", "☃️", "💨", "🌈", "🌊",
    ],
  },
  {
    id: "food",
    name: "Food & Drinks",
    icon: "☕",
    emojis: [
      "☕", "🍵", "🧃", "🥤", "🧋", "🍼", "🍺", "🍻", "🥂", "🍷",
      "🍕", "🍔", "🍟", "🌭", "🍿", "🥓", "🍳", "🧇", "🥞", "🍞",
      "🥐", "🥖", "🥨", "🥯", "🧀", "🥗", "🥪", "🌮", "🌯", "🥙",
      "🍜", "🍝", "🍣", "🍱", "🍛", "🍚", "🍙", "🍢", "🍡", "🍧",
      "🍨", "🍦", "🥧", "🧁", "🍰", "🎂", "🍫", "🍩", "🍪", "🍯",
      "🍎", "🍐", "🍊", "🍋", "🍌", "🍉", "🍇", "🍓", "🫐", "🍒",
      "🍑", "🥭", "🍍", "🥥", "🥝", "🍅", "🥑", "🍆", "🌽", "🌶",
    ],
  },
  {
    id: "activities",
    name: "Activities & Sports",
    icon: "⚽",
    emojis: [
      "⚽", "🏀", "🏈", "⚾", "🥎", "🎾", "🏐", "🏉", "🥏", "🎱",
      "🏓", "🏸", "🏒", "🏏", "🥅", "⛳", "🏹", "🎣", "🥊", "🥋",
      "🛹", "🛼", "⛸", "🎿", "🏋️", "🤼", "🤸", "🚴", "🏇", "🎮",
      "🕹", "🎲", "🧩", "♟", "🎨", "🎬", "🎤", "🎧", "🎼", "🎹",
      "🥁", "🎷", "🎺", "🎸", "🎻", "🎭", "🎪", "🎫", "🎟", "🥇",
    ],
  },
  {
    id: "objects",
    name: "Objects & Symbols",
    icon: "💡",
    emojis: [
      "💡", "🔦", "💵", "💰", "💳", "💎", "⚖️", "🧰", "🔧", "🔨",
      "⚙️", "🧱", "⛓", "🧲", "🔫", "💣", "🛡", "🗝", "🔑", "🔒",
      "🔓", "✉️", "📦", "🏷", "📬", "📜", "📄", "📊", "📈", "📉",
      "📋", "📁", "📂", "🗞", "📰", "✅", "❌", "❓", "❗", "⚠️",
      "⛔", "🚫", "💯", "💢", "♨️", "0️⃣", "1️⃣", "2️⃣", "3️⃣", "4️⃣",
      "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣", "🔟", "🇧🇩", "🏁", "🚩", "🏳️",
    ],
  },
];

// Emoji keyword map for smart search
const EMOJI_KEYWORDS: Record<string, string[]> = {
  "🩸": ["blood", "donate", "donation", "red", "drop", "hospital", "rakto"],
  "🏥": ["hospital", "clinic", "medical", "doctor", "health", "blood"],
  "💉": ["syringe", "injection", "vaccine", "blood", "medical", "doctor"],
  "🩺": ["stethoscope", "doctor", "health", "medical", "nurse"],
  "🚑": ["ambulance", "emergency", "hospital", "blood"],
  "🩹": ["bandage", "adhesive", "first aid", "health", "heal"],
  "🫀": ["heart organ", "blood", "health", "cardio", "doctor"],
  "🫁": ["lungs", "breath", "health", "medical"],
  "🎓": ["graduation", "university", "diu", "student", "degree", "cap", "academic"],
  "🏫": ["school", "campus", "university", "diu", "building", "college"],
  "📚": ["books", "study", "library", "exam", "reading", "routine"],
  "📖": ["book", "read", "study", "notes"],
  "📝": ["memo", "pencil", "write", "notes", "routine", "exam"],
  "💻": ["laptop", "computer", "pc", "code", "programming", "diu", "sync"],
  "🖥": ["desktop", "monitor", "pc", "computer"],
  "📱": ["phone", "mobile", "telegram"],
  "🔥": ["fire", "hot", "trending", "lit"],
  "❤️": ["heart", "love", "red"],
  "☕": ["coffee", "tea", "cha", "drink"],
  "🇧🇩": ["bangladesh", "flag", "dhaka", "diu", "country"],
  "🚀": ["rocket", "launch", "fast", "space"],
  "💡": ["idea", "bulb", "light", "smart"],
  "🎉": ["party", "tada", "celebrate"],
};

export function TelegramEmojiPicker({ onSelectEmoji, onClose }: TelegramEmojiPickerProps) {
  const [activeCategoryId, setActiveCategoryId] = useState<string>("health-diu");
  const [searchQuery, setSearchQuery] = useState("");

  // Filter emojis based on search
  const filteredEmojis = useMemo(() => {
    if (!searchQuery.trim()) return null;
    const q = searchQuery.toLowerCase().trim();

    const matches: string[] = [];

    // Search keywords
    for (const [emoji, keywords] of Object.entries(EMOJI_KEYWORDS)) {
      if (keywords.some((kw) => kw.includes(q)) && !matches.includes(emoji)) {
        matches.push(emoji);
      }
    }

    // Search through categories
    for (const cat of EMOJI_CATEGORIES) {
      if (cat.name.toLowerCase().includes(q)) {
        for (const em of cat.emojis) {
          if (!matches.includes(em)) matches.push(em);
        }
      }
    }

    return matches.length > 0 ? matches : null;
  }, [searchQuery]);

  const currentCategory = useMemo(() => {
    return EMOJI_CATEGORIES.find((c) => c.id === activeCategoryId) || EMOJI_CATEGORIES[0];
  }, [activeCategoryId]);

  return (
    <div
      className="w-[calc(100vw-1.5rem)] max-w-[420px] bg-white dark:bg-[#17212b] border border-gray-200 dark:border-[#242f3d] text-gray-900 dark:text-[#f5f5f5] rounded-2xl shadow-2xl p-2.5 flex flex-col z-30 select-none backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Top Search Bar */}
      <div className="flex items-center gap-2 mb-2 px-1">
        <div className="flex-1 flex items-center bg-gray-100 dark:bg-[#242f3d] rounded-xl px-2.5 py-1.5 focus-within:ring-1 focus-within:ring-[#2481cc] transition-all">
          <Search className="h-3.5 w-3.5 text-gray-400 dark:text-[#708499] mr-2 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search emojis... (e.g. blood, love, diu, fire)"
            className="w-full bg-transparent text-xs text-gray-900 dark:text-[#f5f5f5] placeholder-gray-400 dark:placeholder-[#708499] outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="text-gray-400 hover:text-gray-700 dark:text-[#708499] dark:hover:text-white"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 text-gray-400 hover:text-gray-700 dark:text-[#708499] dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#202b36] rounded-lg transition-colors"
          title="Close emoji picker"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Categories Bar */}
      {!searchQuery && (
        <div className="flex items-center gap-1 overflow-x-auto custom-scrollbar px-1 pb-1.5 mb-1.5 border-b border-gray-200 dark:border-[#242f3d]/60 shrink-0">
          {EMOJI_CATEGORIES.map((cat) => {
            const isActive = activeCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategoryId(cat.id)}
                className={`p-1.5 rounded-xl text-base transition-all shrink-0 flex items-center gap-1 ${
                  isActive
                    ? "bg-[#2481cc] dark:bg-[#2b5278] text-white scale-105 shadow-xs"
                    : "text-gray-500 dark:text-[#708499] hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#202b36]"
                }`}
                title={cat.name}
              >
                <span>{cat.icon}</span>
                {cat.id === "health-diu" && (
                  <span className="text-[10px] font-bold text-rose-500 dark:text-rose-300 pr-1">Donate</span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Category Title Header */}
      <div className="px-1.5 mb-1 flex items-center justify-between text-[11px] font-bold text-gray-500 dark:text-[#708499]">
        <span>{searchQuery ? "Search Results" : currentCategory.name}</span>
        {currentCategory.id === "health-diu" && !searchQuery && (
          <span className="text-[10px] text-rose-600 dark:text-rose-400 font-semibold flex items-center gap-1">
            🩸 Blood Donors & Campus Special
          </span>
        )}
      </div>

      {/* Emoji Grid Container */}
      <div className="h-56 overflow-y-auto custom-scrollbar px-1 py-1">
        {filteredEmojis ? (
          <div className="grid grid-cols-7 sm:grid-cols-8 gap-1.5">
            {filteredEmojis.map((emoji, index) => (
              <button
                key={`${emoji}-${index}`}
                type="button"
                onClick={() => onSelectEmoji(emoji)}
                className="w-10 h-10 flex items-center justify-center text-2xl hover:scale-125 active:scale-95 hover:bg-gray-100 dark:hover:bg-[#202b36] rounded-xl transition-all duration-100"
              >
                {emoji}
              </button>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-7 sm:grid-cols-8 gap-1.5">
            {currentCategory.emojis.map((emoji, index) => (
              <button
                key={`${emoji}-${index}`}
                type="button"
                onClick={() => onSelectEmoji(emoji)}
                className="w-10 h-10 flex items-center justify-center text-2xl hover:scale-125 active:scale-95 hover:bg-gray-100 dark:hover:bg-[#202b36] rounded-xl transition-all duration-100"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Footer Info */}
      <div className="pt-1.5 border-t border-gray-200 dark:border-[#242f3d]/60 px-1.5 flex items-center justify-between text-[10px] text-gray-500 dark:text-[#708499]">
        <span>Telegram Web Emojis</span>
        <span>Click to insert</span>
      </div>
    </div>
  );
}
