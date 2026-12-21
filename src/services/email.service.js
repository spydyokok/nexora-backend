import nodemailer from "nodemailer";

let transporter;

function getTransporter() {
    if (transporter) return transporter;

    const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;

    if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS) {
        throw new Error("SMTP settings are missing.");
    }

    const port = Number(SMTP_PORT);

    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error("SMTP_PORT is invalid.");
    }

    transporter = nodemailer.createTransport({
        host: SMTP_HOST,
        port,
        secure: port === 465,
        requireTLS: port !== 465,
        auth: {
            user: SMTP_USER,
            pass: SMTP_PASS.replace(/\s+/g, ""),
        },
        connectionTimeout: 10000,
        socketTimeout: 20000,
    });

    return transporter;
}

export async function sendVerificationEmail(to, otp) {
    if (typeof otp !== "string" || !/^\d{6}$/.test(otp)) {
        throw new Error("A six-digit OTP is required.");
    }

    if (!process.env.MAIL_FROM) {
        throw new Error("MAIL_FROM is missing.");
    }

    await getTransporter().sendMail({
        from: process.env.MAIL_FROM,
        to,
        subject: "Verify your Nexora email",
        text: [
            "Welcome to Nexora!",
            "",
            `Your email verification code is: ${otp}`,
            "",
            "This code expires in 10 minutes.",
            "Do not share this code with anyone.",
            "If you did not request this, you can ignore this email.",
        ].join("\n"),
    });
}