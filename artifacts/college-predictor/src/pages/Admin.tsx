import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getGetCsvStatusQueryKey, getGetStatsQueryKey } from "@workspace/api-client-react";
import { GlitchText } from "@/components/cyberpunk/GlitchText";
import { NeonButton } from "@/components/cyberpunk/NeonButton";
import { Upload, FileType, CheckCircle, XCircle, Database, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";

type RoundKey = "first_round" | "upgrade_round" | "second_round";

interface RoundConfig {
  key: RoundKey;
  label: string;
  sublabel: string;
  color: string;
  glowColor: string;
  borderColor: string;
}

const ROUNDS: RoundConfig[] = [
  {
    key: "first_round",
    label: "FIRST ROUND",
    sublabel: "Initial counselling cutoffs",
    color: "text-primary",
    glowColor: "rgba(0,245,255,0.1)",
    borderColor: "border-primary/30",
  },
  {
    key: "upgrade_round",
    label: "UPGRADE ROUND",
    sublabel: "First round upgrade cutoffs",
    color: "text-secondary",
    glowColor: "rgba(0,102,255,0.1)",
    borderColor: "border-secondary/30",
  },
  {
    key: "second_round",
    label: "SECOND ROUND",
    sublabel: "Second round final cutoffs",
    color: "text-accent",
    glowColor: "rgba(139,0,255,0.1)",
    borderColor: "border-accent/30",
  },
];

interface RoundState {
  file: File | null;
  isUploading: boolean;
  result: { recordCount: number; fileName: string; uploadedAt: string } | null;
}

export default function Admin() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [roundStates, setRoundStates] = useState<Record<RoundKey, RoundState>>({
    first_round: { file: null, isUploading: false, result: null },
    upgrade_round: { file: null, isUploading: false, result: null },
    second_round: { file: null, isUploading: false, result: null },
  });

  const updateRound = (key: RoundKey, patch: Partial<RoundState>) => {
    setRoundStates((prev) => ({ ...prev, [key]: { ...prev[key], ...patch } }));
  };

  const handleFileChange = (key: RoundKey) => (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      updateRound(key, { file: e.target.files[0], result: null });
    }
  };

  const handleUpload = (key: RoundKey) => async () => {
    const state = roundStates[key];
    if (!state.file) return;

    updateRound(key, { isUploading: true });
    const formData = new FormData();
    formData.append("file", state.file);

    try {
      const response = await fetch(`/api/csv/upload?round=${key}`, {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message ?? "Upload failed");
      }

      updateRound(key, {
        isUploading: false,
        file: null,
        result: {
          recordCount: result.recordCount,
          fileName: state.file.name,
          uploadedAt: new Date().toISOString(),
        },
      });

      toast({
        title: "DATABANK_UPDATED",
        description: `${result.recordCount} records loaded into ${key.replace("_", " ").toUpperCase()}.`,
      });

      // Invalidate all relevant queries
      queryClient.invalidateQueries({ queryKey: getGetCsvStatusQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetStatsQueryKey() });
    } catch (err) {
      updateRound(key, { isUploading: false });
      const msg = err instanceof Error ? err.message : "Unknown error";
      toast({
        title: "UPLOAD_FAILED",
        description: msg,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-12"
      >
        <h1 className="text-3xl font-display font-bold text-accent mb-2">
          <GlitchText text="ROOT_ACCESS_TERMINAL" />
        </h1>
        <p className="font-mono text-muted-foreground text-sm">
          UPLOAD COUNSELLING DATA FOR EACH ROUND. SYSTEM SUPPORTS SIMULTANEOUS MULTI-ROUND DATASETS.
        </p>
      </motion.div>

      {/* 3 Round Upload Cards */}
      <div className="grid md:grid-cols-3 gap-6 mb-10">
        {ROUNDS.map((round, i) => {
          const state = roundStates[round.key];
          return (
            <motion.div
              key={round.key}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className={`border ${round.borderColor} bg-card/60 backdrop-blur-md rounded-xl p-5 shadow-[0_0_30px_${round.glowColor}]`}
              data-testid={`upload-panel-${round.key}`}
            >
              {/* Round header */}
              <div className={`flex items-center gap-2 border-b ${round.borderColor} pb-3 mb-4`}>
                <Database className={`w-4 h-4 ${round.color}`} />
                <div>
                  <h2 className={`font-display font-bold text-sm ${round.color} tracking-wider`}>
                    {round.label}
                  </h2>
                  <p className="font-mono text-xs text-muted-foreground">{round.sublabel}</p>
                </div>
              </div>

              {/* Upload status badge */}
              {state.result ? (
                <div className="flex items-center gap-2 mb-4 p-2 rounded bg-green-500/10 border border-green-500/20">
                  <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-green-400 font-bold">
                      {state.result.recordCount.toLocaleString()} RECORDS LOADED
                    </p>
                    <p className="font-mono text-xs text-muted-foreground truncate">
                      {state.result.fileName}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 mb-4 p-2 rounded bg-red-500/10 border border-red-500/20">
                  <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                  <p className="font-mono text-xs text-red-400">NO DATA LOADED</p>
                </div>
              )}

              {/* File drop zone */}
              <div
                className={`border-2 border-dashed ${round.borderColor} rounded-lg p-5 text-center hover:bg-primary/5 transition-colors cursor-pointer relative mb-4`}
              >
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange(round.key)}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  data-testid={`file-input-${round.key}`}
                />
                <FileType className={`w-8 h-8 ${round.color} opacity-50 mx-auto mb-2`} />
                <p className="font-mono text-xs text-foreground">
                  {state.file ? state.file.name : "SELECT CSV FILE"}
                </p>
                {state.file && (
                  <p className="font-mono text-xs text-muted-foreground mt-1">
                    {(state.file.size / 1024).toFixed(1)} KB
                  </p>
                )}
              </div>

              <NeonButton
                onClick={handleUpload(round.key)}
                disabled={!state.file || state.isUploading}
                className="w-full text-xs py-2"
                data-testid={`upload-btn-${round.key}`}
              >
                {state.isUploading ? "UPLOADING..." : "EXECUTE_UPLOAD"}
              </NeonButton>
            </motion.div>
          );
        })}
      </div>

      {/* CSV Format Guide */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="border border-border/40 bg-card/30 rounded-xl p-6"
      >
        <div className="flex items-center gap-2 mb-4">
          <AlertCircle className="w-4 h-4 text-yellow-500" />
          <h3 className="font-display font-bold text-yellow-500 text-sm tracking-wider">CSV_FORMAT_GUIDE</h3>
        </div>
        <div className="grid md:grid-cols-2 gap-6 font-mono text-xs text-muted-foreground">
          <div>
            <p className="text-foreground mb-2 font-bold">DTE MP Format (Supported)</p>
            <p>S. No., INSTITUTE NAME, INSTITUTE TYPE</p>
            <p>FW, BRANCH, NATIONALPLAYER</p>
            <p>OPENING RANK, <span className="text-primary">CLOSING RANK</span></p>
            <p><span className="text-primary">ALLOTTED CATEGORY</span>, DOMICILE, TOTAL ALLOTTED</p>
            <p className="mt-2 text-yellow-500/70">Metadata header rows are auto-detected and skipped.</p>
          </div>
          <div>
            <p className="text-foreground mb-2 font-bold">Category Values in CSV</p>
            <div className="space-y-1">
              <p><span className="text-cyan-400">UR/X/OP</span> — General / Unreserved</p>
              <p><span className="text-blue-400">OBC/X/OP</span> — Other Backward Class</p>
              <p><span className="text-green-400">EWS</span> — Economically Weaker Section</p>
              <p><span className="text-purple-400">SC/X/OP</span> — Scheduled Caste</p>
              <p><span className="text-pink-400">ST/X/OP</span> — Scheduled Tribe</p>
              <p><span className="text-yellow-400">FW/OP</span> — Freedom Fighter (auto-skipped)</p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
