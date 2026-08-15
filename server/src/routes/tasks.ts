import { Router } from "express";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { tasks, projects } from "../db/schema.js";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

async function assertProjectOwnership(projectId: string, userId: string) {
  const project = await db.query.projects.findFirst({
    where: and(eq(projects.id, projectId), eq(projects.userId, userId)),
  });
  return !!project;
}

router.get("/project/:projectId", async (req: AuthedRequest, res) => {
  if (!(await assertProjectOwnership(req.params.projectId, req.userId!))) {
    return res.status(404).json({ error: "Project not found" });
  }
  const rows = await db.query.tasks.findMany({
    where: eq(tasks.projectId, req.params.projectId),
  });
  res.json(rows);
});

const createSchema = z.object({
  projectId: z.string().uuid(),
  title: z.string().min(1),
  estimatedHours: z.number().positive().optional(),
});

router.post("/", async (req: AuthedRequest, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  if (!(await assertProjectOwnership(parsed.data.projectId, req.userId!))) {
    return res.status(404).json({ error: "Project not found" });
  }

  const [task] = await db
    .insert(tasks)
    .values({
      projectId: parsed.data.projectId,
      title: parsed.data.title,
      estimatedHours: parsed.data.estimatedHours?.toString(),
    })
    .returning();

  res.status(201).json(task);
});

const updateSchema = z.object({
  title: z.string().min(1).optional(),
  status: z.enum(["todo", "doing", "done"]).optional(),
  estimatedHours: z.number().positive().optional(),
});

router.patch("/:id", async (req: AuthedRequest, res) => {
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const task = await db.query.tasks.findFirst({ where: eq(tasks.id, req.params.id) });
  if (!task) return res.status(404).json({ error: "Not found" });
  if (!(await assertProjectOwnership(task.projectId, req.userId!))) {
    return res.status(404).json({ error: "Not found" });
  }

  const [updated] = await db
    .update(tasks)
    .set({
      ...parsed.data,
      estimatedHours: parsed.data.estimatedHours?.toString(),
    })
    .where(eq(tasks.id, req.params.id))
    .returning();

  res.json(updated);
});

router.delete("/:id", async (req: AuthedRequest, res) => {
  const task = await db.query.tasks.findFirst({ where: eq(tasks.id, req.params.id) });
  if (!task) return res.status(404).json({ error: "Not found" });
  if (!(await assertProjectOwnership(task.projectId, req.userId!))) {
    return res.status(404).json({ error: "Not found" });
  }
  await db.delete(tasks).where(eq(tasks.id, req.params.id));
  res.status(204).send();
});

export default router;
