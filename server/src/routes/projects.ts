import { Router } from "express";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db } from "../db/index.js";
import { projects } from "../db/schema.js";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/", async (req: AuthedRequest, res) => {
  const rows = await db.query.projects.findMany({
    where: eq(projects.userId, req.userId!),
  });
  res.json(rows);
});

const createSchema = z.object({
  clientName: z.string().min(1),
  clientEmail: z.string().email().optional(),
});

router.post("/", async (req: AuthedRequest, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const [project] = await db
    .insert(projects)
    .values({
      userId: req.userId!,
      clientName: parsed.data.clientName,
      clientEmail: parsed.data.clientEmail,
      magicLinkToken: nanoid(24),
    })
    .returning();

  res.status(201).json(project);
});

router.get("/:id", async (req: AuthedRequest, res) => {
  const project = await db.query.projects.findFirst({
    where: and(eq(projects.id, req.params.id), eq(projects.userId, req.userId!)),
    with: { tasks: true },
  });
  if (!project) return res.status(404).json({ error: "Not found" });
  res.json(project);
});

const updateSchema = z.object({
  clientName: z.string().min(1).optional(),
  clientEmail: z.string().email().optional(),
  status: z.enum(["active", "paused", "completed"]).optional(),
});

router.patch("/:id", async (req: AuthedRequest, res) => {
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const [updated] = await db
    .update(projects)
    .set(parsed.data)
    .where(and(eq(projects.id, req.params.id), eq(projects.userId, req.userId!)))
    .returning();

  if (!updated) return res.status(404).json({ error: "Not found" });
  res.json(updated);
});

router.delete("/:id", async (req: AuthedRequest, res) => {
  await db
    .delete(projects)
    .where(and(eq(projects.id, req.params.id), eq(projects.userId, req.userId!)));
  res.status(204).send();
});

export default router;
