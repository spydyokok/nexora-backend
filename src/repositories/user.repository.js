import { randomUUID } from "node:crypto";
import { pool } from "../config/db.js";

const publicColumns = `id, name, email, email_verified AS "emailVerified"`;

export async function emailExists(email) {
  const result = await pool.query("SELECT 1 FROM public.users WHERE email = $1", [email]);
  return result.rowCount > 0;
}

export async function createUser({ name, email, passwordHash, emailOtpHash,
  emailOtpExpiresAt, emailOtpResendAfter }) {
  const result = await pool.query(`
    INSERT INTO public.users (
      id, name, email, password_hash, email_otp_hash,
      email_otp_expires_at, email_otp_resend_after
    ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING ${publicColumns}
  `, [randomUUID(), name, email, passwordHash, emailOtpHash,
    emailOtpExpiresAt, emailOtpResendAfter]);
  return result.rows[0];
}

export async function findUserForLogin(email) {
  const result = await pool.query(`
    SELECT ${publicColumns}, password_hash AS "passwordHash"
    FROM public.users WHERE email = $1
  `, [email]);
  return result.rows[0] ?? null;
}

export async function findUserById(id) {
  if (typeof id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return null;
  }
  const result = await pool.query(`
    SELECT ${publicColumns} FROM public.users WHERE id = $1
  `, [id]);
  return result.rows[0] ?? null;
}

// The conditional UPDATE atomically reserves one of the five OTP attempts.
export async function claimOtpAttempt(email) {
  const result = await pool.query(`
    UPDATE public.users
    SET email_otp_attempts = email_otp_attempts + 1, updated_at = CURRENT_TIMESTAMP
    WHERE email = $1 AND email_verified = FALSE
      AND email_otp_hash IS NOT NULL
      AND email_otp_expires_at > CURRENT_TIMESTAMP AND email_otp_attempts < 5
    RETURNING id, email_otp_hash AS "emailOtpHash"
  `, [email]);
  return result.rows[0] ?? null;
}

// Consume exactly the verified hash, so an older code cannot consume a resend.
export async function consumeOtp(id, hash) {
  const result = await pool.query(`
    UPDATE public.users
    SET email_verified = TRUE, email_otp_hash = NULL,
      email_otp_expires_at = NULL, email_otp_attempts = 0,
      email_otp_resend_after = NULL, updated_at = CURRENT_TIMESTAMP
    WHERE id = $1 AND email_verified = FALSE AND email_otp_hash = $2
      AND email_otp_expires_at > CURRENT_TIMESTAMP AND email_otp_attempts <= 5
  `, [id, hash]);
  return result.rowCount === 1;
}

// A single UPDATE enforces the resend cooldown even for concurrent requests.
export async function replaceOtpIfEligible(email, fields) {
  const result = await pool.query(`
    UPDATE public.users
    SET email_otp_hash = $2, email_otp_expires_at = $3,
      email_otp_attempts = 0, email_otp_resend_after = $4,
      updated_at = CURRENT_TIMESTAMP
    WHERE email = $1 AND email_verified = FALSE
      AND (email_otp_resend_after IS NULL OR email_otp_resend_after <= CURRENT_TIMESTAMP)
    RETURNING ${publicColumns}
  `, [email, fields.emailOtpHash, fields.emailOtpExpiresAt, fields.emailOtpResendAfter]);
  return result.rows[0] ?? null;
}
