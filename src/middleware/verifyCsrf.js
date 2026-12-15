import { timingSafeEqual } from "node:crypto";

export function verifyCsrf(req, res, next) {
    const receivedToken = req.get("X-CSRF-Token");
    const savedToken = req.session?.csrfToken;

    const validFormat = /^[a-f0-9]{64}$/;

    if (
        typeof receivedToken !== "string" ||
        typeof savedToken !== "string" ||
        !validFormat.test(receivedToken) ||
        !validFormat.test(savedToken)
    ) {
        return res.status(403).json({
            message: "Invalid security token. Fetch a new token and try again.",
            code: "CSRF_INVALID",
        });
    }

    const matches = timingSafeEqual(
        Buffer.from(receivedToken, "hex"),
        Buffer.from(savedToken, "hex")
    );

    if (!matches) {
        return res.status(403).json({
            message: "Invalid security token. Fetch a new token and try again.",
            code: "CSRF_INVALID",
        });
    }

    next();
}