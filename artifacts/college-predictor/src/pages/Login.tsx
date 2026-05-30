import { useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { GlitchText } from "@/components/cyberpunk/GlitchText";
import { NeonButton } from "@/components/cyberpunk/NeonButton";
import { Lock, Mail, Eye, EyeOff, AlertCircle, ShieldCheck } from "lucide-react";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const [, navigate] = useLocation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError("Email and password are required");
      return;
    }
    setIsLoading(true);
    setError("");
    const result = await login(email.trim(), password);
    setIsLoading(false);
    if (result.success) {
      navigate("/admin");
    } else {
      setError(result.error ?? "Login failed");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-md"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring" }}
            className="inline-flex items-center justify-center w-20 h-20 rounded-full border-2 border-primary/50 bg-primary/10 mb-4"
            style={{ boxShadow: "0 0 40px rgba(0,245,255,0.3)" }}
          >
            <ShieldCheck className="w-10 h-10 text-primary" />
          </motion.div>
          <GlitchText className="text-3xl font-bold text-primary mb-2" text="AUTH.PORTAL" />
          <p className="text-muted-foreground font-mono text-sm tracking-widest uppercase">
            Secure System Access
          </p>
        </div>

        {/* Card */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="relative border border-primary/20 rounded-lg p-8"
          style={{
            background: "rgba(0,0,0,0.7)",
            boxShadow: "0 0 50px rgba(0,245,255,0.05), inset 0 0 50px rgba(0,0,0,0.5)",
            backdropFilter: "blur(20px)",
          }}
        >
          {/* Corner decorations */}
          <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-primary rounded-tl" />
          <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-primary rounded-tr" />
          <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-primary rounded-bl" />
          <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-primary rounded-br" />

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            <div>
              <label className="block font-mono text-xs text-primary/70 tracking-widest uppercase mb-2">
                IDENTITY_EMAIL
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary/50" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter email address..."
                  className="w-full bg-black/60 border border-primary/30 rounded pl-10 pr-4 py-3 text-foreground font-mono text-sm placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary transition-colors"
                  style={{ boxShadow: "inset 0 0 20px rgba(0,0,0,0.5)" }}
                  autoComplete="email"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block font-mono text-xs text-primary/70 tracking-widest uppercase mb-2">
                ACCESS_KEY
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary/50" />
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter access key..."
                  className="w-full bg-black/60 border border-primary/30 rounded pl-10 pr-12 py-3 text-foreground font-mono text-sm placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary transition-colors"
                  style={{ boxShadow: "inset 0 0 20px rgba(0,0,0,0.5)" }}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-primary/50 hover:text-primary transition-colors"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center gap-2 text-red-400 font-mono text-sm border border-red-400/30 bg-red-400/10 rounded px-3 py-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </motion.div>
            )}

            {/* Submit */}
            <NeonButton
              type="submit"
              disabled={isLoading}
              className="w-full mt-2"
              glowColor="rgba(0,245,255,0.4)"
            >
              {isLoading ? (
                <span className="flex items-center gap-2 justify-center">
                  <span className="animate-spin inline-block w-4 h-4 border-2 border-primary border-t-transparent rounded-full" />
                  AUTHENTICATING...
                </span>
              ) : (
                <span className="flex items-center gap-2 justify-center">
                  <Lock className="w-4 h-4" />
                  INITIATE ACCESS
                </span>
              )}
            </NeonButton>
          </form>

          {/* Admin hint */}
          <div className="mt-6 pt-4 border-t border-primary/10">
            <p className="text-center font-mono text-xs text-muted-foreground">
              Admin credentials grant full dashboard access.
            </p>
            <p className="text-center font-mono text-xs text-muted-foreground mt-1">
              Other users get standard predictor access.
            </p>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
