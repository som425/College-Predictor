import { useState, useEffect } from "react";
import { useGetStats } from "@workspace/api-client-react";
import { motion, useAnimation, useInView } from "framer-motion";
import { useRef } from "react";

function Counter({ value, label }: { value: number; label: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);

  useEffect(() => {
    if (inView) {
      let start = 0;
      const end = value;
      if (start === end) return;
      
      const duration = 2000;
      const startTime = performance.now();
      
      const animate = (currentTime: number) => {
        const elapsedTime = currentTime - startTime;
        const progress = Math.min(elapsedTime / duration, 1);
        const easeOutQuart = 1 - Math.pow(1 - progress, 4);
        
        setCount(Math.floor(easeOutQuart * end));
        
        if (progress < 1) {
          requestAnimationFrame(animate);
        }
      };
      
      requestAnimationFrame(animate);
    }
  }, [value, inView]);

  return (
    <div ref={ref} className="flex flex-col items-center justify-center p-4 border border-primary/20 bg-background/40 backdrop-blur rounded-lg neon-border">
      <div className="text-4xl font-display font-bold text-primary neon-text mb-2">
        {count.toLocaleString()}
      </div>
      <div className="text-xs font-mono text-muted-foreground uppercase tracking-widest">
        {label}
      </div>
    </div>
  );
}

export function StatCounter() {
  const { data: stats } = useGetStats();

  if (!stats) return null;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full max-w-4xl mx-auto my-12">
      <Counter value={stats.totalRecords || 0} label="Data Points" />
      <Counter value={stats.uniqueInstitutes || 0} label="Institutions" />
      <Counter value={stats.uniqueBranches || 0} label="Branches" />
      <Counter value={stats.uniqueCategories || 0} label="Categories" />
    </div>
  );
}
