import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { GlitchText } from "@/components/cyberpunk/GlitchText";
import { NeonButton } from "@/components/cyberpunk/NeonButton";
import {
  Database, Upload, Search, Trash2, RefreshCw, BarChart3,
  FileType, CheckCircle, XCircle, AlertCircle, Filter,
  TrendingUp, Building2, GitBranch, LogOut, Shield,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

const API_BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";

type RoundKey = "first_round" | "upgrade_round" | "second_round";
const ROUNDS: { key: RoundKey; label: string; sublabel: string; color: string }[] = [
  { key: "first_round", label: "FIRST ROUND", sublabel: "Initial cutoffs", color: "text-primary" },
  { key: "upgrade_round", label: "UPGRADE ROUND", sublabel: "Upgrade cutoffs", color: "text-secondary" },
  { key: "second_round", label: "SECOND ROUND", sublabel: "Final cutoffs", color: "text-accent" },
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

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<Tab>("overview");

  // Analytics
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  // Records
  const [records, setRecords] = useState<CollegeRecord[]>([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [search, setSearch] = useState("");
  const [filterRound, setFilterRound] = useState<string>("all");
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 50;

  // CSV Upload state per round
  const [uploads, setUploads] = useState<Record<RoundKey, { file: File | null; isUploading: boolean; result: string | null }>>({
    first_round: { file: null, isUploading: false, result: null },
    upgrade_round: { file: null, isUploading: false, result: null },
    second_round: { file: null, isUploading: false, result: null },
  });

  const fetchAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/analytics`, { credentials: "include" });
      const data = await res.json();
      setAnalytics(data);
    } catch {
      toast({ title: "Error", description: "Failed to load analytics", variant: "destructive" });
    } finally {
      setAnalyticsLoading(false);
    }
  }, [toast]);

  const fetchRecords = useCallback(async () => {
    setRecordsLoading(true);
    try {
      const params = new URLSearchParams({
        limit: String(PAGE_SIZE),
        offset: String(page * PAGE_SIZE),
        ...(search ? { search } : {}),
        ...(filterRound !== "all" ? { round: filterRound } : {}),
      });
      const res = await fetch(`${API_BASE}/api/admin/records?${params}`, { credentials: "include" });
      const data = await res.json();
      setRecords(data.records ?? []);
      setTotalRecords(data.total ?? 0);
    } catch {
      toast({ title: "Error", description: "Failed to load records", variant: "destructive" });
    } finally {
      setRecordsLoading(false);
    }
  }, [page, search, filterRound, toast]);

  useEffect(() => { fetchAnalytics(); }, [fetchAnalytics]);
  useEffect(() => {
    if (activeTab === "records") fetchRecords();
  }, [activeTab, fetchRecords]);

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this record permanently?")) return;
    try {
      await fetch(`${API_BASE}/api/admin/records/${id}`, { method: "DELETE", credentials: "include" });
      toast({ title: "Deleted", description: `Record #${id} removed` });
      fetchRecords();
      fetchAnalytics();
      queryClient.invalidateQueries();
    } catch {
      toast({ title: "Error", description: "Delete failed", variant: "destructive" });
    }
  };

  const handleDeleteRound = async (round: string) => {
    if (!confirm(`Delete ALL records for ${round.replace(/_/g, " ")}? This cannot be undone.`)) return;
    try {
      const res = await fetch(`${API_BASE}/api/admin/records/round/${round}`, { method: "DELETE", credentials: "include" });
      const data = await res.json();
      toast({ title: "Round cleared", description: `Deleted ${data.deleted} records` });
      fetchAnalytics();
      fetchRecords();
      queryClient.invalidateQueries();
    } catch {
      toast({ title: "Error", description: "Delete failed", variant: "destructive" });
    }
  };

  const handleFileUpload = async (round: RoundKey) => {
    const file = uploads[round].file;
    if (!file) return;

    setUploads((prev) => ({ ...prev, [round]: { ...prev[round], isUploading: true, result: null } }));

    const form = new FormData();
    form.append("file", file);

    try {
      const res = await fetch(`${API_BASE}/api/csv/upload?round=${round}`, {
        method: "POST",
        credentials: "include",
        body: form,
      });
      const data = await res.json();
      setUploads((prev) => ({ ...prev, [round]: { ...prev[round], isUploading: false, result: data.message } }));
      if (data.success) {
        toast({ title: "Upload successful", description: data.message });
        fetchAnalytics();
        queryClient.invalidateQueries();
      } else {
        toast({ title: "Upload failed", description: data.message, variant: "destructive" });
      }
    } catch {
      setUploads((prev) => ({ ...prev, [round]: { ...prev[round], isUploading: false, result: "Network error" } }));
    }
  };

  const totalPages = Math.ceil(totalRecords / PAGE_SIZE);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <GlitchText className="text-3xl font-bold text-primary mb-1" text="ADMIN.CORE" />
          <p className="font-mono text-xs text-muted-foreground tracking-widest">
            OPERATOR: {user?.email} — CLEARANCE: ALPHA
          </p>
        </div>
        <NeonButton onClick={logout} glowColor="rgba(255,50,50,0.3)" className="border-red-500/40 text-red-400 hover:text-red-300">
          <LogOut className="w-4 h-4 mr-2" />
          LOGOUT
        </NeonButton>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-8 border-b border-primary/20 pb-0">
        {(["overview", "records", "upload"] as Tab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-6 py-3 font-mono text-sm tracking-widest uppercase transition-all border-b-2 ${
              activeTab === tab
                ? "text-primary border-primary"
                : "text-muted-foreground border-transparent hover:text-primary/70"
            }`}
          >
            {tab === "overview" && <BarChart3 className="w-4 h-4 inline mr-2" />}
            {tab === "records" && <Database className="w-4 h-4 inline mr-2" />}
            {tab === "upload" && <Upload className="w-4 h-4 inline mr-2" />}
            {tab}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* ── OVERVIEW TAB ── */}
        {activeTab === "overview" && (
          <motion.div key="overview" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {/* Analytics Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              {[
                { label: "TOTAL RECORDS", value: analytics?.totalRecords ?? 0, icon: Database, color: "text-primary" },
                { label: "FIRST ROUND", value: analytics?.firstRoundCount ?? 0, icon: TrendingUp, color: "text-cyan-400" },
                { label: "UPGRADE ROUND", value: analytics?.upgradeRoundCount ?? 0, icon: TrendingUp, color: "text-blue-400" },
                { label: "SECOND ROUND", value: analytics?.secondRoundCount ?? 0, icon: TrendingUp, color: "text-purple-400" },
              ].map((card, i) => (
                <motion.div
                  key={card.label}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.1 }}
                  className="border border-primary/20 rounded-lg p-5 relative overflow-hidden"
                  style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(10px)" }}
                >
                  <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
                  <card.icon className={`w-6 h-6 ${card.color} mb-3`} />
                  {analyticsLoading ? (
                    <div className="h-8 w-24 bg-primary/10 animate-pulse rounded" />
                  ) : (
                    <div className={`text-3xl font-bold font-mono ${card.color}`}>{card.value.toLocaleString()}</div>
                  )}
                  <div className="font-mono text-xs text-muted-foreground mt-1 tracking-wider">{card.label}</div>
                </motion.div>
              ))}
            </div>

            {/* Top Branches + Institutes */}
            <div className="grid md:grid-cols-2 gap-6">
              <div className="border border-primary/20 rounded-lg p-6" style={{ background: "rgba(0,0,0,0.6)" }}>
                <div className="flex items-center gap-2 mb-4">
                  <GitBranch className="w-5 h-5 text-primary" />
                  <h3 className="font-mono text-sm text-primary tracking-widest">TOP BRANCHES</h3>
                </div>
                <div className="space-y-2">
                  {analytics?.topBranches?.slice(0, 8).map((b, i) => (
                    <div key={b.branch} className="flex items-center gap-3">
                      <span className="font-mono text-xs text-muted-foreground w-4">{i + 1}</span>
                      <div className="flex-1">
                        <div className="flex justify-between items-center">
                          <span className="font-mono text-xs text-foreground truncate max-w-[200px]">{b.branch}</span>
                          <span className="font-mono text-xs text-primary">{b.count}</span>
                        </div>
                        <div className="h-1 bg-primary/10 rounded mt-1">
                          <div
                            className="h-1 bg-primary/60 rounded"
                            style={{ width: `${Math.min(100, (b.count / (analytics.topBranches[0]?.count || 1)) * 100)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border border-primary/20 rounded-lg p-6" style={{ background: "rgba(0,0,0,0.6)" }}>
                <div className="flex items-center gap-2 mb-4">
                  <Building2 className="w-5 h-5 text-secondary" />
                  <h3 className="font-mono text-sm text-secondary tracking-widest">TOP INSTITUTES</h3>
                </div>
                <div className="space-y-2">
                  {analytics?.topInstitutes?.slice(0, 8).map((inst, i) => (
                    <div key={inst.name} className="flex items-center gap-3">
                      <span className="font-mono text-xs text-muted-foreground w-4">{i + 1}</span>
                      <div className="flex-1">
                        <div className="flex justify-between items-center">
                          <span className="font-mono text-xs text-foreground truncate max-w-[200px]">{inst.name}</span>
                          <span className="font-mono text-xs text-secondary">{inst.count}</span>
                        </div>
                        <div className="h-1 bg-secondary/10 rounded mt-1">
                          <div
                            className="h-1 bg-secondary/60 rounded"
                            style={{ width: `${Math.min(100, (inst.count / (analytics.topInstitutes[0]?.count || 1)) * 100)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <NeonButton onClick={fetchAnalytics} glowColor="rgba(0,245,255,0.2)">
                <RefreshCw className="w-4 h-4 mr-2" />
                REFRESH DATA
              </NeonButton>
            </div>
          </motion.div>
        )}

        {/* ── RECORDS TAB ── */}
        {activeTab === "records" && (
          <motion.div key="records" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {/* Filters */}
            <div className="flex flex-wrap gap-3 mb-5">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary/50" />
                <input
                  type="text"
                  placeholder="Search colleges, branches..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(0); }}
                  className="w-full bg-black/60 border border-primary/30 rounded pl-10 pr-4 py-2 font-mono text-sm focus:outline-none focus:border-primary transition-colors"
                />
              </div>
              <select
                value={filterRound}
                onChange={(e) => { setFilterRound(e.target.value); setPage(0); }}
                className="bg-black/60 border border-primary/30 rounded px-3 py-2 font-mono text-sm focus:outline-none focus:border-primary transition-colors"
              >
                <option value="all">All Rounds</option>
                <option value="first_round">First Round</option>
                <option value="upgrade_round">Upgrade Round</option>
                <option value="second_round">Second Round</option>
              </select>
              <NeonButton onClick={fetchRecords} glowColor="rgba(0,245,255,0.2)">
                <RefreshCw className="w-4 h-4" />
              </NeonButton>
              <NeonButton
                onClick={() => filterRound !== "all" && handleDeleteRound(filterRound)}
                disabled={filterRound === "all"}
                glowColor="rgba(255,50,50,0.2)"
                className="border-red-500/40 text-red-400 hover:text-red-300 disabled:opacity-30"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                CLEAR ROUND
              </NeonButton>
            </div>

            {/* Results count */}
            <div className="font-mono text-xs text-muted-foreground mb-3">
              SHOWING {records.length} OF {totalRecords.toLocaleString()} RECORDS
            </div>

            {/* Table */}
            <div className="border border-primary/20 rounded-lg overflow-hidden" style={{ background: "rgba(0,0,0,0.6)" }}>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-primary/20">
                      {["ID", "INSTITUTE", "BRANCH", "CATEGORY", "CLOSING RANK", "ROUND", ""].map((h) => (
                        <th key={h} className="px-4 py-3 text-left font-mono text-xs text-primary/70 tracking-wider">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {recordsLoading ? (
                      Array.from({ length: 5 }).map((_, i) => (
                        <tr key={i} className="border-b border-primary/10">
                          {Array.from({ length: 7 }).map((_, j) => (
                            <td key={j} className="px-4 py-3">
                              <div className="h-4 bg-primary/10 rounded animate-pulse" />
                            </td>
                          ))}
                        </tr>
                      ))
                    ) : records.length === 0 ? (
                      <tr><td colSpan={7} className="px-4 py-12 text-center font-mono text-muted-foreground">NO RECORDS FOUND</td></tr>
                    ) : (
                      records.map((r) => (
                        <motion.tr
                          key={r.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="border-b border-primary/10 hover:bg-primary/5 transition-colors"
                        >
                          <td className="px-4 py-3 font-mono text-xs text-muted-foreground">#{r.id}</td>
                          <td className="px-4 py-3 font-mono text-xs text-foreground max-w-[200px] truncate">{r.instituteName}</td>
                          <td className="px-4 py-3 font-mono text-xs text-foreground max-w-[150px] truncate">{r.branch}</td>
                          <td className="px-4 py-3 font-mono text-xs text-secondary">{r.allottedCategory}</td>
                          <td className="px-4 py-3 font-mono text-xs text-primary">{r.closingRank.toLocaleString()}</td>
                          <td className="px-4 py-3">
                            <span className={`font-mono text-xs px-2 py-1 rounded border ${
                              r.roundType === "first_round" ? "border-cyan-500/30 text-cyan-400 bg-cyan-400/10" :
                              r.roundType === "upgrade_round" ? "border-blue-500/30 text-blue-400 bg-blue-400/10" :
                              "border-purple-500/30 text-purple-400 bg-purple-400/10"
                            }`}>
                              {r.roundType.replace(/_/g, " ").toUpperCase()}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <button onClick={() => handleDelete(r.id)} className="text-red-400/60 hover:text-red-400 transition-colors">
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

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-4">
                <NeonButton onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0} glowColor="rgba(0,245,255,0.2)">
                  ← PREV
                </NeonButton>
                <span className="font-mono text-sm text-muted-foreground px-4 py-2">
                  {page + 1} / {totalPages}
                </span>
                <NeonButton onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1} glowColor="rgba(0,245,255,0.2)">
                  NEXT →
                </NeonButton>
              </div>
            )}
          </motion.div>
        )}

        {/* ── UPLOAD TAB ── */}
        {activeTab === "upload" && (
          <motion.div key="upload" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="mb-6 border border-yellow-500/30 bg-yellow-500/5 rounded-lg p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" />
              <div className="font-mono text-sm text-yellow-400/80">
                <span className="text-yellow-400 font-bold">ADDITIVE MODE:</span>{" "}
                New CSV data is APPENDED to existing records. Existing data is never deleted on upload.
                Use the Records tab to delete individual rounds.
              </div>
            </div>

            <div className="grid gap-6">
              {ROUNDS.map((round) => {
                const state = uploads[round.key];
                return (
                  <div
                    key={round.key}
                    className="border border-primary/20 rounded-lg p-6 relative overflow-hidden"
                    style={{ background: "rgba(0,0,0,0.6)" }}
                  >
                    <div className={`absolute top-0 left-0 h-full w-1 ${
                      round.key === "first_round" ? "bg-primary/40" :
                      round.key === "upgrade_round" ? "bg-secondary/40" :
                      "bg-accent/40"
                    }`} />

                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className={`font-mono text-sm font-bold ${round.color} tracking-widest`}>{round.label}</h3>
                        <p className="font-mono text-xs text-muted-foreground">{round.sublabel}</p>
                      </div>
                      <span className={`font-mono text-xs px-3 py-1 rounded border ${
                        round.key === "first_round" ? "border-cyan-500/30 text-cyan-400" :
                        round.key === "upgrade_round" ? "border-blue-500/30 text-blue-400" :
                        "border-purple-500/30 text-purple-400"
                      }`}>
                        {round.key.replace(/_/g, "_").toUpperCase()}
                      </span>
                    </div>

                    <div className="flex gap-3 items-center">
                      <label className="flex-1 cursor-pointer">
                        <div className={`border border-dashed rounded-lg p-4 text-center transition-colors ${
                          state.file ? "border-primary/60 bg-primary/5" : "border-primary/20 hover:border-primary/40"
                        }`}>
                          <FileType className="w-8 h-8 mx-auto mb-2 text-primary/50" />
                          <p className="font-mono text-xs text-foreground">
                            {state.file ? state.file.name : "Click to select CSV file"}
                          </p>
                          {state.file && (
                            <p className="font-mono text-xs text-muted-foreground mt-1">
                              {(state.file.size / 1024).toFixed(1)} KB
                            </p>
                          )}
                        </div>
                        <input
                          type="file"
                          accept=".csv"
                          className="sr-only"
                          onChange={(e) => {
                            const f = e.target.files?.[0] ?? null;
                            setUploads((prev) => ({ ...prev, [round.key]: { ...prev[round.key], file: f, result: null } }));
                          }}
                        />
                      </label>
                      <NeonButton
                        onClick={() => handleFileUpload(round.key)}
                        disabled={!state.file || state.isUploading}
                        glowColor="rgba(0,245,255,0.3)"
                      >
                        {state.isUploading ? (
                          <span className="flex items-center gap-2">
                            <span className="animate-spin w-4 h-4 border-2 border-primary border-t-transparent rounded-full inline-block" />
                            UPLOADING
                          </span>
                        ) : (
                          <span className="flex items-center gap-2">
                            <Upload className="w-4 h-4" />
                            UPLOAD
                          </span>
                        )}
                      </NeonButton>
                    </div>

                    {state.result && (
                      <motion.div
                        initial={{ opacity: 0, y: -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`mt-3 flex items-center gap-2 font-mono text-xs border rounded px-3 py-2 ${
                          state.result.toLowerCase().includes("error") || state.result.toLowerCase().includes("failed")
                            ? "border-red-500/30 bg-red-500/10 text-red-400"
                            : "border-primary/30 bg-primary/10 text-primary"
                        }`}
                      >
                        {state.result.toLowerCase().includes("error") ? (
                          <XCircle className="w-4 h-4 shrink-0" />
                        ) : (
                          <CheckCircle className="w-4 h-4 shrink-0" />
                        )}
                        {state.result}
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
