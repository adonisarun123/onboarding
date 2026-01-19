import { eq, and, desc, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { 
  InsertUser, 
  users, 
  handbookSections,
  userProgress,
  analyticsEvents,
  InsertHandbookSection,
  InsertUserProgress,
  InsertAnalyticsEvent
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ============================================================================
// USER OPERATIONS
// ============================================================================

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getAllUsers() {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(users).orderBy(desc(users.createdAt));
}

// ============================================================================
// HANDBOOK SECTION OPERATIONS
// ============================================================================

export async function getAllHandbookSections() {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(handbookSections).orderBy(handbookSections.orderIndex);
}

export async function getHandbookSectionBySlug(slug: string) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(handbookSections).where(eq(handbookSections.slug, slug)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getHandbookSectionById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(handbookSections).where(eq(handbookSections.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createHandbookSection(section: InsertHandbookSection) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(handbookSections).values(section);
  return result;
}

export async function updateHandbookSection(id: number, updates: Partial<InsertHandbookSection>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(handbookSections).set(updates).where(eq(handbookSections.id, id));
}

// ============================================================================
// PROGRESS TRACKING OPERATIONS
// ============================================================================

export async function getUserProgress(userId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(userProgress).where(eq(userProgress.userId, userId));
}

export async function getSectionProgress(userId: number, sectionId: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db
    .select()
    .from(userProgress)
    .where(and(eq(userProgress.userId, userId), eq(userProgress.sectionId, sectionId)))
    .limit(1);
  
  return result.length > 0 ? result[0] : undefined;
}

export async function upsertUserProgress(progress: InsertUserProgress) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const existing = await getSectionProgress(progress.userId, progress.sectionId);
  
  if (existing) {
    await db
      .update(userProgress)
      .set({
        completed: progress.completed,
        completedAt: progress.completed ? new Date() : existing.completedAt,
        lastViewedAt: new Date(),
        timeSpentSeconds: progress.timeSpentSeconds ?? existing.timeSpentSeconds,
      })
      .where(eq(userProgress.id, existing.id));
    
    return existing.id;
  } else {
    const result = await db.insert(userProgress).values({
      ...progress,
      lastViewedAt: new Date(),
      completedAt: progress.completed ? new Date() : null,
    });
    
    return result[0].insertId;
  }
}

export async function getOverallProgress(userId: number) {
  const db = await getDb();
  if (!db) return { total: 0, completed: 0, percentage: 0 };
  
  const totalSections = await db.select({ count: sql<number>`count(*)` }).from(handbookSections);
  const completedSections = await db
    .select({ count: sql<number>`count(*)` })
    .from(userProgress)
    .where(and(eq(userProgress.userId, userId), eq(userProgress.completed, true)));
  
  const total = Number(totalSections[0]?.count ?? 0);
  const completed = Number(completedSections[0]?.count ?? 0);
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  
  return { total, completed, percentage };
}

// ============================================================================
// ANALYTICS OPERATIONS
// ============================================================================

export async function trackAnalyticsEvent(event: InsertAnalyticsEvent) {
  const db = await getDb();
  if (!db) return;
  
  await db.insert(analyticsEvents).values(event);
}

export async function getSectionViewCounts() {
  const db = await getDb();
  if (!db) return [];
  
  return await db
    .select({
      sectionId: analyticsEvents.sectionId,
      viewCount: sql<number>`count(*)`,
    })
    .from(analyticsEvents)
    .where(eq(analyticsEvents.eventType, "section_view"))
    .groupBy(analyticsEvents.sectionId);
}

export async function getUserEngagementStats() {
  const db = await getDb();
  if (!db) return [];
  
  return await db
    .select({
      userId: analyticsEvents.userId,
      eventCount: sql<number>`count(*)`,
      lastActivity: sql<Date>`max(${analyticsEvents.createdAt})`,
    })
    .from(analyticsEvents)
    .groupBy(analyticsEvents.userId)
    .orderBy(desc(sql`max(${analyticsEvents.createdAt})`));
}

export async function getCompletionRates() {
  const db = await getDb();
  if (!db) return [];
  
  return await db
    .select({
      sectionId: userProgress.sectionId,
      totalUsers: sql<number>`count(distinct ${userProgress.userId})`,
      completedUsers: sql<number>`sum(case when ${userProgress.completed} = true then 1 else 0 end)`,
    })
    .from(userProgress)
    .groupBy(userProgress.sectionId);
}

export async function getRecentActivity(limit: number = 50) {
  const db = await getDb();
  if (!db) return [];
  
  return await db
    .select()
    .from(analyticsEvents)
    .orderBy(desc(analyticsEvents.createdAt))
    .limit(limit);
}

// Invitation Management
import { invitations } from "../drizzle/schema";
import { nanoid } from "nanoid";

export async function createInvitation(data: {
  email: string;
  invitedBy: number;
  expiresInDays?: number;
}): Promise<{ id: number; token: string }> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const token = nanoid(32);
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + (data.expiresInDays ?? 7));

  const result = await db.insert(invitations).values({
    email: data.email,
    invitationToken: token,
    invitedBy: data.invitedBy,
    expiresAt,
    status: "pending",
  });

  return {
    id: Number(result[0].insertId),
    token,
  };
}

export async function getInvitationByToken(token: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(invitations)
    .where(eq(invitations.invitationToken, token))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getAllInvitations() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(invitations).orderBy(desc(invitations.createdAt));
}

export async function acceptInvitation(token: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db
    .update(invitations)
    .set({
      status: "accepted",
      acceptedAt: new Date(),
    })
    .where(eq(invitations.invitationToken, token));
}

export async function deleteInvitation(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(invitations).where(eq(invitations.id, id));
}

export async function getInvitationStats() {
  const db = await getDb();
  if (!db) return { total: 0, pending: 0, accepted: 0, expired: 0 };

  const allInvitations = await db.select().from(invitations);
  const now = new Date();

  return {
    total: allInvitations.length,
    pending: allInvitations.filter(i => i.status === "pending" && new Date(i.expiresAt) > now).length,
    accepted: allInvitations.filter(i => i.status === "accepted").length,
    expired: allInvitations.filter(i => i.status === "pending" && new Date(i.expiresAt) <= now).length,
  };
}
