import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { PredictionResult, PredictionCollegeResult } from "@workspace/api-client-react";
import { Progress } from "@/components/ui/progress";
import { Shield, AlertTriangle, Zap, Download, ChevronDown, Search, SlidersHorizontal } from "lucide-react";
import { NeonButton } from "@/components/cyberpunk/NeonButton";

const PAGE_SIZE = 12;

interface PredictionResultsProps {
  results: PredictionResult;
}

function ResultCard({ college, index }: { college: PredictionCollegeResult; index: number }) {
  const getTierColors = (tier: string) => {
    switch (tier) {
      case "safe":     return "border-green-500/50 shadow-[0_0_15px_rgba(34,197,94,0.15)] bg-green-500/5";
      case "moderate": return "border-yellow-500/50 shadow-[0_0_15px_rgba(234,179,8,0.15)] bg-yellow-500/5";
      case "dream":    return "border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.15)] bg-red-500/5";
      default:         return "border-primary/50 bg-primary/5";
    }
  };

  const getTierIcon = (tier: string) => {
    switch (tier) {
      case "safe":     return <Shield className="w-4 h-4 text-green-500" />;
      case "moderate": return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case "dream":    return <Zap className="w-4 h-4 text-red-500" />;
      default:         return null;
    }
  };

  const tierTextColor =
    college.tier === "safe" ? "text-green-500" :
    college.tier === "moderate" ? "text-yellow-500" : "text-red-500";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.04, 0.5) }}
      className={`p-4 rounded-lg border backdrop-blur-sm ${getTierColors(college.tier)}`}
    >
      <div className="flex justify-between items-start mb-2 gap-2">
        <h4 className="font-bold text-sm leading-snug flex-1">{college.instituteName}</h4>
        <div className={`flex items-center gap-1 px-2 py-1 bg-background/80 rounded border border-current text-xs font-mono uppercase shrink-0 ${tierTextColor}`}>
          {getTierIcon(college.tier)}
          <span>{college.tier}</span>
        </div>
      </div>

      <div className="space-y-1.5 mt-3 text-xs font-mono">
        <div className="flex justify-between text-muted-foreground border-b border-border/40 pb-1">
          <span>BRANCH</span>
          <span className="text-foreground text-right ml-2 truncate max-w-[180px]">{college.branch}</span>
        </div>
        <div className="flex justify-between text-muted-foreground border-b border-border/40 pb-1">
          <span>CATEGORY</span>
          <span className="text-foreground">{college.allottedCategory}</span>
        </div>
        <div className="flex justify-between text-muted-foreground border-b border-border/40 pb-1">
          <span>CUTOFF RANK</span>
          <span className="text-primary font-bold">{college.closingRank.toLocaleString()}</span>
        </div>
        <div className="flex justify-between text-muted-foreground pb-1">
          <span>CONFIDENCE</span>
          <span className={`font-bold ${tierTextColor}`}>{college.confidence}%</span>
        </div>
        <Progress value={college.confidence} className="h-1 bg-background/50" />
      </div>
    </motion.div>
  );
}

interface TierSectionProps {
  colleges: PredictionCollegeResult[];
  tier: "safe" | "moderate" | "dream";
  searchQuery: string;
}

function TierSection({ colleges, tier, searchQuery }: TierSectionProps) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return colleges;
    const q = searchQuery.toLowerCase();
    return colleges.filter(
      (c) =>
        c.instituteName.toLowerCase().includes(q) ||
        c.branch.toLowerCase().includes(q) ||
        c.allottedCategory.toLowerCase().includes(q)
    );
  }, [colleges, searchQuery]);

  const visible = filtered.slice(0, visibleCount);
  const remaining = filtered.length - visibleCount;
  const hasMore = remaining > 0;

  if (filtered.length === 0) return null;

  const config = {
    safe:     { label: "SAFE_ZONES",    icon: Shield,        color: "text-green-500",  border: "border-green-500" },
    moderate: { label: "MODERATE_RISK", icon: AlertTriangle, color: "text-yellow-500", border: "border-yellow-500" },
    dream:    { label: "DREAM_TARGETS", icon: Zap,           color: "text-red-500",    border: "border-red-500" },
  }[tier];

  const Icon = config.icon;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className={`font-mono flex items-center gap-2 border-l-2 pl-3 ${config.color} ${config.border}`}>
          <Icon className="w-4 h-4" />
          <span>{config.label}</span>
          <span className="text-muted-foreground font-normal text-sm">
            [{filtered.length} of {colleges.length} shown]
          </span>
        </h4>
        {searchQuery && filtered.length !== colleges.length && (
          <span className="font-mono text-xs text-muted-foreground">
            {filtered.length} match search
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        <AnimatePresence initial={false}>
          {visible.map((c, i) => (
            <ResultCard
              key={`${tier}-${i}-${c.instituteName}-${c.branch}-${c.allottedCategory}`}
              college={c}
              index={i}
            />
          ))}
        </AnimatePresence>
      </div>

      {hasMore && (
        <div className="flex flex-col items-center gap-2 pt-2">
          <NeonButton
            onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
            glowColor={
              tier === "safe" ? "rgba(34,197,94,0.3)" :
              tier === "moderate" ? "rgba(234,179,8,0.3)" :
              "rgba(239,68,68,0.3)"
            }
            className={`border-0 ring-1 ${
              tier === "safe"     ? "ring-green-500/40 text-green-400 hover:text-green-300" :
              tier === "moderate" ? "ring-yellow-500/40 text-yellow-400 hover:text-yellow-300" :
                                    "ring-red-500/40 text-red-400 hover:text-red-300"
            }`}
          >
            <ChevronDown className="w-4 h-4 mr-2" />
            LOAD MORE ({remaining} remaining)
          </NeonButton>
          <button
            onClick={() => setVisibleCount(filtered.length)}
            className="font-mono text-xs text-muted-foreground hover:text-foreground transition-colors underline underline-offset-2"
          >
            Show all {filtered.length}
          </button>
        </div>
      )}
    </div>
  );
}

export function PredictionResults({ results }: PredictionResultsProps) {
  const [search, setSearch] = useState("");

  const totalShown =
    (search
      ? [
          ...results.safe.filter((c) => matchesSearch(c, search)),
          ...results.moderate.filter((c) => matchesSearch(c, search)),
          ...results.dream.filter((c) => matchesSearch(c, search)),
        ].length
      : results.totalMatches);

  return (
    <div className="w-full max-w-6xl mx-auto mt-8 sm:mt-12 space-y-5 sm:space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-primary/30 pb-4">
        <div>
          <h3 className="text-xl sm:text-2xl font-display font-bold text-primary tracking-widest">
            ANALYSIS_COMPLETE
          </h3>
          <p className="font-mono text-xs sm:text-sm text-muted-foreground mt-0.5">
            <span className="text-primary font-bold">{totalShown.toLocaleString()}</span>
            {search ? ` of ${results.totalMatches.toLocaleString()} matching` : " total matching"} colleges found
          </p>
        </div>
        <NeonButton variant="secondary" onClick={() => window.print()} className="self-start sm:self-auto !py-2 !px-3 text-xs flex items-center gap-2 no-print">
          <Download className="w-4 h-4" /> EXPORT
        </NeonButton>
      </div>

      {/* Tier summary row */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3 font-mono">
        {[
          { label: "SAFE",     count: results.safe.length,     color: "text-green-400",  bg: "bg-green-500/10 border-green-500/30" },
          { label: "MODERATE", count: results.moderate.length, color: "text-yellow-400", bg: "bg-yellow-500/10 border-yellow-500/30" },
          { label: "DREAM",    count: results.dream.length,    color: "text-red-400",    bg: "bg-red-500/10 border-red-500/30" },
        ].map((t) => (
          <div key={t.label} className={`border rounded-lg px-2 sm:px-3 py-2 sm:py-3 text-center ${t.bg}`}>
            <div className={`text-xl sm:text-2xl font-bold ${t.color}`}>{t.count}</div>
            <div className="text-muted-foreground tracking-widest text-[10px] sm:text-xs">{t.label}</div>
          </div>
        ))}
      </div>

      {/* Search bar */}
      {results.totalMatches > 0 && (
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary/50" />
          <input
            type="text"
            placeholder="Search by college, branch or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-black/50 border border-primary/30 rounded pl-10 pr-16 py-2.5 font-mono text-sm placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary transition-colors"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground font-mono text-xs">
              ✕ CLEAR
            </button>
          )}
        </div>
      )}

      {/* No results */}
      {results.totalMatches === 0 && (
        <div className="text-center py-16 border border-primary/20 rounded-lg bg-primary/5">
          <SlidersHorizontal className="w-12 h-12 mx-auto text-primary/30 mb-4" />
          <p className="font-mono text-muted-foreground">NO MATCHING COLLEGES FOUND</p>
          <p className="font-mono text-xs text-muted-foreground/60 mt-2">
            Try adjusting your rank, category, or removing the branch/institute type filter.
          </p>
        </div>
      )}

      {/* Tier sections */}
      <TierSection colleges={results.safe}     tier="safe"     searchQuery={search} />
      <TierSection colleges={results.moderate} tier="moderate" searchQuery={search} />
      <TierSection colleges={results.dream}    tier="dream"    searchQuery={search} />
    </div>
  );
}

function matchesSearch(c: PredictionCollegeResult, q: string): boolean {
  const lq = q.toLowerCase();
  return (
    c.instituteName.toLowerCase().includes(lq) ||
    c.branch.toLowerCase().includes(lq) ||
    c.allottedCategory.toLowerCase().includes(lq)
  );
}
