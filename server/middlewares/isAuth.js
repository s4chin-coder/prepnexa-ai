import jwt from "jsonwebtoken";
import User from "../models/user.model.js";

const isAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers?.authorization || "";
    const bearerToken =
      typeof authHeader === "string" && /^Bearer\s+/i.test(authHeader)
        ? authHeader.replace(/^Bearer\s+/i, "").trim()
        : "";
    const token = req.cookies?.token || bearerToken;

    if (!token) {
      return res.status(401).json({ message: "User is not authenticated" });
    }

    let verifyToken;
    try {
      verifyToken = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ message: "Invalid or expired token" });
    }

    if (!verifyToken || !verifyToken.userId) {
      return res.status(401).json({ message: "Invalid token payload" });
    }

    const user = await User.findById(verifyToken.userId).select("_id");
    if (!user) {
      return res.status(401).json({ message: "User account not found" });
    }

    req.userId = user._id;
    next();
  } catch {
    return res.status(401).json({ message: "Authentication failed" });
  }
};

export default isAuth;
