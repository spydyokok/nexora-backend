import { randomBytes } from "node:crypto";

export function getCsrfToken(req, res) {
  res.set("Cache-Control", "no-store");

  if (!req.session.csrfToken) {
    req.session.csrfToken = randomBytes(32).toString("hex");
  }

  req.session.save((error) => {
    if (error) {
      console.error("CSRF token save failed:", error.name);

      return res.status(500).json({
        message: "Could not create security token.",
      });
    }

    return res.status(200).json({
      csrfToken: req.session.csrfToken,
    });
  });
}
