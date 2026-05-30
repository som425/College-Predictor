import { GlitchText } from "@/components/cyberpunk/GlitchText";
import { StatCounter } from "@/components/cyberpunk/StatCounter";
import { PredictionForm } from "@/components/PredictionForm";
import { PredictionResults } from "@/components/PredictionResults";
import { useState } from "react";
import { PredictionResult } from "@workspace/api-client-react";

export default function Home() {
  const [results, setResults] = useState<PredictionResult | null>(null);

  return (
    <div className="min-h-screen py-8 sm:py-12 px-4 flex flex-col items-center">
      {/* Hero */}
      <div className="text-center mb-8 sm:mb-12 mt-4 space-y-3">
        <h1 className="font-display font-bold leading-tight">
          <GlitchText
            text="AI COLLEGE"
            className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl text-primary neon-text block"
          />
          <GlitchText
            text="PREDICTOR"
            className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl text-secondary block mt-1"
          />
        </h1>
        <p className="text-muted-foreground font-mono max-w-xl mx-auto text-xs sm:text-sm px-2 leading-relaxed">
          ACCESSING DATABANKS... ANALYZING HISTORICAL ADMISSION VECTORS...
          INPUT YOUR PARAMETERS TO CALCULATE ADMISSION PROBABILITIES.
        </p>
      </div>

      <StatCounter />

      <div className="w-full max-w-3xl">
        <PredictionForm onPredict={setResults} />
      </div>

      {results && <PredictionResults results={results} />}
    </div>
  );
}
