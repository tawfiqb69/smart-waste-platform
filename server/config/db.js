import mongoose from "mongoose";
import { env } from "./env.js";

let isConnected = false;

export async function connectDB() {
  // Don't connect again if we already have a connection.
  if (isConnected) return;

  await mongoose.connect(env.MONGODB_URI, {
    dbName: env.DB_NAME,
    serverSelectionTimeoutMS: 10000, // give up after 10 seconds
  });

  isConnected = true;
  console.log("MongoDB connected");
}