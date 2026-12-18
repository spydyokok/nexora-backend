import { randomInt } from "node:crypto";
import argon2 from "argon2";

export async function createEmailOtp() {
    const otp = randomInt(100000, 1000000).toString();

    const emailOtpHash = await argon2.hash(otp);

    const now = Date.now();

    return {
        otp,
        fields: {
            emailOtpHash,
            emailOtpExpiresAt: new Date(now + 10 * 60 * 1000),
            emailOtpAttempts: 0,
            emailOtpResendAfter: new Date(now + 60 * 1000),
        },
    };
}