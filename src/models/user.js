import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 80,
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            maxlength: 254,
        },

        passwordHash: {
            type: String,
            required: true,
            select: false,
        },

        emailVerified: {
            type: Boolean,
            default: false,
        },
        emailOtpHash: {
            type: String,
            select: false,
        },

        emailOtpExpiresAt: {
            type: Date,
        },

        emailOtpAttempts: {
            type: Number,
            default: 0,
        },

        emailOtpResendAfter: {
            type: Date,
        },
    },
    { timestamps: true }
);

const User = mongoose.model("User", userSchema);

export default User;