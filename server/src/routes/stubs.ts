/**
 * DAY 4-6 STUBS — not wired to real services yet.
 * Needs: ANTHROPIC_API_KEY (summary), RAZORPAY_KEY_ID/SECRET (payments), Puppeteer (PDF).
 * Each handler below documents exactly what to fill in.
 */
import { Router } from "express";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { projects, tasks, timeLogs, invoices } from "../db/schema.js";

const router = Router();

// --- Day 4: Public client view via magic link (no auth) ---
// TODO: mount Socket.io room per project.magicLinkToken and emit on task/timeLog changes.
router.get("/view/:magicLinkToken", async (req, res) => {
  const project = await db.query.projects.findFirst({
    where: eq(projects.magicLinkToken, req.params.magicLinkToken),
    with: { tasks: true },
  });
  if (!project) return res.status(404).json({ error: "Invalid link" });
  res.json(project); // frontend renders read-only board from this
});

// --- Day 5: AI progress summary ---
// TODO: replace stub with real Anthropic call:
//   const resp = await fetch("https://api.anthropic.com/v1/messages", {
//     method: "POST",
//     headers: { "x-api-key": process.env.ANTHROPIC_API_KEY!, "anthropic-version": "2023-06-01", "content-type": "application/json" },
//     body: JSON.stringify({ model: "claude-haiku-4-5-20251001", max_tokens: 300,
//       messages: [{ role: "user", content: `Summarize progress from this task/time data: ${JSON.stringify(data)}` }] }),
//   });
router.post("/projects/:id/summary", async (req, res) => {
  const project = await db.query.projects.findFirst({
    where: eq(projects.id, req.params.id),
    with: { tasks: true },
  });
  if (!project) return res.status(404).json({ error: "Not found" });

  res.json({
    summary: "[STUB] AI summary not configured — set ANTHROPIC_API_KEY to enable.",
    generatedAt: new Date().toISOString(),
  });
});

// --- Day 6: Invoice generation + Razorpay payment link ---
// TODO: replace stub with Puppeteer PDF render + Razorpay order/payment-link creation:
//   https://razorpay.com/docs/api/payment-links/
router.post("/projects/:id/invoice", async (req, res) => {
  const { amount } = req.body as { amount?: number };
  if (!amount) return res.status(400).json({ error: "amount required" });

  const [invoice] = await db
    .insert(invoices)
    .values({
      projectId: req.params.id,
      amount: amount.toString(),
      status: "draft",
      pdfUrl: null,
      paymentLink: null,
    })
    .returning();

  res.status(201).json({
    ...invoice,
    note: "[STUB] PDF + payment link generation not wired — needs Puppeteer + Razorpay keys.",
  });
});

// --- Day 6: Razorpay webhook to mark invoice paid ---
// TODO: verify webhook signature (razorpay.validateWebhookSignature) before trusting payload.
router.post("/webhooks/razorpay", async (req, res) => {
  res.status(200).json({ received: true, note: "[STUB] signature verification not implemented" });
});

export default router;
