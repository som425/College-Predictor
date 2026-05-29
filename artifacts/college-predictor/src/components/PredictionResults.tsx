import { motion } from "framer-motion";
import { PredictionResult, PredictionCollegeResult } from "@workspace/api-client-react";
import { Progress } from "@/components/ui/progress";
import { Shield, AlertTriangle, Zap, Download } from "lucide-react";
import { NeonButton } from "@/components/cyberpunk/NeonButton";

interface PredictionResultsProps {
  results: PredictionResult;
}

function ResultCard({ college, index }: { college: PredictionCollegeResult; index: number }) {
  const getTierColors = (tier: string) => {
    switch (tier) {
      case "safe": return "border-green-500/50 shadow-[0_0_15px_rgba(34,197,94,0.15)] bg-green-500/5";
      case "moderate": return "border-yellow-500/50 shadow-[0_0_15px_rgba(234,179,8,0.15)] bg-yellow-500/5";
      case "dream": return "border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.15)] bg-red-500/5";
      default: return "border-primary/50 shadow-[0_0_15px_rgba(0,245,255,0.15)] bg-primary/5";
    }
  };

  const getTierIcon = (tier: string) => {
    switch (tier) {
      case "safe": return <Shield className="w-4 h-4 text-green-500" />;
      case "moderate": return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case "dream": return <Zap className="w-4 h-4 text-red-500" />;
      default: return null;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className={`p-4 rounded-lg border backdrop-blur-sm ${getTierColors(college.tier)}`}
    >
      <div className="flex justify-between items-start mb-2">
        <h4 className="font-bold text-sm md:text-base leading-tight pr-4">{college.instituteName}</h4>
        <div className="flex items-center gap-1 px-2 py-1 bg-background/80 rounded border border-current text-xs font-mono uppercase">
          {getTierIcon(college.tier)}
          <span className={
            college.tier === "safe" ? "text-green-500" :
            college.tier === "moderate" ? "text-yellow-500" : "text-red-500"
          }>{college.tier}</span>
        </div>
      </div>
      
      <div className="space-y-2 mt-4 text-xs font-mono">
        <div className="flex justify-between text-muted-foreground border-b border-border/50 pb-1">
          <span>BRANCH:</span>
          <span className="text-foreground text-right">{college.branch}</span>
        </div>
        <div className="flex justify-between text-muted-foreground border-b border-border/50 pb-1">
          <span>CUTOFF:</span>
          <span className="text-primary">{college.closingRank.toLocaleString()}</span>
        </div>
        <div className="flex justify-between text-muted-foreground pb-1">
          <span>CONFIDENCE:</span>
          <span className="text-foreground">{college.confidence}%</span>
        </div>
        <Progress value={college.confidence} className="h-1 bg-background/50" />
      </div>
    </motion.div>
  );
}

export function PredictionResults({ results }: PredictionResultsProps) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="w-full max-w-6xl mx-auto mt-12 space-y-8">
      <div className="flex items-center justify-between border-b border-primary/30 pb-4">
        <h3 className="text-2xl font-display font-bold text-primary tracking-widest">
          ANALYSIS_COMPLETE <span className="text-muted-foreground text-sm">[{results.totalMatches} MATCHES]</span>
        </h3>
        <NeonButton variant="secondary" onClick={handlePrint} className="!py-2 !px-4 text-xs flex items-center gap-2 no-print">
          <Download className="w-4 h-4" /> EXPORT
        </NeonButton>
      </div>

      {results.safe.length > 0 && (
        <div className="space-y-4">
          <h4 className="font-mono text-green-500 flex items-center gap-2 border-l-2 border-green-500 pl-2">
            <Shield className="w-4 h-4" /> SAFE_ZONES [{results.safe.length}]
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {results.safe.slice(0, 9).map((c, i) => (
              <ResultCard key={`${c.instituteName}-${c.branch}`} college={c} index={i} />
            ))}
          </div>
        </div>
      )}

      {results.moderate.length > 0 && (
        <div className="space-y-4">
          <h4 className="font-mono text-yellow-500 flex items-center gap-2 border-l-2 border-yellow-500 pl-2">
            <AlertTriangle className="w-4 h-4" /> MODERATE_RISK [{results.moderate.length}]
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {results.moderate.slice(0, 9).map((c, i) => (
              <ResultCard key={`${c.instituteName}-${c.branch}`} college={c} index={i} />
            ))}
          </div>
        </div>
      )}

      {results.dream.length > 0 && (
        <div className="space-y-4">
          <h4 className="font-mono text-red-500 flex items-center gap-2 border-l-2 border-red-500 pl-2">
            <Zap className="w-4 h-4" /> DREAM_TARGETS [{results.dream.length}]
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {results.dream.slice(0, 9).map((c, i) => (
              <ResultCard key={`${c.instituteName}-${c.branch}`} college={c} index={i} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
