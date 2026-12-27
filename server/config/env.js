import "dotenv/config";

// Read all environment variables in one place.
export const env = {
  PORT: process.env.PORT || 5000,
  CLIENT_URL: process.env.CLIENT_URL || "http://localhost:3000",
};