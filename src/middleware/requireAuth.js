import User from "../models/user.js";

export async function requireAuth(req, res, next) {

    if (!req.session?.userId) {
        return res.status(401).json({
            message: "Please log in.",
        });
    }

    try {
        const user = await User.findById(req.session.userId);

        if (!user) {
            return res.status(401).json({
                message: "Please log in.",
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