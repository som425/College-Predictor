import { useState } from "react";
import { useGetColleges, useGetCollegeFilters } from "@workspace/api-client-react";
import { GlitchText } from "@/components/cyberpunk/GlitchText";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, ChevronLeft, ChevronRight, Filter } from "lucide-react";
import { NeonButton } from "@/components/cyberpunk/NeonButton";

export default function Explore() {
  const [page, setPage] = useState(0);
  const limit = 20;
  const [search, setSearch] = useState("");
  const [branch, setBranch] = useState<string>("all");
  const [category, setCategory] = useState<string>("all");

  const { data: filters } = useGetCollegeFilters();
  
  const { data: collegesData, isLoading } = useGetColleges({
    limit,
    offset: page * limit,
    search: search || undefined,
    branch: branch !== "all" ? branch : undefined,
    category: category !== "all" ? category : undefined,
  });

  const totalPages = collegesData ? Math.ceil(collegesData.total / limit) : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-primary mb-2">
          <GlitchText text="DATABANK_EXPLORER" />
        </h1>
        <p className="font-mono text-muted-foreground text-sm">
          QUERYING HISTORICAL ADMISSION RECORDS.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8 p-4 border border-primary/20 rounded-lg bg-card/40 backdrop-blur">
        <div className="col-span-1 md:col-span-2 relative">
          <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search institute name..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 font-mono bg-background/50 border-primary/30"
          />
        </div>
        
        <Select value={branch} onValueChange={setBranch}>
          <SelectTrigger className="font-mono bg-background/50 border-primary/30">
            <Filter className="w-4 h-4 mr-2 text-muted-foreground" />
            <SelectValue placeholder="Branch" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Branches</SelectItem>
            {filters?.branches?.map(b => (
              <SelectItem key={b} value={b}>{b}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="font-mono bg-background/50 border-primary/30">
            <Filter className="w-4 h-4 mr-2 text-muted-foreground" />
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {filters?.categories?.map(c => (
              <SelectItem key={c} value={c}>{c}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="border border-border/50 rounded-lg overflow-hidden bg-card/60 backdrop-blur-md">
        <div className="overflow-x-auto">
          <table className="w-full text-sm font-mono text-left">
            <thead className="bg-background/80 text-primary border-b border-primary/30 uppercase">
              <tr>
                <th className="px-4 py-3">Institute</th>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Cutoff Rank</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {isLoading ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground animate-pulse">
                    QUERYING_DATABANKS...
                  </td>
                </tr>
              ) : collegesData?.records.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                    NO_RECORDS_FOUND
                  </td>
                </tr>
              ) : (
                collegesData?.records.map((record, i) => (
                  <tr key={i} className="hover:bg-primary/5 transition-colors">
                    <td className="px-4 py-3 font-medium text-foreground">{record.instituteName}</td>
                    <td className="px-4 py-3 text-muted-foreground">{record.branch}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-1 rounded bg-secondary/10 text-secondary border border-secondary/20 text-xs">
                        {record.eligibleCategory}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-primary">{record.closingRank.toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-6 font-mono text-sm">
          <div className="text-muted-foreground">
            PAGE {page + 1} OF {totalPages}
          </div>
          <div className="flex gap-2">
            <NeonButton 
              variant="secondary" 
              className="!py-1 !px-3"
              disabled={page === 0}
              onClick={() => setPage(p => p - 1)}
            >
              <ChevronLeft className="w-4 h-4" /> PREV
            </NeonButton>
            <NeonButton 
              variant="secondary" 
              className="!py-1 !px-3"
              disabled={page >= totalPages - 1}
              onClick={() => setPage(p => p + 1)}
            >
              NEXT <ChevronRight className="w-4 h-4" />
            </NeonButton>
          </div>
        </div>
      )}
    </div>
  );
}
