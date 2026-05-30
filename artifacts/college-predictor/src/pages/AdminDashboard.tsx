import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { GlitchText } from "@/components/cyberpunk/GlitchText";
import { NeonButton } from "@/components/cyberpunk/NeonButton";
import {
  Database, Upload, Search, Trash2, RefreshCw, BarChart3,
  FileType, CheckCircle, XCircle, AlertCircle,
  TrendingUp, Building2, GitBranch, LogOut,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

const API_BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";

type RoundKey = "first_round" | "upgrade_round" | "second_round";
const ROUNDS: { key: RoundKey; label: string; sublabel: string; color: string }[] = [
  { key: "first_round",   label: "FIRST ROUND",   sublabel: "Initial cutoffs",  color: "text-primary" },
  { key: "upgrade_round", label: "UPGRADE ROUND",  sublabel: "Upgrade cutoffs",  color: "text-secondary" },
  { key: "second_round",  label: "SECOND ROUND",   sublabel: "Final cutoffs",    color: "text-accent" },
];

interface Analytics {
  totalRecords: number;
  firstRoundCount: number;
  upgradeRoundCount: number;
  secondRoundCount: number;
  topBranches: { branch: string; count: number }[];
  topInstitutes: { name: string; count: number }[];
}

interface CollegeRecord {
  id: number;
  instituteName: string;
  branch: string;
  allottedCategory: string;
  closingRank: number;
  openingRank: number;
  roundType: string;
  instituteType: string;
  sourceFile: string;
  createdAt: string;
}

type Tab = "overview" | "records" | "upload";

const TAB_CONFIG: { key: Tab; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "overview", label: "OVERVIEW", shortLabel: "STATS",   icon: BarChart3 },
  { key: "records",  label: "RECORDS",  shortLabel: "RECORDS", icon: Database  },
  { key: "upload",   label: "UPLOAD",   shortLabel: "UPLOAD",  icon: Upload    },
];

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<Tab>("overview");

  const [analytics, setAnalytics]           = useState<Analytics | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  const [records, setRecords]               = useState<CollegeRecord[]>([]);
  const [totalRecords, setTotalRecords]     = useState(0);
  const [search, setSearch]                 = useState("");
  const [filterRound, setFilterRound]       = useState<string>("all");
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [page, setPage]                     = useState(0);
  const PAGE_SIZE = 50;

  const [uploads, setUploads] = useState<Record<RoundKey, { file: File | null; isUploading: boolean; result: string | null }>>({
    first_round:   { file: null, isUploading: false, result: null },
    upgrade_round: { file: null, isUploading: false, result: null },
    second_round:  { file: null, isUploading: false, result: null },
  });

  const fetchAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    try {
      const res  = await fetch(`${API_BASE}/api/admin/analytics`, { credentials: "include" });
      const data = await res.json();
      setAnalytics(data);
    } catch { toast({ title: "Error", description: "Failed to load analytics", variant: "destructive" }); }
    finally   { setAnalyticsLoading(false); }
  }, [toast]);

  const fetchRecords = useCallback(async () => {
    setRecordsLoading(true);
    try {
      const params = new URLSearchParams({
        limit:  String(PAGE_SIZE),
        offset: String(page * PAGE_SIZE),
        ...(search ? { search } : {}),
        ...(filterRound !== "all" ? { round: filterRound } : {}),
      });
      const res  = await fetch(`${API_BASE}/api/admin/records?${params}`, { credentials: "include" });
      const data = await res.json();
      setRecords(data.records ?? []);
      setTotalRecords(data.total ?? 0);
    } catch { toast({ title: "Error", description: "Failed to load records", variant: "destructive" }); }
    finally  { setRecordsLoading(false); }
  }, [page, search, filterRound, toast]);

  useEffect(() => { fetchAnalytics(); }, [fetchAnalytics]);
  useEffect(() => { if (activeTab === "records") fetchRecords(); }, [activeTab, fetchRecords]);

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this record permanently?")) return;
    try {
      await fetch(`${API_BASE}/api/admin/records/${id}`, { method: "DELETE", credentials: "include" });
      toast({ title: "Deleted", description: `Record #${id} removed` });
      fetchRecords(); fetchAnalytics(); queryClient.invalidateQueries();
    } catch { toast({ title: "Error", description: "Delete failed", variant: "destructive" }); }
  };

  const handleDeleteRound = async (round: string) => {
    if (!confirm(`Delete ALL records for ${round.replace(/_/g, " ")}? This cannot be undone.`)) return;
    try {
      const res  = await fetch(`${API_BASE}/api/admin/records/round/${round}`, { method: "DELETE", credentials: "include" });
      const data = await res.json();
      toast({ title: "Round cleared", description: `Deleted ${data.deleted} records` });
      fetchAnalytics(); fetchRecords(); queryClient.invalidateQueries();
    } catch { toast({ title: "Error", description: "Delete failed", variant: "destructive" }); }
  };

  const handleFileUpload = async (round: RoundKey) => {
    const file = uploads[round].file;
    if (!file) return;
    setUploads((p) => ({ ...p, [round]: { ...p[round], isUploading: true, result: null } }));
    const form = new FormData();
    form.append("file", file);
    try {
      const res  = await fetch(`${API_BASE}/api/csv/upload?round=${round}`, { method: "POST", credentials: "include", body: form });
      const data = await res.json();
      setUploads((p) => ({ ...p, [round]: { ...p[round], isUploading: false, result: data.message } }));
      if (data.success) { toast({ title: "Upload successful", description: data.message }); fetchAnalytics(); queryClient.invalidateQueries(); }
      else toast({ title: "Upload failed", description: data.message, variant: "destructive" });
    } catch {
      setUploads((p) => ({ ...p, [round]: { ...p[round], isUploading: false, result: "Network error" } }));
    }
  };

  const totalPages = Math.ceil(totalRecords / PAGE_SIZE);

  const roundBadge = (rt: string) => {
    if (rt === "first_round")   return "border-cyan-500/30 text-cyan-400 bg-cyan-400/10";
    if (rt === "upgrade_round") return "border-blue-500/30 text-blue-400 bg-blue-400/10";
    return "border-purple-500/30 text-purple-400 bg-purple-400/10";
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-6 sm:py-8">

      {/* ── Header ── */}
      <div className="flex items-start sm:items-center justify-between mb-6 gap-3">
        <div className="min-w-0">
          <GlitchText className="text-xl sm:text-3xl font-bold text-primary mb-0.5" text="ADMIN.CORE" />
          <p className="font-mono text-[10px] sm:text-xs text-muted-foreground tracking-widest truncate">
            {user?.email} — CLEARANCE: ALPHA
          </p>
        </div>
        <NeonButton onClick={logout} glowColor="rgba(255,50,50,0.3)" className="shrink-0 border-red-500/40 text-red-400 hover:text-red-300 !px-3 !py-2 text-xs">
          <LogOut className="w-4 h-4 sm:mr-2" />
          <span className="hidden sm:inline">LOGOUT</span>
        </NeonButton>
      </div>

      {/* ── Tabs ── */}
      <div className="flex border-b border-primary/20 mb-6">
        {TAB_CONFIG.map(({ key, label, shortLabel, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`flex items-center gap-1.5 px-3 sm:px-6 py-3 font-mono text-xs sm:text-sm tracking-widest uppercase transition-all border-b-2 ${
              activeTab === key
                ? "text-primary border-primary"
                : "text-muted-foreground border-transparent hover:text-primary/70"
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">{label}</span>
            <span className="sm:hidden">{shortLabel}</span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">

        {/* ══ OVERVIEW ══ */}
        {activeTab === "overview" && (
          <motion.div key="overview" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {/* Analytics cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              {[
                { label: "TOTAL",   value: analytics?.totalRecords     ?? 0, icon: Database,   color: "text-primary"  },
                { label: "ROUND 1", value: analytics?.firstRoundCount  ?? 0, icon: TrendingUp,  color: "text-cyan-400" },
                { label: "UPGRADE", value: analytics?.upgradeRoundCount ?? 0, icon: TrendingUp, color: "text-blue-400" },
                { label: "ROUND 2", value: analytics?.secondRoundCount ?? 0, icon: TrendingUp,  color: "text-purple-400" },
              ].map((card, i) => (
                <motion.div
                  key={card.label}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.08 }}
                  className="border border-primary/20 rounded-lg p-3 sm:p-5 relative overflow-hidden"
                  style={{ background: "rgba(0,0,0,0.6)" }}
                >
                  <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
                  <card.icon className={`w-5 h-5 ${card.color} mb-2`} />
                  {analyticsLoading
                    ? <div className="h-7 w-16 bg-primary/10 animate-pulse rounded" />
                    : <div className={`text-2xl sm:text-3xl font-bold font-mono ${card.color}`}>{card.value.toLocaleString()}</div>
                  }
                  <div className="font-mono text-[10px] sm:text-xs text-muted-foreground mt-1 tracking-wider">{card.label}</div>
                </motion.div>
              ))}
            </div>

            {/* Top branches + institutes */}
            <div className="grid sm:grid-cols-2 gap-4">
              {[
                { title: "TOP BRANCHES",   icon: GitBranch, color: "text-primary",   data: analytics?.topBranches?.slice(0,8).map(b => ({ name: b.branch, count: b.count })), barColor: "bg-primary/60",   maxVal: analytics?.topBranches?.[0]?.count || 1 },
                { title: "TOP INSTITUTES", icon: Building2, color: "text-secondary", data: analytics?.topInstitutes?.slice(0,8).map(i => ({ name: i.name, count: i.count })), barColor: "bg-secondary/60", maxVal: analytics?.topInstitutes?.[0]?.count || 1 },
              ].map((panel) => (
                <div key={panel.title} className="border border-primary/20 rounded-lg p-4 sm:p-6" style={{ background: "rgba(0,0,0,0.6)" }}>
                  <div className="flex items-center gap-2 mb-4">
                    <panel.icon className={`w-5 h-5 ${panel.color}`} />
                    <h3 className={`font-mono text-xs sm:text-sm ${panel.color} tracking-widest`}>{panel.title}</h3>
                  </div>
                  <div className="space-y-2">
                    {panel.data?.map((item, i) => (
                      <div key={item.name} className="flex items-center gap-2">
                        <span className="font-mono text-xs text-muted-foreground w-4 shrink-0">{i + 1}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-center gap-2">
                            <span className="font-mono text-xs text-foreground truncate">{item.name}</span>
                            <span className={`font-mono text-xs ${panel.color} shrink-0`}>{item.count}</span>
                          </div>
                          <div className="h-1 bg-primary/10 rounded mt-1">
                            <div className={`h-1 ${panel.barColor} rounded`} style={{ width: `${Math.min(100, (item.count / panel.maxVal) * 100)}%` }} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 flex justify-end">
              <NeonButton onClick={fetchAnalytics} glowColor="rgba(0,245,255,0.2)">
                <RefreshCw className="w-4 h-4 mr-2" /> REFRESH DATA
              </NeonButton>
            </div>
          </motion.div>
        )}

        {/* ══ RECORDS ══ */}
        {activeTab === "records" && (
          <motion.div key="records" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-2 mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary/50" />
                <input
                  type="text"
                  placeholder="Search colleges, branches..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(0); }}
                  className="w-full bg-black/60 border border-primary/30 rounded pl-10 pr-4 py-2.5 font-mono text-sm focus:outline-none focus:border-primary transition-colors"
                />
              </div>
              <div className="flex gap-2 flex-wrap sm:flex-nowrap">
                <select
                  value={filterRound}
                  onChange={(e) => { setFilterRound(e.target.value); setPage(0); }}
                  className="flex-1 sm:flex-none bg-black/60 border border-primary/30 rounded px-3 py-2.5 font-mono text-sm focus:outline-none focus:border-primary transition-colors min-w-[120px]"
                >
                  <option value="all">All Rounds</option>
                  <option value="first_round">Round 1</option>
                  <option value="upgrade_round">Upgrade</option>
                  <option value="second_round">Round 2</option>
                </select>
                <button onClick={fetchRecords} className="p-2.5 border border-primary/30 rounded bg-black/60 text-primary hover:bg-primary/10 transition-colors">
                  <RefreshCw className="w-4 h-4" />
                </button>
                <button
                  onClick={() => filterRound !== "all" && handleDeleteRound(filterRound)}
                  disabled={filterRound === "all"}
                  className="flex items-center gap-1.5 px-3 py-2 border border-red-500/40 rounded bg-black/60 font-mono text-xs text-red-400 hover:bg-red-400/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">CLEAR ROUND</span>
                  <span className="sm:hidden">CLEAR</span>
                </button>
              </div>
            </div>

            <div className="font-mono text-xs text-muted-foreground mb-3">
              {records.length} OF {totalRecords.toLocaleString()} RECORDS
            </div>

            {/* Desktop: table */}
            <div className="hidden sm:block border border-primary/20 rounded-lg overflow-hidden" style={{ background: "rgba(0,0,0,0.6)" }}>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-primary/20">
                      {["ID", "INSTITUTE", "BRANCH", "CATEGORY", "RANK", "ROUND", ""].map((h) => (
                        <th key={h} className="px-4 py-3 text-left font-mono text-xs text-primary/70 tracking-wider whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {recordsLoading ? (
                      Array.from({ length: 5 }).map((_, i) => (
                        <tr key={i} className="border-b border-primary/10">
                          {Array.from({ length: 7 }).map((_, j) => (
                            <td key={j} className="px-4 py-3"><div className="h-4 bg-primary/10 rounded animate-pulse" /></td>
                          ))}
                        </tr>
                      ))
                    ) : records.length === 0 ? (
                      <tr><td colSpan={7} className="px-4 py-12 text-center font-mono text-muted-foreground">NO RECORDS FOUND</td></tr>
                    ) : (
                      records.map((r) => (
                        <motion.tr key={r.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border-b border-primary/10 hover:bg-primary/5 transition-colors">
                          <td className="px-4 py-3 font-mono text-xs text-muted-foreground">#{r.id}</td>
                          <td className="px-4 py-3 font-mono text-xs text-foreground max-w-[200px] truncate">{r.instituteName}</td>
                          <td className="px-4 py-3 font-mono text-xs text-foreground max-w-[130px] truncate">{r.branch}</td>
                          <td className="px-4 py-3 font-mono text-xs text-secondary whitespace-nowrap">{r.allottedCategory}</td>
                          <td className="px-4 py-3 font-mono text-xs text-primary whitespace-nowrap">{r.closingRank.toLocaleString()}</td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className={`font-mono text-xs px-2 py-1 rounded border ${roundBadge(r.roundType)}`}>
                              {r.roundType === "first_round" ? "R1" : r.roundType === "upgrade_round" ? "UPG" : "R2"}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <button onClick={() => handleDelete(r.id)} className="text-red-400/60 hover:text-red-400 transition-colors p-1">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </motion.tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile: card list */}
            <div className="sm:hidden space-y-3">
              {recordsLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="border border-primary/20 rounded-lg p-4 bg-black/60 animate-pulse">
                    <div className="h-4 bg-primary/10 rounded mb-2 w-3/4" />
                    <div className="h-3 bg-primary/10 rounded mb-1 w-1/2" />
                    <div className="h-3 bg-primary/10 rounded w-1/3" />
                  </div>
                ))
              ) : records.length === 0 ? (
                <div className="border border-primary/20 rounded-lg p-8 text-center font-mono text-muted-foreground bg-black/60">NO RECORDS FOUND</div>
              ) : (
                records.map((r) => (
                  <motion.div key={r.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border border-primary/20 rounded-lg p-3 bg-black/60">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <p className="font-mono text-xs text-foreground leading-snug flex-1">{r.instituteName}</p>
                      <button onClick={() => handleDelete(r.id)} className="text-red-400/60 hover:text-red-400 transition-colors shrink-0 p-1">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] font-mono">
                      <div><span className="text-muted-foreground">BRANCH  </span><span className="text-foreground">{r.branch}</span></div>
                      <div><span className="text-muted-foreground">CAT     </span><span className="text-secondary">{r.allottedCategory}</span></div>
                      <div><span className="text-muted-foreground">RANK    </span><span className="text-primary font-bold">{r.closingRank.toLocaleString()}</span></div>
                      <div>
                        <span className={`px-1.5 py-0.5 rounded border text-[10px] ${roundBadge(r.roundType)}`}>
                          {r.roundType === "first_round" ? "ROUND 1" : r.roundType === "upgrade_round" ? "UPGRADE" : "ROUND 2"}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4">
                <span className="font-mono text-xs text-muted-foreground">{page + 1} / {totalPages}</span>
                <div className="flex gap-2">
                  <NeonButton onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0} glowColor="rgba(0,245,255,0.2)" className="!px-4 !py-2 text-sm">← PREV</NeonButton>
                  <NeonButton onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1} glowColor="rgba(0,245,255,0.2)" className="!px-4 !py-2 text-sm">NEXT →</NeonButton>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* ══ UPLOAD ══ */}
        {activeTab === "upload" && (
          <motion.div key="upload" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="mb-5 border border-yellow-500/30 bg-yellow-500/5 rounded-lg p-3 sm:p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" />
              <p className="font-mono text-xs sm:text-sm text-yellow-400/80">
                <span className="text-yellow-400 font-bold">ADDITIVE MODE — </span>
                New CSV data is appended to existing records. Use the Records tab to clear a round.
              </p>
            </div>

            <div className="grid gap-4">
              {ROUNDS.map((round) => {
                const state = uploads[round.key];
                return (
                  <div key={round.key} className="border border-primary/20 rounded-lg p-4 sm:p-6 relative overflow-hidden" style={{ background: "rgba(0,0,0,0.6)" }}>
                    <div className={`absolute top-0 left-0 h-full w-1 ${round.key === "first_round" ? "bg-primary/40" : round.key === "upgrade_round" ? "bg-secondary/40" : "bg-accent/40"}`} />
                    <div className="flex items-center justify-between mb-4 gap-2">
                      <div>
                        <h3 className={`font-mono text-sm font-bold ${round.color} tracking-widest`}>{round.label}</h3>
                        <p className="font-mono text-xs text-muted-foreground">{round.sublabel}</p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <label className="flex-1 cursor-pointer">
                        <div className={`border border-dashed rounded-lg p-4 text-center transition-colors ${state.file ? "border-primary/60 bg-primary/5" : "border-primary/20 hover:border-primary/40"}`}>
                          <FileType className="w-7 h-7 mx-auto mb-2 text-primary/50" />
                          <p className="font-mono text-xs text-foreground">
                            {state.file ? state.file.name : "Tap to select CSV file"}
                          </p>
                          {state.file && <p className="font-mono text-xs text-muted-foreground mt-1">{(state.file.size / 1024).toFixed(1)} KB</p>}
                        </div>
                        <input type="file" accept=".csv" className="sr-only"
                          onChange={(e) => {
                            const f = e.target.files?.[0] ?? null;
                            setUploads((p) => ({ ...p, [round.key]: { ...p[round.key], file: f, result: null } }));
                          }}
                        />
                      </label>
                      <NeonButton
                        onClick={() => handleFileUpload(round.key)}
                        disabled={!state.file || state.isUploading}
                        glowColor="rgba(0,245,255,0.3)"
                        className="sm:self-stretch !py-3 sm:!py-0 sm:!px-6"
                      >
                        {state.isUploading ? (
                          <span className="flex items-center gap-2">
                            <span className="animate-spin w-4 h-4 border-2 border-primary border-t-transparent rounded-full inline-block" />
                            UPLOADING
                          </span>
                        ) : (
                          <span className="flex items-center gap-2"><Upload className="w-4 h-4" /> UPLOAD</span>
                        )}
                      </NeonButton>
                    </div>

                    {state.result && (
                      <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }}
                        className={`mt-3 flex items-start gap-2 font-mono text-xs border rounded px-3 py-2 ${
                          state.result.toLowerCase().includes("error") || state.result.toLowerCase().includes("failed")
                            ? "border-red-500/30 bg-red-500/10 text-red-400"
                            : "border-primary/30 bg-primary/10 text-primary"
                        }`}
                      >
                        {state.result.toLowerCase().includes("error") ? <XCircle className="w-4 h-4 shrink-0 mt-0.5" /> : <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                        <span className="break-words">{state.result}</span>
                      </motion.div>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
