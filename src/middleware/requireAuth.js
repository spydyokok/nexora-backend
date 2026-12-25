import { findUserById } from "../repositories/user.repository.js";

export async function requireAuth(req, res, next) {

    if (!req.session?.userId) {
        return res.status(401).json({
            message: "Please log in.",
        });
    }

    try {
        const user = await findUserById(req.session.userId);

        if (!user) {
            return res.status(401).json({
                message: "Please log in.",
            });
        }

        if (!user.emailVerified) {
            return res.status(403).json({
                message: "Please verify your email before continuing.",
                code: "EMAIL_NOT_VERIFIED",
            });
        }

        req.user = user;

        // Pass control to the next middleware or route handler.ex (requireAuth,me) it passes to /me.
        next();

    } catch (error) {
        console.error("Authentication failed:", error.name);

        return res.status(500).json({
            message: "Could not verify your session.",
        });
    }
}