import mongoose from "mongoose";
import { logger } from "../lib/logger.js";

const connectDb = async () => {
  try {
    mongoose.set("sanitizeFilter", true);
    const uri = process.env.MONGO_URI || process.env.MONGODB_URL;
    await mongoose.connect(uri);
    logger.info("Database connected");
  } catch (error) {
    logger.error({ err: error }, "Database connection error");
    throw error;
  }
};

export default connectDb;
