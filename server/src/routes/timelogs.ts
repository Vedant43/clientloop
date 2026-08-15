import { Router } from "express";
import { z } from "zod";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "../db/index.js";
import { timeLogs, tasks, projects } from "../db/schema.js";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

async function assertTaskOwnership(taskId: string, userId: string) {
  const task = await db.query.tasks.findFirst({ where: eq(tasks.id, taskId) });
  if (!task) return null;
  const project = await db.query.projects.findFirst({
    where: and(eq(projects.id, task.projectId), eq(projects.userId, userId)),
  });
  return project ? task : null;
}

// Start a timer for a task (fails if one is already running for that task)
router.post("/start", async (req: AuthedRequest, res) => {
  const schema = z.object({ taskId: z.string().uuid() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const task = await assertTaskOwnership(parsed.data.taskId, req.userId!);
  if (!task) return res.status(404).json({ error: "Task not found" });

  const running = await db.query.timeLogs.findFirst({
    where: and(eq(timeLogs.taskId, task.id), isNull(timeLogs.endTime)),
  });
  if (running) return res.status(409).json({ error: "Timer already running for this task" });

  const [log] = await db
    .insert(timeLogs)
    .values({ taskId: task.id, startTime: new Date() })
    .returning();

  res.status(201).json(log);
});

// Stop the running timer
router.post("/:id/stop", async (req: AuthedRequest, res) => {
  const log = await db.query.timeLogs.findFirst({ where: eq(timeLogs.id, req.params.id) });
  if (!log) return res.status(404).json({ error: "Not found" });

  const task = await assertTaskOwnership(log.taskId, req.userId!);
  if (!task) return res.status(404).json({ error: "Not found" });
  if (log.endTime) return res.status(409).json({ error: "Timer already stopped" });

  const endTime = new Date();
  const durationMinutes = Math.round((endTime.getTime() - log.startTime.getTime()) / 60000);

  const [updated] = await db
    .update(timeLogs)
    .set({ endTime, durationMinutes })
    .where(eq(timeLogs.id, req.params.id))
    .returning();

  res.json(updated);
});

router.get("/task/:taskId", async (req: AuthedRequest, res) => {
  const task = await assertTaskOwnership(req.params.taskId, req.userId!);
  if (!task) return res.status(404).json({ error: "Not found" });

  const logs = await db.query.timeLogs.findMany({ where: eq(timeLogs.taskId, task.id) });
  res.json(logs);
});

export default router;
