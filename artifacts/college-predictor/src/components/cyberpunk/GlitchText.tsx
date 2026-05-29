import { useEffect, useState } from "react";

export function GlitchText({ text, className = "" }: { text: string; className?: string }) {
  const [isGlitching, setIsGlitching] = useState(false);

  useEffect(() => {
    const glitchInterval = setInterval(() => {
      setIsGlitching(true);
      setTimeout(() => setIsGlitching(false), 200);
    }, Math.random() * 5000 + 3000);

    return () => clearInterval(glitchInterval);
  }, []);

  return (
    <div className={`relative inline-block ${className}`}>
      <span className={isGlitching ? "opacity-0" : ""}>{text}</span>
      {isGlitching && (
        <>
          <span className="absolute top-0 left-[2px] text-red-500 animate-pulse-fast mix-blend-screen">{text}</span>
          <span className="absolute top-0 -left-[2px] text-blue-500 animate-pulse-fast mix-blend-screen">{text}</span>
        </>
      )}
    </div>
  );
}
