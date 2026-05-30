import { useState, useEffect, useRef } from "react";
import { useGetStats } from "@workspace/api-client-react";
import { useInView } from "framer-motion";

function Counter({ value, label }: { value: number; label: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });

  useEffect(() => {
    if (!inView || value === 0) return;
    let start = 0;
    const duration = 1800;
    const startTime = performance.now();
    const animate = (now: number) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 4);
      setCount(Math.floor(ease * value));
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, [value, inView]);

  return (
    <div
      ref={ref}
      className="flex flex-col items-center justify-center p-3 sm:p-4 border border-primary/20 bg-background/40 backdrop-blur rounded-lg neon-border"
    >
      <div className="text-2xl sm:text-4xl font-display font-bold text-primary neon-text mb-1">
        {count.toLocaleString()}
      </div>
      <div className="text-[10px] sm:text-xs font-mono text-muted-foreground uppercase tracking-widest text-center">
        {label}
      </div>
    </div>
  );
}

export function StatCounter() {
  const { data: stats } = useGetStats();
  if (!stats) return null;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-3xl mx-auto mb-8 sm:mb-12">
      <Counter value={stats.totalRecords    || 0} label="Data Points"  />
      <Counter value={stats.uniqueInstitutes || 0} label="Institutions" />
      <Counter value={stats.uniqueBranches   || 0} label="Branches"     />
      <Counter value={stats.uniqueCategories || 0} label="Categories"   />
    </div>
  );
}
