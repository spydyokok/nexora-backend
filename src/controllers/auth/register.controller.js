import argon2 from "argon2";
import validator from "validator";
import User from "../../models/user.js";
import { createEmailOtp } from "../../utils/createEmailOtp.js";
import { sendVerificationEmail } from "../../services/email.service.js";

export async function register(req, res) {
  const { name, email, password } = req.body ?? {};

  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string"
  ) {
    return res.status(400).json({
      message: "Name, email and password are required.",
    });
  }

  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();
  const passwordLength = [...password].length;

  if (cleanName.length < 2 || cleanName.length > 80) {
    return res.status(400).json({
      message: "Name must contain 2–80 characters.",
    });
  }

  if (cleanEmail.length > 254 || !validator.isEmail(cleanEmail)) {
    return res.status(400).json({
      message: "Enter a valid email address.",
    });
  }

  if (passwordLength < 15 || passwordLength > 128) {
    return res.status(400).json({
      message: "Password must contain 15–128 characters.",
    });
  }

  try {
    // Wait for model initialization and configured indexes.
    await User.init();

    const existingUser = await User.exists({
      email: cleanEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Unable to register with these details.",
      });
    }

    const passwordHash = await argon2.hash(password);
    const { otp, fields } = await createEmailOtp();

    const user = await User.create({
      name: cleanName,
      email: cleanEmail,
      passwordHash,
      ...fields,
    });

    let verificationEmailSent = false;

    try {
      await sendVerificationEmail(user.email, otp);
      verificationEmailSent = true;
    } catch (error) {
      // Log diagnostic fields without exposing credentials or the OTP.
      console.error("Verification email failed:", {
        name: error.name,
        code: error.code,
        command: error.command,
      });
    }

    return res.status(201).json({
      message: verificationEmailSent
        ? "Account created. Check your email for the verification code."
        : "Account created, but the verification email could not be sent. Please request a new code.",
      verificationRequired: true,
      verificationEmailSent,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        emailVerified: user.emailVerified,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Unable to register with these details.",
      });
    }

    console.error("Registration failed:", {
      name: error.name,
      code: error.code,
    });

    return res.status(500).json({
      message: "Could not create account. Please try again.",
    });
  }
}