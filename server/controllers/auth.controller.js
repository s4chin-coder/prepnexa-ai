import { cert, getApp, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import genToken from "../config/token.js";
import User from "../models/user.model.js";

const isProduction = process.env.NODE_ENV === "production";

const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? "none" : "lax",
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

function normalizePrivateKey(rawKey = "") {
  return String(rawKey || "")
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/\\n/g, "\n");
}

function getFirebaseAuth() {
  if (getApps().length === 0) {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
    const privateKey = normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY);

    if (projectId && clientEmail && privateKey) {
      initializeApp({
        credential: cert({ projectId, clientEmail, privateKey }),
      });
    } else {
      initializeApp({
        projectId,
      });
    }
  }
  return getAuth(getApp());
}

function extractIdToken(req) {
  const authHeader = req.get?.("Authorization") || req.headers?.authorization || "";
  if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  if (typeof req.body?.idToken === "string" && req.body.idToken.trim()) {
    return req.body.idToken.trim();
  }
  return "";
}

export const googleAuth = async (req, res) => {
  try {
    const idToken = extractIdToken(req);
    if (!idToken) {
      return res.status(401).json({
        success: false,
        message: "Firebase ID token is required",
      });
    }

    let decoded;
    try {
      decoded = await getFirebaseAuth().verifyIdToken(idToken);
    } catch {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired Firebase ID token",
      });
    }

    if (!decoded || decoded.email_verified !== true || !decoded.email || !decoded.uid) {
      return res.status(401).json({
        success: false,
        message: "Verified Google email is required",
      });
    }

    const firebaseUid = decoded.uid;
    const email = decoded.email;
    const name =
      (typeof decoded.name === "string" && decoded.name.trim()) ||
      email.split("@")[0] ||
      "User";

    let user = await User.findOne({ firebaseUid });

    if (!user) {
      user = await User.findOne({ email });
      if (user) {
        user.firebaseUid = firebaseUid;
        if (!user.name || user.name.trim() === "") {
          user.name = name;
        }
        await user.save();
      } else {
        user = await User.create({
          name,
          email,
          firebaseUid,
        });
      }
    } else if (!user.name || user.name.trim() === "") {
      user.name = name;
      await user.save();
    }

    const token = await genToken(user._id);
    res.cookie("token", token, cookieOptions);

    return res.status(200).json({
      success: true,
      token,
      user,
      message: "Google authentication successful",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Google auth error: ${error.message}`,
    });
  }
};

export const logOut = async (req, res) => {
  try {
    res.clearCookie("token", {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      path: "/",
    });

    return res.status(200).json({
      success: true,
      message: "Logout successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Logout error: ${error.message}`,
    });
  }
};
