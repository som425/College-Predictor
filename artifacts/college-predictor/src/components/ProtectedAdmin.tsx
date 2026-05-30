import { useLocation } from "wouter";
import { useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import AdminDashboard from "@/pages/AdminDashboard";

export function ProtectedAdmin() {
  const { user, isLoading } = useAuth();
  const [, navigate] = useLocation();

  useEffect(() => {
    if (!isLoading && !user?.isAdmin) {
      navigate("/login");
    }
  }, [user, isLoading, navigate]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="animate-spin w-10 h-10 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4" />
          <p className="font-mono text-sm text-muted-foreground tracking-widest">VERIFYING CREDENTIALS...</p>
        </div>
      </div>
    );
  }

  if (!user?.isAdmin) return null;

  return <AdminDashboard />;
}
