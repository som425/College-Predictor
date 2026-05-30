import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import { Terminal, Database, Home as HomeIcon, LogIn, LogOut, Shield } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export function Navbar() {
  const [location] = useLocation();
  const { user, logout } = useAuth();

  const links = [
    { href: "/", label: "SYSTEM.CORE", icon: HomeIcon },
    { href: "/explore", label: "DATABANKS", icon: Database },
  ];

  return (
    <nav className="fixed top-0 w-full border-b border-primary/30 bg-background/80 backdrop-blur-md z-50">
      <div className="absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-primary to-transparent opacity-50" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex-shrink-0 flex items-center">
            <Link href="/" className="flex items-center gap-2 group cursor-pointer">
              <div className="w-8 h-8 rounded border border-primary flex items-center justify-center bg-primary/10 group-hover:bg-primary/20 transition-colors shadow-[0_0_10px_rgba(0,245,255,0.2)]">
                <Terminal className="w-5 h-5 text-primary" />
              </div>
              <span className="font-display font-bold text-xl text-primary neon-text tracking-wider">
                ORACLE_
              </span>
            </Link>
          </div>

          <div className="flex gap-1 items-center">
            {links.map((link) => {
              const isActive = location === link.href;
              return (
                <Link key={link.href} href={link.href}>
                  <div className={`
                    relative px-4 py-2 flex items-center gap-2 text-sm font-mono transition-colors cursor-pointer
                    ${isActive ? "text-primary" : "text-muted-foreground hover:text-primary/80"}
                  `}>
                    {isActive && (
                      <motion.div
                        layoutId="navbar-active"
                        className="absolute inset-0 bg-primary/10 border border-primary/30 rounded"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                      />
                    )}
                    <link.icon className="w-4 h-4" />
                    <span>{link.label}</span>
                  </div>
                </Link>
              );
            })}

            {/* Admin link — only for admins */}
            {user?.isAdmin && (
              <Link href="/admin">
                <div className={`
                  relative px-4 py-2 flex items-center gap-2 text-sm font-mono transition-colors cursor-pointer
                  ${location === "/admin" ? "text-primary" : "text-muted-foreground hover:text-primary/80"}
                `}>
                  {location === "/admin" && (
                    <motion.div
                      layoutId="navbar-active"
                      className="absolute inset-0 bg-primary/10 border border-primary/30 rounded"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    />
                  )}
                  <Shield className="w-4 h-4" />
                  <span>ADMIN</span>
                </div>
              </Link>
            )}

            {/* Auth button */}
            {user ? (
              <button
                onClick={logout}
                className="flex items-center gap-2 px-4 py-2 font-mono text-sm text-red-400/70 hover:text-red-400 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">LOGOUT</span>
              </button>
            ) : (
              <Link href="/login">
                <div className={`
                  relative px-4 py-2 flex items-center gap-2 text-sm font-mono transition-colors cursor-pointer
                  ${location === "/login" ? "text-primary" : "text-muted-foreground hover:text-primary/80"}
                `}>
                  {location === "/login" && (
                    <motion.div
                      layoutId="navbar-active"
                      className="absolute inset-0 bg-primary/10 border border-primary/30 rounded"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                    />
                  )}
                  <LogIn className="w-4 h-4" />
                  <span>LOGIN</span>
                </div>
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
