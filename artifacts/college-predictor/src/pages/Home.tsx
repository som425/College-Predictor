import { GlitchText } from "@/components/cyberpunk/GlitchText";
import { StatCounter } from "@/components/cyberpunk/StatCounter";
import { PredictionForm } from "@/components/PredictionForm";
import { PredictionResults } from "@/components/PredictionResults";
import { useState } from "react";
import { PredictionResult } from "@workspace/api-client-react";

export default function Home() {
  const [results, setResults] = useState<PredictionResult | null>(null);

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 flex flex-col items-center">
      {/* Hero Section */}
      <div className="text-center mb-16 mt-8 space-y-4">
        <h1 className="text-4xl md:text-6xl lg:text-7xl font-display font-bold mb-4">
          <GlitchText text="AI COLLEGE" className="text-primary neon-text block" />
          <GlitchText text="PREDICTOR" className="text-secondary block mt-2" />
        </h1>
        <p className="text-muted-foreground font-mono max-w-2xl mx-auto text-sm md:text-base">
          ACCESSING DATABANKS... ANALYZING HISTORICAL ADMISSION VECTORS...
          INPUT YOUR PARAMETERS TO CALCULATE ADMISSION PROBABILITIES.
        </p>
      </div>

      <StatCounter />

      <PredictionForm onPredict={setResults} />

      {results && <PredictionResults results={results} />}
    </div>
  );
}
