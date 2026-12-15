import argon2 from "argon2";
import validator from "validator";
import User from "../models/User.js";
import { randomBytes } from "node:crypto";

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
    //// Wait for model initialization and automatic index creation, including the unique email index.
    await User.init();

    const existingUser = await User.exists({ email: cleanEmail });

    if (existingUser) {
      return res.status(409).json({
        message: "Unable to register with these details.",
      });
    }

    const passwordHash = await argon2.hash(password);

    const user = await User.create({
      name: cleanName,
      email: cleanEmail,
      passwordHash,
    });


    return res.status(201).json({
      message: "Account created successfully.",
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

    console.error("Registration failed:", error.name);

    return res.status(500).json({
      message: "Could not create account. Please try again.",
    });
  }
}

// L O G I N 

export async function login(req, res) {
  const { email, password } = req.body ?? {};

  if (
    typeof email !== "string" ||
    typeof password !== "string"
  ) {
    return res.status(400).json({
      message: "Email and password are required.",
    });
  }

  const cleanEmail = email.trim().toLowerCase();

  if (
    cleanEmail.length > 254 ||
    !validator.isEmail(cleanEmail)
  ) {
    return res.status(400).json({
      message: "Enter a valid email address.",
    });
  }

  const passwordLength = [...password].length;

  if (passwordLength === 0 || passwordLength > 128) {
    return res.status(400).json({
      message: "Enter a valid password.",
    });
  }


  try {
    const user = await User.findOne({
      email: cleanEmail,
    }).select("+passwordHash");

    if (!user) {
      return res.status(401).json({
        message: "Email or password is incorrect.",
      });
    }

    const passwordMatches = await argon2.verify(
      user.passwordHash,
      password
    );

    if (!passwordMatches) {
      return res.status(401).json({
        message: "Email or password is incorrect.",
      });
    }


    // Making new sessions
    await new Promise((resolve, reject) => {
      req.session.regenerate((error) => {
        if (error) return reject(error);
        resolve();
      });
    });


    // storing loged-in users id ,  we can also change its name to req.session.loginusersid
    req.session.userId = user.id;



    // // Save the session with the new CSRF token.
    await new Promise((resolve, reject) => {
      req.session.csrfToken = randomBytes(32).toString("hex");
      req.session.save((error) => {
        if (error) return reject(error);
        resolve();
      });
    });

    return res.status(200).json({
      message: "Email and password verified.",
      csrfToken: req.session.csrfToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Login failed:", error.name);

    return res.status(500).json({
      message: "Could not log in. Please try again.",
    });
  }
}

export function me(req, res) {
  return res.status(200).json({
    user: {
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
    },
  });
}

export function logout(req, res) {
  req.session.destroy((error) => {
    if (error) {
      return res.status(500).json({
        message: "Could not log out. Please try again.",
      });
    }

    res.clearCookie("nexora.sid", {
      path: "/",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });

    return res.status(200).json({
      message: "Logged out successfully.",
    });
  });
}

// csrf token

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