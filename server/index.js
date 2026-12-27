import app from "./app.js";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";

try {
  await connectDB();

  app.listen(env.PORT, (error) => {
    if (error) throw error;
    console.log(`Server listening on port ${env.PORT}`);
  });
} catch (error) {
  console.error("Server failed to start:", error.message);
  process.exit(1);
}