import { useState } from "react";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useGetCollegeFilters, usePredict } from "@workspace/api-client-react";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NeonButton } from "@/components/cyberpunk/NeonButton";
import { Terminal, Activity, ChevronRight } from "lucide-react";

type RoundKey = "first_round" | "upgrade_round" | "second_round";

interface RoundOption {
  key: RoundKey;
  label: string;
  sublabel: string;
}

const ROUND_OPTIONS: RoundOption[] = [
  { key: "first_round", label: "FIRST ROUND", sublabel: "Initial cutoffs" },
  { key: "upgrade_round", label: "UPGRADE ROUND", sublabel: "Upgrade cutoffs" },
  { key: "second_round", label: "SECOND ROUND", sublabel: "Final cutoffs" },
];

const predictionSchema = z.object({
  rank: z.coerce.number().min(1, "Rank must be greater than 0"),
  category: z.string().min(1, "Select category"),
  gender: z.string().min(1, "Select gender"),
  round: z.string().min(1, "Select a counselling round"),
  preferredBranch: z.string().optional(),
  instituteType: z.string().optional(),
});

type PredictionFormValues = z.infer<typeof predictionSchema>;

interface PredictionFormProps {
  onPredict: (data: any) => void;
}

export function PredictionForm({ onPredict }: PredictionFormProps) {
  const [selectedRound, setSelectedRound] = useState<RoundKey>("first_round");
  const { data: filters } = useGetCollegeFilters({ round: selectedRound } as any);
  const predictMutation = usePredict();

  const form = useForm<PredictionFormValues>({
    resolver: zodResolver(predictionSchema),
    defaultValues: {
      rank: undefined,
      category: "",
      gender: "",
      round: "first_round",
      preferredBranch: "",
      instituteType: "",
    },
  });

  const onSubmit = (data: PredictionFormValues) => {
    predictMutation.mutate(
      { data: { ...data, rank: Number(data.rank) } },
      {
        onSuccess: (result) => {
          onPredict(result);
        },
      }
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-3xl mx-auto p-6 rounded-xl border border-primary/30 bg-card/60 backdrop-blur-md shadow-[0_0_30px_rgba(0,245,255,0.1)]"
    >
      <div className="flex items-center gap-2 mb-6 border-b border-primary/20 pb-4">
        <Terminal className="w-5 h-5 text-primary" />
        <h2 className="text-xl font-display font-bold text-primary tracking-widest">INPUT_PARAMETERS</h2>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Round Selector — glowing segmented buttons */}
          <FormField
            control={form.control}
            name="round"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="font-mono text-xs text-primary/80">COUNSELLING_ROUND</FormLabel>
                <div className="grid grid-cols-3 gap-2" data-testid="round-selector">
                  {ROUND_OPTIONS.map((opt) => {
                    const isActive = field.value === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        data-testid={`round-btn-${opt.key}`}
                        onClick={() => {
                          field.onChange(opt.key);
                          setSelectedRound(opt.key);
                        }}
                        className={`relative p-3 rounded-lg border font-mono text-xs transition-all duration-200 text-left ${
                          isActive
                            ? "border-primary bg-primary/10 text-primary shadow-[0_0_16px_rgba(0,245,255,0.3)]"
                            : "border-border/50 bg-background/40 text-muted-foreground hover:border-primary/40 hover:text-foreground"
                        }`}
                      >
                        {isActive && (
                          <span className="absolute inset-0 rounded-lg pointer-events-none animate-pulse bg-primary/5" />
                        )}
                        <div className="flex items-center gap-1 mb-1">
                          {isActive && <ChevronRight className="w-3 h-3" />}
                          <span className="font-bold tracking-wider">{opt.label}</span>
                        </div>
                        <span className="text-muted-foreground text-xs">{opt.sublabel}</span>
                      </button>
                    );
                  })}
                </div>
                <FormMessage className="text-xs font-mono text-destructive" />
              </FormItem>
            )}
          />

          {/* Core fields grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* JEE Rank */}
            <FormField
              control={form.control}
              name="rank"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="font-mono text-xs text-primary/80">JEE_MAIN_CRL_RANK</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      placeholder="e.g. 150000"
                      className="font-mono bg-background/50 border-primary/30 focus-visible:ring-primary/50 text-foreground"
                      {...field}
                      value={field.value || ""}
                      data-testid="input-rank"
                    />
                  </FormControl>
                  <FormMessage className="text-xs font-mono text-destructive" />
                </FormItem>
              )}
            />

            {/* Category */}
            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="font-mono text-xs text-primary/80">CATEGORY</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger
                        className="font-mono bg-background/50 border-primary/30 text-foreground"
                        data-testid="select-category"
                      >
                        <SelectValue placeholder="Select Category" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="bg-card border-primary/30">
                      <SelectItem value="UR" className="font-mono">UR — General / Unreserved</SelectItem>
                      <SelectItem value="OBC" className="font-mono">OBC — Other Backward Class</SelectItem>
                      <SelectItem value="EWS" className="font-mono">EWS — Economically Weaker Section</SelectItem>
                      <SelectItem value="SC" className="font-mono">SC — Scheduled Caste</SelectItem>
                      <SelectItem value="ST" className="font-mono">ST — Scheduled Tribe</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage className="text-xs font-mono text-destructive" />
                </FormItem>
              )}
            />

            {/* Gender */}
            <FormField
              control={form.control}
              name="gender"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="font-mono text-xs text-primary/80">GENDER</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger
                        className="font-mono bg-background/50 border-primary/30 text-foreground"
                        data-testid="select-gender"
                      >
                        <SelectValue placeholder="Select Gender" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="bg-card border-primary/30">
                      <SelectItem value="M" className="font-mono">Male</SelectItem>
                      <SelectItem value="F" className="font-mono">Female</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage className="text-xs font-mono text-destructive" />
                </FormItem>
              )}
            />

            {/* Institute Type */}
            <FormField
              control={form.control}
              name="instituteType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="font-mono text-xs text-primary/80">INSTITUTE_TYPE</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="font-mono bg-background/50 border-primary/30 text-foreground">
                        <SelectValue placeholder="Any" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="bg-card border-primary/30">
                      <SelectItem value="all" className="font-mono">Any Type</SelectItem>
                      <SelectItem value="private" className="font-mono">Private</SelectItem>
                      <SelectItem value="GOVT" className="font-mono">Government</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage className="text-xs font-mono text-destructive" />
                </FormItem>
              )}
            />

            {/* Preferred Branch */}
            <FormField
              control={form.control}
              name="preferredBranch"
              render={({ field }) => (
                <FormItem className="md:col-span-2">
                  <FormLabel className="font-mono text-xs text-primary/80">PREFERRED_BRANCH (OPTIONAL)</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="font-mono bg-background/50 border-primary/30 text-foreground">
                        <SelectValue placeholder="Any Branch" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="bg-card border-primary/30 max-h-60">
                      <SelectItem value="all" className="font-mono">Any Branch</SelectItem>
                      {filters?.branches?.map((b) => (
                        <SelectItem key={b} value={b} className="font-mono">
                          {b}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage className="text-xs font-mono text-destructive" />
                </FormItem>
              )}
            />
          </div>

          <div className="flex justify-end pt-4 border-t border-primary/20">
            <NeonButton
              type="submit"
              className="w-full md:w-auto min-w-[200px] flex items-center justify-center gap-2"
              disabled={predictMutation.isPending}
              data-testid="button-submit"
            >
              {predictMutation.isPending ? (
                <>
                  <Activity className="w-5 h-5 animate-pulse" />
                  ANALYZING...
                </>
              ) : (
                <>
                  <Terminal className="w-5 h-5" />
                  INITIALIZE_SCAN
                </>
              )}
            </NeonButton>
          </div>
        </form>
      </Form>
    </motion.div>
  );
}
