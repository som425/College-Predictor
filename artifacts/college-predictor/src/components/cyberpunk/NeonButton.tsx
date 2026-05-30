import { ReactNode } from "react";
import { motion } from "framer-motion";

interface NeonButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: "primary" | "secondary" | "accent";
  glowColor?: string;
}

export function NeonButton({ children, variant = "primary", glowColor, className = "", ...props }: NeonButtonProps) {
  const getColors = () => {
    switch (variant) {
      case "secondary":
        return "border-secondary text-secondary shadow-[0_0_10px_rgba(0,102,255,0.2)] hover:bg-secondary/10";
      case "accent":
        return "border-accent text-accent shadow-[0_0_10px_rgba(139,0,255,0.2)] hover:bg-accent/10";
      default:
        return "border-primary text-primary shadow-[0_0_10px_rgba(0,245,255,0.2)] hover:bg-primary/10 hover:shadow-[0_0_20px_rgba(0,245,255,0.4)]";
    }
  };

  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={`
        relative overflow-hidden font-display font-bold uppercase tracking-wider
        px-6 py-3 border bg-transparent transition-all duration-300
        ${getColors()}
        ${className}
      `}
      style={glowColor ? { boxShadow: `0 0 10px ${glowColor}` } : undefined}
      {...props}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-current to-transparent opacity-0 hover:opacity-10 hover:animate-glow transition-opacity duration-300 pointer-events-none" />
      {children}
    </motion.button>
  );
}
