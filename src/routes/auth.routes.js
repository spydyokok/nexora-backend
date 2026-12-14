import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { register, login, me } from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();

const registerLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message: "Too many registration attempts. Try again later.",
    },
});

router.post("/register", registerLimiter, register);

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message: "Too many login attempts. Try again later.",
    },
});

router.post("/login", loginLimiter, login);
router.get("/me", requireAuth, me);

export default router;