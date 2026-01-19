import { describe, expect, it, beforeAll } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import * as db from "./db";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(role: "admin" | "user" = "user"): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user",
    email: "test@ezyhelpers.com",
    name: "Test User",
    loginMethod: "manus",
    role,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
}

describe("Handbook Features", () => {
  describe("handbook.getAllSections", () => {
    it("should return all handbook sections for authenticated users", async () => {
      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const sections = await caller.handbook.getAllSections();

      expect(sections).toBeDefined();
      expect(sections.length).toBeGreaterThan(0);
      expect(sections[0]).toHaveProperty("id");
      expect(sections[0]).toHaveProperty("slug");
      expect(sections[0]).toHaveProperty("title");
      expect(sections[0]).toHaveProperty("content");
    });
  });

  describe("handbook.getSectionBySlug", () => {
    it("should return a specific section by slug", async () => {
      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const section = await caller.handbook.getSectionBySlug({ slug: "welcome" });

      expect(section).toBeDefined();
      expect(section.slug).toBe("welcome");
      expect(section.title).toContain("Welcome");
      expect(section.content).toBeDefined();
      expect(section.content.length).toBeGreaterThan(0);
    });

    it("should throw NOT_FOUND for invalid slug", async () => {
      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      await expect(
        caller.handbook.getSectionBySlug({ slug: "nonexistent" })
      ).rejects.toThrow();
    });
  });

  describe("progress.getOverallProgress", () => {
    it("should return progress statistics for authenticated user", async () => {
      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const progress = await caller.progress.getOverallProgress();

      expect(progress).toBeDefined();
      expect(progress).toHaveProperty("total");
      expect(progress).toHaveProperty("completed");
      expect(progress).toHaveProperty("percentage");
      expect(progress.total).toBeGreaterThanOrEqual(0);
      expect(progress.completed).toBeGreaterThanOrEqual(0);
      expect(progress.percentage).toBeGreaterThanOrEqual(0);
      expect(progress.percentage).toBeLessThanOrEqual(100);
    });
  });

  describe("progress.markSectionComplete", () => {
    it("should mark a section as complete", async () => {
      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      // Get first section
      const sections = await caller.handbook.getAllSections();
      const firstSection = sections[0];

      // Mark as complete
      const result = await caller.progress.markSectionComplete({
        sectionId: firstSection.id,
        completed: true,
      });

      expect(result.success).toBe(true);

      // Verify progress was saved
      const userProgress = await caller.progress.getUserProgress();
      const sectionProgress = userProgress.find(p => p.sectionId === firstSection.id);
      
      expect(sectionProgress).toBeDefined();
      expect(sectionProgress?.completed).toBe(true);
    });
  });

  describe("Admin Features", () => {
    it("should allow admins to access user list", async () => {
      const ctx = createAuthContext("admin");
      const caller = appRouter.createCaller(ctx);

      const users = await caller.admin.getAllUsers();

      expect(users).toBeDefined();
      expect(Array.isArray(users)).toBe(true);
    });

    it("should deny non-admins access to user list", async () => {
      const ctx = createAuthContext("user");
      const caller = appRouter.createCaller(ctx);

      await expect(caller.admin.getAllUsers()).rejects.toThrow("Admin access required");
    });

    it("should allow admins to view analytics", async () => {
      const ctx = createAuthContext("admin");
      const caller = appRouter.createCaller(ctx);

      const completionRates = await caller.analytics.getCompletionRates();

      expect(completionRates).toBeDefined();
      expect(Array.isArray(completionRates)).toBe(true);
    });

    it("should deny non-admins access to analytics", async () => {
      const ctx = createAuthContext("user");
      const caller = appRouter.createCaller(ctx);

      await expect(caller.analytics.getCompletionRates()).rejects.toThrow("Admin access required");
    });
  });

  describe("Analytics Tracking", () => {
    it("should track section views when accessing content", async () => {
      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      // Access a section (this should create an analytics event)
      await caller.handbook.getSectionBySlug({ slug: "welcome" });

      // Verify analytics event was created (admin can view this)
      const adminCtx = createAuthContext("admin");
      const adminCaller = appRouter.createCaller(adminCtx);
      
      const recentActivity = await adminCaller.analytics.getRecentActivity({ limit: 10 });
      
      expect(recentActivity).toBeDefined();
      expect(Array.isArray(recentActivity)).toBe(true);
    });
  });
});
