
import express, { Request, Response } from "express";
import cors from "cors";
import dotenv from "dotenv";

import connectDB from "./config/db.js";
import medicineRoutes from "./routes/medicineRoutes.js";

dotenv.config();

const app = express();

// CORS Configuration
app.use(
  cors({
    origin:
      process.env.CLIENT_URL || "http://localhost:5173"
  })
);

// JSON Middleware
app.use(express.json());

// Home Route
app.get("/", (req: Request, res: Response) => {
  res.json({
    success: true,
    message: "Pharamgo API is running"
  });
});

// Medicine Routes
app.use("/api/medicines", medicineRoutes);

// Server Port
const PORT = Number(process.env.PORT) || 5000;

// Start Server
async function startServer(): Promise<void> {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });

  } catch (error: unknown) {
    console.error(
      "Server startup failed:",
      error instanceof Error ? error.message : error
    );

    process.exit(1);
  }
}

startServer();
