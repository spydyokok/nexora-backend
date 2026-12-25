import argon2 from "argon2";
import validator from "validator";
import { claimOtpAttempt, consumeOtp } from "../../repositories/user.repository.js";

export async function verifyEmail(req, res) {
    const { email, otp } = req.body ?? {};

    if (
        typeof email !== "string" ||
        typeof otp !== "string"
    ) {
        return res.status(400).json({
            message: "Email and OTP are required.",
        });
    }

    const cleanEmail = email.trim().toLowerCase();

    if (
        cleanEmail.length > 254 ||
        !validator.isEmail(cleanEmail) ||
        !/^\d{6}$/.test(otp)
    ) {
        return res.status(400).json({
            message: "Enter a valid email and six-digit OTP.",
        });
    }

    try {
        const user = await claimOtpAttempt(cleanEmail);

        if (!user) {
            return res.status(400).json({
                message: "Code unavailable, expired or attempts exhausted. Request a new code.",
            });
        }

        const matches = await argon2.verify(user.emailOtpHash, otp);

        if (!matches) {
            return res.status(400).json({
                message: "Incorrect verification code.",
            });
        }

        const consumed = await consumeOtp(user.id, user.emailOtpHash);

        if (!consumed) {
            return res.status(400).json({
                message: "Code is no longer valid. Please try again.",
            });
        }

        return res.status(200).json({
            message: "Email verified successfully. You can now log in.",
        });
    } catch (error) {
        console.error("Email verification failed:", error.name);

        return res.status(500).json({
            message: "Could not verify email. Please try again.",
        });
    }
}