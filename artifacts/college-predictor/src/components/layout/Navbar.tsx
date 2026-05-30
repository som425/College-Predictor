import { useState } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Terminal, Database, Home as HomeIcon, LogIn, LogOut, Shield, Menu, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export function Navbar() {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const links = [
    { href: "/", label: "SYSTEM.CORE", icon: HomeIcon },
    { href: "/explore", label: "DATABANKS", icon: Database },
  ];

  const allLinks = [
    ...links,
    ...(user?.isAdmin ? [{ href: "/admin", label: "ADMIN", icon: Shield }] : []),
  ];

  const NavLink = ({ href, label, icon: Icon }: { href: string; label: string; icon: React.ComponentType<{ className?: string }> }) => {
    const isActive = location === href;
    return (
      <Link href={href} onClick={() => setMenuOpen(false)}>
        <div className={`relative px-4 py-2 flex items-center gap-2 text-sm font-mono transition-colors cursor-pointer ${
          isActive ? "text-primary" : "text-muted-foreground hover:text-primary/80"
        }`}>
          {isActive && (
            <motion.div
              layoutId="navbar-active"
              className="absolute inset-0 bg-primary/10 border border-primary/30 rounded"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
          )}
          <Icon className="w-4 h-4 shrink-0" />
          <span>{label}</span>
        </div>
      </Link>
    );
  };

  return (
    <>
      <nav className="fixed top-0 w-full border-b border-primary/30 bg-background/90 backdrop-blur-md z-50">
        <div className="absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-primary to-transparent opacity-50" />
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between h-14">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2 group cursor-pointer shrink-0">
              <div className="w-8 h-8 rounded border border-primary flex items-center justify-center bg-primary/10 group-hover:bg-primary/20 transition-colors shadow-[0_0_10px_rgba(0,245,255,0.2)]">
                <Terminal className="w-4 h-4 text-primary" />
              </div>
              <span className="font-display font-bold text-lg text-primary neon-text tracking-wider">ORACLE_</span>
            </Link>

            {/* Desktop nav */}
            <div className="hidden md:flex gap-1 items-center">
              {allLinks.map((l) => <NavLink key={l.href} {...l} />)}
              {user ? (
                <button
                  onClick={logout}
                  className="flex items-center gap-2 px-4 py-2 font-mono text-sm text-red-400/70 hover:text-red-400 transition-colors"
                >
                  <LogOut className="w-4 h-4" /> LOGOUT
                </button>
              ) : (
                <NavLink href="/login" label="LOGIN" icon={LogIn} />
              )}
            </div>

            {/* Mobile: right side */}
            <div className="flex md:hidden items-center gap-2">
              {user && (
                <button
                  onClick={logout}
                  className="flex items-center gap-1 px-2 py-1.5 font-mono text-xs text-red-400/70 hover:text-red-400 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="flex items-center justify-center w-9 h-9 rounded border border-primary/30 bg-primary/10 text-primary transition-colors hover:bg-primary/20"
                aria-label="Toggle menu"
              >
                {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile drawer */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 z-40 md:hidden"
              onClick={() => setMenuOpen(false)}
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.25 }}
              className="fixed top-0 right-0 h-full w-64 bg-background/95 border-l border-primary/30 z-50 md:hidden backdrop-blur-xl"
            >
              <div className="flex items-center justify-between p-4 border-b border-primary/20">
                <span className="font-display font-bold text-primary tracking-wider">NAVIGATION</span>
                <button onClick={() => setMenuOpen(false)} className="text-muted-foreground hover:text-primary">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex flex-col p-4 gap-1">
                {allLinks.map((l) => (
                  <Link key={l.href} href={l.href} onClick={() => setMenuOpen(false)}>
                    <div className={`flex items-center gap-3 px-4 py-3 rounded-lg font-mono text-sm transition-colors ${
                      location === l.href
                        ? "bg-primary/10 text-primary border border-primary/30"
                        : "text-muted-foreground hover:bg-primary/5 hover:text-foreground"
                    }`}>
                      <l.icon className="w-4 h-4 shrink-0" />
                      {l.label}
                    </div>
                  </Link>
                ))}
                {!user && (
                  <Link href="/login" onClick={() => setMenuOpen(false)}>
                    <div className={`flex items-center gap-3 px-4 py-3 rounded-lg font-mono text-sm transition-colors ${
                      location === "/login"
                        ? "bg-primary/10 text-primary border border-primary/30"
                        : "text-muted-foreground hover:bg-primary/5 hover:text-foreground"
                    }`}>
                      <LogIn className="w-4 h-4 shrink-0" />
                      LOGIN
                    </div>
                  </Link>
                )}
                {user && (
                  <button
                    onClick={() => { logout(); setMenuOpen(false); }}
                    className="flex items-center gap-3 px-4 py-3 rounded-lg font-mono text-sm text-red-400 hover:bg-red-400/10 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    LOGOUT
                  </button>
                )}
              </div>
              {user && (
                <div className="absolute bottom-6 left-4 right-4">
                  <div className="border border-primary/20 rounded-lg px-3 py-2 bg-primary/5">
                    <p className="font-mono text-xs text-muted-foreground">LOGGED IN AS</p>
                    <p className="font-mono text-xs text-primary truncate">{user.email}</p>
                  </div>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
