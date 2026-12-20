import argon2 from "argon2";
import validator from "validator";
import User from "../../models/user.js";
import { randomBytes } from "node:crypto";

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

    if (!user.emailVerified) {
      return res.status(403).json({
        message: "Please verify your email before logging in.",
        code: "EMAIL_NOT_VERIFIED",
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
