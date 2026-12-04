import "dotenv/config";
import express, { NextFunction, Request, Response } from 'express';
import cors from "cors";
import multer from "multer";
import connectDB from "./config/db.js";
import authRouter from "./routes/authRoutes.js";
import socialAuthRouter from "./routes/socialAuthRoutes.js";
import accountRouter from "./routes/accountRoutes.js";
import postRouter from "./routes/postRoutes.js";
import activityRouter from "./routes/activityRoutes.js";
import { initScheduler } from "./services/schedulerService.js";

if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
}

const app = express();

// Database connection
await connectDB()

// Middleware
const allowedOrigins = [
    process.env.CLIENT_URL,
    "http://localhost:5173"
]
    .filter((origin): origin is string => Boolean(origin))
    .map((origin) => origin.replace(/\/+$/, ""));

app.use(cors({
    origin: (origin, callback) => {
        const normalizedOrigin = origin?.replace(/\/+$/, "");
        if (!normalizedOrigin || allowedOrigins.includes(normalizedOrigin)) {
            callback(null, true);
        } else {
            callback(new Error("Not allowed by CORS"));
        }
    }
}));

app.use(express.json());

const port = process.env.PORT || 3000;

app.get('/', (_req: Request, res: Response) => {
    res.send('Server is Live!');
});

app.use("/api/auth", authRouter)
app.use("/api/oauth", socialAuthRouter)
app.use("/api/accounts", accountRouter)
app.use("/api/posts", postRouter)
app.use("/api/activity", activityRouter)

// Initialize Scheduler
initScheduler()

// Global Error Handler
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err);
    if (err instanceof multer.MulterError) {
        const msg = err.code === "LIMIT_FILE_SIZE" ? "File too large (max 25MB)" : err.message;
        res.status(400).json({ message: msg });
        return;
    }
    if (err?.statusCode === 400 || err?.message?.startsWith("Unsupported file type")) {
        res.status(400).json({ message: err.message });
        return;
    }
    res.status(500).json({ message: err?.response?.data?.message || err?.message || "Server error" });
});

app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}`);
});