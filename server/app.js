import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";
import userRoutes from "./routes/userRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import areaRoutes from "./routes/areaRoutes.js";
import operatorRoutes from "./routes/operatorRoutes.js";
import centerRoutes from "./routes/centerRoutes.js";
import requestRoutes from "./routes/requestRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";


const app = express();

// Don't tell visitors which server software we use.
app.disable("x-powered-by");

// Allow our frontend to call this server.
app.use(cors({ origin: env.CLIENT_URL }));

// Read JSON data from requests.
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ success: true, message: "Smart Waste server is running" });
});

app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "OK" });
});

// Connect to MongoDB before any API route runs (needed on Vercel).
app.use(async (req, res, next) => {
  await connectDB();
  next();
});

app.use("/api/users", userRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/areas", areaRoutes);
app.use("/api/operators", operatorRoutes);
app.use("/api/recycling-centers", centerRoutes);
app.use("/api/requests", requestRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/dashboard", dashboardRoutes);


// 404 handler: no route matched.
app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

// Error handler: Express needs all four arguments here.
app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || 500;
  // Don't show internal error details to users.
  const message = status === 500 ? "Server error" : "Invalid request";
  res.status(status).json({ success: false, message });
});

export default app;