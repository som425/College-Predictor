import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useGetCsvStatus, getGetCsvStatusQueryKey, getGetStatsQueryKey } from "@workspace/api-client-react";
import { GlitchText } from "@/components/cyberpunk/GlitchText";
import { NeonButton } from "@/components/cyberpunk/NeonButton";
import { Upload, FileType, CheckCircle, Database } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Admin() {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const { data: status } = useGetCsvStatus();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("fileName", file.name);

    try {
      const response = await fetch("/api/csv/upload", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Upload failed");
      }

      const result = await response.json();
      
      toast({
        title: "SYSTEM_UPDATE_SUCCESS",
        description: `Successfully loaded ${result.recordCount} records.`,
      });

      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: getGetCsvStatusQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetStatsQueryKey() });
      setFile(null);
    } catch (error) {
      toast({
        title: "SYSTEM_ERROR",
        description: "Failed to upload data core.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <div className="mb-12">
        <h1 className="text-3xl font-display font-bold text-accent mb-2">
          <GlitchText text="ROOT_ACCESS_TERMINAL" />
        </h1>
        <p className="font-mono text-muted-foreground text-sm">
          UPLOAD CORE DATABANKS. CSV FORMAT REQUIRED.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Upload Panel */}
        <div className="border border-primary/30 bg-card/60 backdrop-blur-md rounded-xl p-6 shadow-[0_0_30px_rgba(0,245,255,0.05)]">
          <div className="flex items-center gap-2 border-b border-primary/20 pb-4 mb-6">
            <Upload className="w-5 h-5 text-primary" />
            <h2 className="font-display font-bold text-primary">UPLOAD_DATABANK</h2>
          </div>

          <div className="space-y-6">
            <div className="border-2 border-dashed border-primary/30 rounded-lg p-8 text-center hover:bg-primary/5 transition-colors cursor-pointer relative">
              <input
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <FileType className="w-12 h-12 text-primary/50 mx-auto mb-4" />
              <p className="font-mono text-sm text-foreground mb-2">
                {file ? file.name : "SELECT CSV FILE OR DRAG HERE"}
              </p>
              <p className="font-mono text-xs text-muted-foreground">
                Required columns: instituteName, branch, openingRank, closingRank, eligibleCategory
              </p>
            </div>

            <NeonButton 
              onClick={handleUpload} 
              disabled={!file || isUploading}
              className="w-full flex items-center justify-center gap-2"
            >
              {isUploading ? "UPLOADING..." : "EXECUTE_UPLOAD"}
            </NeonButton>
          </div>
        </div>

        {/* Status Panel */}
        <div className="border border-secondary/30 bg-card/60 backdrop-blur-md rounded-xl p-6 shadow-[0_0_30px_rgba(0,102,255,0.05)]">
          <div className="flex items-center gap-2 border-b border-secondary/20 pb-4 mb-6">
            <Database className="w-5 h-5 text-secondary" />
            <h2 className="font-display font-bold text-secondary">SYSTEM_STATUS</h2>
          </div>

          <div className="space-y-4 font-mono text-sm">
            <div className="flex justify-between items-center p-3 border border-border/50 rounded bg-background/50">
              <span className="text-muted-foreground">STATUS</span>
              {status?.loaded ? (
                <span className="flex items-center gap-2 text-green-500">
                  <CheckCircle className="w-4 h-4" /> ONLINE
                </span>
              ) : (
                <span className="text-red-500">OFFLINE - NO DATA</span>
              )}
            </div>

            <div className="flex justify-between items-center p-3 border border-border/50 rounded bg-background/50">
              <span className="text-muted-foreground">ACTIVE_RECORDS</span>
              <span className="text-foreground font-bold">
                {status?.recordCount?.toLocaleString() || 0}
              </span>
            </div>

            <div className="flex justify-between items-center p-3 border border-border/50 rounded bg-background/50">
              <span className="text-muted-foreground">CURRENT_SOURCE</span>
              <span className="text-foreground truncate max-w-[150px]" title={status?.fileName || "NONE"}>
                {status?.fileName || "NONE"}
              </span>
            </div>
            
            <div className="flex justify-between items-center p-3 border border-border/50 rounded bg-background/50">
              <span className="text-muted-foreground">LAST_UPDATE</span>
              <span className="text-foreground truncate max-w-[150px]">
                {status?.uploadedAt ? new Date(status.uploadedAt).toLocaleString() : "NEVER"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
