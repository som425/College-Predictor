import { useState } from "react";
import { useGetColleges, useGetCollegeFilters } from "@workspace/api-client-react";
import { GlitchText } from "@/components/cyberpunk/GlitchText";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, ChevronLeft, ChevronRight, Filter, Building2 } from "lucide-react";
import { NeonButton } from "@/components/cyberpunk/NeonButton";
import { motion } from "framer-motion";

export default function Explore() {
  const [page, setPage]       = useState(0);
  const limit                 = 20;
  const [search, setSearch]   = useState("");
  const [branch, setBranch]   = useState<string>("all");
  const [category, setCategory] = useState<string>("all");

  const { data: filters }       = useGetCollegeFilters();
  const { data: collegesData, isLoading } = useGetColleges({
    limit,
    offset: page * limit,
    search:   search || undefined,
    branch:   branch   !== "all" ? branch   : undefined,
    category: category !== "all" ? category : undefined,
  });

  const totalPages = collegesData ? Math.ceil(collegesData.total / limit) : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:py-12">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-primary mb-1">
          <GlitchText text="DATABANK_EXPLORER" />
        </h1>
        <p className="font-mono text-muted-foreground text-xs sm:text-sm">
          QUERYING HISTORICAL ADMISSION RECORDS — {collegesData?.total?.toLocaleString() ?? "..."} ENTRIES
        </p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 mb-6 p-3 sm:p-4 border border-primary/20 rounded-lg bg-card/40 backdrop-blur">
        <div className="sm:col-span-2 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search institute..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
            className="pl-9 font-mono bg-background/50 border-primary/30 h-10"
          />
        </div>

        <Select value={branch} onValueChange={(v) => { setBranch(v); setPage(0); }}>
          <SelectTrigger className="font-mono bg-background/50 border-primary/30 h-10">
            <Filter className="w-3.5 h-3.5 mr-2 text-muted-foreground shrink-0" />
            <SelectValue placeholder="Branch" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Branches</SelectItem>
            {filters?.branches?.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={category} onValueChange={(v) => { setCategory(v); setPage(0); }}>
          <SelectTrigger className="font-mono bg-background/50 border-primary/30 h-10">
            <Filter className="w-3.5 h-3.5 mr-2 text-muted-foreground shrink-0" />
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {filters?.categories?.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Desktop: table — hidden on mobile */}
      <div className="hidden sm:block border border-border/50 rounded-lg overflow-hidden bg-card/60 backdrop-blur-md">
        <div className="overflow-x-auto">
          <table className="w-full text-sm font-mono text-left">
            <thead className="bg-background/80 text-primary border-b border-primary/30 uppercase text-xs">
              <tr>
                <th className="px-4 py-3">Institute</th>
                <th className="px-4 py-3 whitespace-nowrap">Branch</th>
                <th className="px-4 py-3 whitespace-nowrap">Category</th>
                <th className="px-4 py-3 whitespace-nowrap">Cutoff Rank</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 4 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 bg-primary/10 rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : collegesData?.records.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">NO_RECORDS_FOUND</td>
                </tr>
              ) : (
                collegesData?.records.map((record, i) => (
                  <tr key={i} className="hover:bg-primary/5 transition-colors">
                    <td className="px-4 py-3 font-medium text-foreground max-w-[280px]">
                      <span className="line-clamp-2 leading-snug">{record.instituteName}</span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{record.branch}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="px-2 py-1 rounded bg-secondary/10 text-secondary border border-secondary/20 text-xs">
                        {record.eligibleCategory}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-primary font-bold whitespace-nowrap">{record.closingRank.toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile: card list */}
      <div className="sm:hidden space-y-3">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="border border-primary/20 rounded-lg p-4 bg-card/60 animate-pulse">
              <div className="h-4 bg-primary/10 rounded mb-3 w-3/4" />
              <div className="h-3 bg-primary/10 rounded mb-2 w-1/2" />
              <div className="h-3 bg-primary/10 rounded w-1/3" />
            </div>
          ))
        ) : collegesData?.records.length === 0 ? (
          <div className="border border-primary/20 rounded-lg p-8 text-center font-mono text-muted-foreground bg-card/60">
            NO_RECORDS_FOUND
          </div>
        ) : (
          collegesData?.records.map((record, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className="border border-primary/20 rounded-lg p-4 bg-card/60 backdrop-blur"
            >
              <div className="flex items-start gap-2 mb-3">
                <Building2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <p className="font-mono text-sm font-bold text-foreground leading-snug">{record.instituteName}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div>
                  <span className="text-muted-foreground">BRANCH</span>
                  <p className="text-foreground mt-0.5 truncate">{record.branch}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">CATEGORY</span>
                  <p className="mt-0.5">
                    <span className="px-1.5 py-0.5 rounded bg-secondary/10 text-secondary border border-secondary/20">
                      {record.eligibleCategory}
                    </span>
                  </p>
                </div>
                <div className="col-span-2 mt-1 flex items-center justify-between border-t border-primary/10 pt-2">
                  <span className="text-muted-foreground">CUTOFF RANK</span>
                  <span className="text-primary font-bold text-base">{record.closingRank.toLocaleString()}</span>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-6 font-mono text-sm">
          <div className="text-muted-foreground text-xs text-center">
            PAGE {page + 1} OF {totalPages} &nbsp;·&nbsp; {collegesData?.total?.toLocaleString()} RECORDS
          </div>
          <div className="flex gap-2">
            <NeonButton variant="secondary" className="!py-2 !px-4 text-sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className="w-4 h-4 mr-1" /> PREV
            </NeonButton>
            <NeonButton variant="secondary" className="!py-2 !px-4 text-sm" disabled={page >= totalPages - 1} onClick={() => setPage((p) => p + 1)}>
              NEXT <ChevronRight className="w-4 h-4 ml-1" />
            </NeonButton>
          </div>
        </div>
      )}
    </div>
  );
}
