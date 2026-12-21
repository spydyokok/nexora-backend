import validator from "validator";
import User from "../../models/user.js";
import { createEmailOtp } from "../../utils/createEmailOtp.js";
import { sendVerificationEmail } from "../../services/email.service.js";

export async function resendEmailOtp(req, res) {
    const { email } = req.body ?? {};

    if (typeof email !== "string") {
        return res.status(400).json({
            message: "Email is required.",
        });
    }

    const cleanEmail = email.trim().toLowerCase();

    if (cleanEmail.length > 254 || !validator.isEmail(cleanEmail)) {
        return res.status(400).json({
            message: "Enter a valid email address.",
        });
    }

    try {
        const { otp, fields } = await createEmailOtp();

        const user = await User.findOneAndUpdate(
            {
                email: cleanEmail,
                emailVerified: false,
                $or: [
                    { emailOtpResendAfter: null },
                    { emailOtpResendAfter: { $lte: new Date() } },
                ],
            },
            {
                $set: fields,
            },
            {
                returnDocument: "after",
            }
        );

        // Temporary diagnostic log. Does not print the email or OTP.
        console.log("OTP resend eligible:", Boolean(user));

        if (user) {
            try {
                await sendVerificationEmail(user.email, otp);

                console.log("OTP email send completed");
            } catch (error) {
                console.error("Verification email failed:", {
                    name: error.name,
                    code: error.code,
                    command: error.command,
                    responseCode: error.responseCode,
                    smtpReply: error.response,
                });
            }
        }

        return res.status(202).json({
            message:
                "If this email belongs to an unverified account and resend is available, a code will be sent. Check your inbox or try again after 60 seconds.",
        });
    } catch (error) {
        console.error("OTP resend failed:", {
            name: error.name,
            code: error.code,
        });

        return res.status(500).json({
            message: "Could not process your request. Please try again.",
        });
    }
}