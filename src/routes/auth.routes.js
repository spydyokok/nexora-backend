import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { register } from "../controllers/auth/register.controller.js";
import { login } from "../controllers/auth/login.controller.js";
import { me } from "../controllers/auth/me.controller.js";
import { logout } from "../controllers/auth/logout.controller.js";
import { getCsrfToken } from "../controllers/auth/csrf.controller.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { verifyCsrf } from "../middleware/verifyCsrf.js";
import { verifyEmail } from "../controllers/auth/verifyEmail.controller.js";
import { resendEmailOtp } from "../controllers/auth/resendEmailOtp.controller.js";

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

router.post("/register", registerLimiter, verifyCsrf, register);

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message: "Too many login attempts. Try again later.",
    },
});

const verifyEmailLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message: "Too many verification attempts. Try again later.",
    },
});

router.post(
    "/verify-email",
    verifyEmailLimiter,
    verifyCsrf,
    verifyEmail
);

const resendOtpLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 3,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message: "Too many resend requests. Try again later.",
    },
});

router.post(
    "/resend-otp",
    resendOtpLimiter,
    verifyCsrf,
    resendEmailOtp
);

router.post("/login", loginLimiter, verifyCsrf, login);
router.get("/me", requireAuth, me);
router.post("/logout", verifyCsrf, logout);
router.get("/csrf", getCsrfToken);

export default router;