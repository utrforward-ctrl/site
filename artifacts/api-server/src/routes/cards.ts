import { Router, type IRouter, type Request, type Response } from "express";
import { eq } from "drizzle-orm";
import { db, reviewEventsTable, usersTable, userDataTable } from "@workspace/db";
import { requireAuth } from "../middlewares/requireAuth";
import { mergeSnapshots } from "@workspace/card-sync";

const router: IRouter = Router();

type Card = {
  id: string;
  reviewAt: number;
  lastReviewAt?: number;
  updatedAt?: number;
  [key: string]: unknown;
};

type ReviewResult = "remember" | "forget" | "manual";
type ReviewSnapshot = {
  reviewAt: number;
  lastReviewAt?: number;
  lastReviewResult?: ReviewResult;
  rememberCount?: number;
  totalReviews?: number;
  forgetCount?: number;
  updatedAt?: number;
};
type ReviewEventInput = {
  id: string;
  cardId: string;
  result: ReviewResult;
  device: "web" | "mobile";
  before: ReviewSnapshot;
  after: ReviewSnapshot;
  clientCreatedAt: number;
};

function isReviewSnapshot(value: unknown): value is ReviewSnapshot {
  if (!value || typeof value !== "object") return false;
  const snapshot = value as Record<string, unknown>;
  return typeof snapshot.reviewAt === "number" && Number.isFinite(snapshot.reviewAt);
}

function isReviewEvent(value: unknown): value is ReviewEventInput {
  if (!value || typeof value !== "object") return false;
  const event = value as Record<string, unknown>;
  return typeof event.id === "string" && event.id.length >= 8 && event.id.length <= 100 &&
    typeof event.cardId === "string" && event.cardId.length > 0 && event.cardId.length <= 200 &&
    (event.result === "remember" || event.result === "forget" || event.result === "manual") &&
    (event.device === "web" || event.device === "mobile") &&
    isReviewSnapshot(event.before) &&
    isReviewSnapshot(event.after) &&
    typeof event.clientCreatedAt === "number" &&
    Number.isFinite(event.clientCreatedAt);
}

function rejectMismatchedClient(req: Request, res: Response, userId: string): boolean {
  const clientUserId = req.get("x-client-user-id");
  if (clientUserId && clientUserId !== userId) {
    res.status(409).json({ error: "Account changed during synchronization" });
    return true;
  }
  return false;
}

router.get("/cards", requireAuth, async (req, res) => {
  const userId = req.userId!;
  if (rejectMismatchedClient(req, res, userId)) return;

  const [userData] = await db
    .select()
    .from(userDataTable)
    .where(eq(userDataTable.userId, userId));

  if (!userData) {
    res.json({ cards: [], reviewedDays: [], deletedIds: [] });
    return;
  }

  res.json({
    cards: userData.cards ?? [],
    reviewedDays: userData.reviewedDays ?? [],
    deletedIds: userData.deletedIds ?? [],
  });
});

router.put("/cards", requireAuth, async (req, res) => {
  const userId = req.userId!;
  if (rejectMismatchedClient(req, res, userId)) return;
  const body = req.body as { cards: Card[]; reviewedDays?: string[]; deletedIds?: string[] };

  if (!body || !Array.isArray(body.cards)) {
    res.status(400).json({ error: "Invalid payload" });
    return;
  }

  // Serialize merges for this owner, including their very first snapshot.
  // Without this lock concurrent mobile/web saves can overwrite each other.
  await db.transaction(async tx => {
  await tx.insert(usersTable).values({ id: userId }).onConflictDoNothing();
  await tx.select({ id: usersTable.id }).from(usersTable)
    .where(eq(usersTable.id, userId)).for("update");

  const [current] = await tx
    .select()
    .from(userDataTable)
    .where(eq(userDataTable.userId, userId));

  const currentCards = ((current?.cards ?? []) as Card[]);
  const currentDays = current?.reviewedDays ?? [];
  const currentDeleted = current?.deletedIds ?? [];

  const incomingDeletedIds = Array.isArray(body.deletedIds) ? body.deletedIds : [];
  // Keep the stored server version on ties; clients prefer this version on reads.
  const { cards: mergedCards, reviewedDays: mergedDays, deletedIds: mergedDeletedIds } = mergeSnapshots(
    { cards: currentCards, reviewedDays: currentDays, deletedIds: currentDeleted },
    { cards: body.cards, reviewedDays: body.reviewedDays ?? [], deletedIds: incomingDeletedIds },
    "first",
  );

  await tx
    .insert(userDataTable)
    .values({
      userId,
      cards: mergedCards,
      reviewedDays: mergedDays,
      deletedIds: mergedDeletedIds,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: userDataTable.userId,
      set: {
        cards: mergedCards,
        reviewedDays: mergedDays,
        deletedIds: mergedDeletedIds,
        updatedAt: new Date(),
      },
    });
  });

  res.json({ ok: true });
});

router.post("/review-events", requireAuth, async (req, res) => {
  const userId = req.userId!;
  if (rejectMismatchedClient(req, res, userId)) return;
  const events = (req.body as { events?: unknown[] } | undefined)?.events;

  if (!Array.isArray(events) || events.length === 0 || events.length > 100 || !events.every(isReviewEvent)) {
    res.status(400).json({ error: "Invalid review events" });
    return;
  }

  await db.insert(usersTable).values({ id: userId }).onConflictDoNothing();
  await db
    .insert(reviewEventsTable)
    .values(events.map(event => ({
      id: event.id,
      userId,
      cardId: event.cardId,
      result: event.result,
      device: event.device,
      before: event.before,
      after: event.after,
      clientCreatedAt: new Date(event.clientCreatedAt),
    })))
    .onConflictDoNothing();

  res.json({ ok: true, accepted: events.length });
});

export default router;
