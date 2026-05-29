import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useGetCollegeFilters, usePredict } from "@workspace/api-client-react";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NeonButton } from "@/components/cyberpunk/NeonButton";
import { Terminal, Activity } from "lucide-react";

const predictionSchema = z.object({
  rank: z.coerce.number().min(1, "Rank must be greater than 0"),
  category: z.string().min(1, "Select category"),
  gender: z.string().min(1, "Select gender"),
  preferredBranch: z.string().optional(),
  fw: z.string().optional(),
  instituteType: z.string().optional(),
});

type PredictionFormValues = z.infer<typeof predictionSchema>;

interface PredictionFormProps {
  onPredict: (data: any) => void;
}

export function PredictionForm({ onPredict }: PredictionFormProps) {
  const { data: filters } = useGetCollegeFilters();
  const predictMutation = usePredict();

  const form = useForm<PredictionFormValues>({
    resolver: zodResolver(predictionSchema),
    defaultValues: {
      rank: undefined,
      category: "",
      gender: "",
      preferredBranch: "",
      fw: "N",
      instituteType: "",
    },
  });

  const onSubmit = (data: PredictionFormValues) => {
    predictMutation.mutate({ data }, {
      onSuccess: (result) => {
        onPredict(result);
      }
    });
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="rank"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="font-mono text-xs text-primary/80">CRL_RANK</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      placeholder="e.g. 15000" 
                      className="font-mono bg-background/50 border-primary/30 focus-visible:ring-primary/50 text-foreground"
                      {...field} 
                      value={field.value || ''}
                    />
                  </FormControl>
                  <FormMessage className="text-xs font-mono text-destructive" />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="font-mono text-xs text-primary/80">CATEGORY</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="font-mono bg-background/50 border-primary/30 text-foreground">
                        <SelectValue placeholder="Select Category" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="bg-card border-primary/30">
                      {filters?.categories?.map(c => (
                        <SelectItem key={c} value={c} className="font-mono">{c}</SelectItem>
                      )) || (
                        <>
                          <SelectItem value="UR" className="font-mono">UR</SelectItem>
                          <SelectItem value="OBC" className="font-mono">OBC</SelectItem>
                          <SelectItem value="SC" className="font-mono">SC</SelectItem>
                          <SelectItem value="ST" className="font-mono">ST</SelectItem>
                          <SelectItem value="EWS" className="font-mono">EWS</SelectItem>
                        </>
                      )}
                    </SelectContent>
                  </Select>
                  <FormMessage className="text-xs font-mono text-destructive" />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="gender"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="font-mono text-xs text-primary/80">GENDER</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="font-mono bg-background/50 border-primary/30 text-foreground">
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
                      <SelectItem value="all" className="font-mono">Any</SelectItem>
                      {filters?.instituteTypes?.map(t => (
                        <SelectItem key={t} value={t} className="font-mono">{t}</SelectItem>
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
            >
              {predictMutation.isPending ? (
                <>
                  <Activity className="w-5 h-5 animate-pulse" />
                  PROCESSING...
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
