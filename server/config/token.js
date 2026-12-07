import jwt from "jsonwebtoken";
import { logger } from "../lib/logger.js";

const genToken = async (userId) => {
  try {
    const token = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "7d" });
    return token;
  } catch (error) {
    logger.error({ err: error }, "Failed to generate JWT token");
    return null;
  }
};

export default genToken;