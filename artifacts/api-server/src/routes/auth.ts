import { Router } from "express";
import type { Request } from "express";

const router = Router();

const ADMIN_EMAIL = "somthakur043@gmail.com";

// Extend session type
declare module "express-session" {
  interface SessionData {
    userEmail: string;
    isAdmin: boolean;
  }
}

// POST /api/auth/login
router.post("/auth/login", (req: Request, res) => {
  const { email, password } = req.body as { email?: string; password?: string };

  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required" });
    return;
  }

  const trimmedEmail = email.trim().toLowerCase();
  const isAdmin = trimmedEmail === ADMIN_EMAIL.toLowerCase();

  // Set session
  req.session.userEmail = trimmedEmail;
  req.session.isAdmin = isAdmin;

  res.json({ email: trimmedEmail, isAdmin });
});

// POST /api/auth/logout
router.post("/auth/logout", (req: Request, res) => {
  req.session.destroy((err) => {
    if (err) {
      res.status(500).json({ error: "Failed to logout" });
      return;
    }
    res.clearCookie("connect.sid");
    res.json({ success: true });
  });
});

// GET /api/auth/me
router.get("/auth/me", (req: Request, res) => {
  if (!req.session.userEmail) {
    res.json({ authenticated: false, isAdmin: false });
    return;
  }
  res.json({
    authenticated: true,
    email: req.session.userEmail,
    isAdmin: req.session.isAdmin ?? false,
  });
});

export default router;
