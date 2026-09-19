export function TypoBackground({ text }: { text: string }) {
  return (
    <div className="fixed inset-0 pointer-events-none flex items-center justify-center overflow-hidden z-0 select-none">
      <h1 
        className="text-[15rem] md:text-[25rem] font-black tracking-tighter text-transparent whitespace-nowrap -rotate-[10deg] opacity-[0.03]"
        style={{ WebkitTextStroke: "2px hsl(var(--foreground))" }}
      >
        {text}
      </h1>
    </div>
  );
}
