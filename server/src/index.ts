import "dotenv/config";
import express from "express";
import cors from "cors";
import { createServer } from "http";
import { Server } from "socket.io";

import authRoutes from "./routes/auth.js";
import projectRoutes from "./routes/projects.js";
import taskRoutes from "./routes/tasks.js";
import timeLogRoutes from "./routes/timelogs.js";
import stubRoutes from "./routes/stubs.js";

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN ?? "*" }));
app.use(express.json());

app.get("/health", (_req, res) => res.json({ ok: true }));

app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/timelogs", timeLogRoutes);
app.use("/api", stubRoutes); // /view/:token, /projects/:id/summary, /projects/:id/invoice, /webhooks/razorpay

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: process.env.CLIENT_ORIGIN ?? "*" },
});

// Day 4 wiring point: clients join a room per project magic link token,
// server emits "board:update" whenever tasks/timeLogs change for that project.
io.on("connection", (socket) => {
  socket.on("join-project", (magicLinkToken: string) => {
    socket.join(magicLinkToken);
  });
});

export { io };

const port = process.env.PORT ? Number(process.env.PORT) : 4000;
httpServer.listen(port, () => {
  console.log(`ClientLoop API listening on :${port}`);
});
