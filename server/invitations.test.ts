import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(role: "admin" | "user" = "user"): TrpcContext {
  const user: AuthenticatedUser = {
    id: role === "admin" ? 1 : 2,
    openId: role === "admin" ? "admin-user" : "regular-user",
    email: role === "admin" ? "admin@ezyhelpers.com" : "user@ezyhelpers.com",
    name: role === "admin" ? "Admin User" : "Regular User",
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
      headers: { host: "onboarding.ezyhelpers.com" },
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("Invitation System", () => {
  describe("Admin Operations", () => {
    it("should allow admins to create invitations", async () => {
      const ctx = createAuthContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.invitations.create({
        email: "newuser@ezyhelpers.com",
        expiresInDays: 7,
      });

      expect(result.success).toBe(true);
      expect(result.invitationUrl).toContain("/invite/");
      expect(result.token).toBeDefined();
      expect(result.token.length).toBeGreaterThan(0);
    });

    it("should deny non-admins from creating invitations", async () => {
      const ctx = createAuthContext("user");
      const caller = appRouter.createCaller(ctx);

      await expect(
        caller.invitations.create({
          email: "newuser@ezyhelpers.com",
          expiresInDays: 7,
        })
      ).rejects.toThrow("Admin access required");
    });

    it("should allow admins to view all invitations", async () => {
      const ctx = createAuthContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.invitations.getAll();
      expect(Array.isArray(result)).toBe(true);
    });

    it("should allow admins to view invitation stats", async () => {
      const ctx = createAuthContext("admin");
      const caller = appRouter.createCaller(ctx);

      const stats = await caller.invitations.getStats();
      expect(stats).toHaveProperty("total");
      expect(stats).toHaveProperty("pending");
      expect(stats).toHaveProperty("accepted");
      expect(stats).toHaveProperty("expired");
    });

    it("should allow admins to delete invitations", async () => {
      const ctx = createAuthContext("admin");
      const caller = appRouter.createCaller(ctx);

      // Create an invitation first
      const created = await caller.invitations.create({
        email: "test@ezyhelpers.com",
        expiresInDays: 7,
      });

      // Get the invitation ID
      const allInvitations = await caller.invitations.getAll();
      const invitation = allInvitations.find(inv => inv.invitationToken === created.token);
      expect(invitation).toBeDefined();

      // Delete it
      const result = await caller.invitations.delete({ id: invitation!.id });
      expect(result.success).toBe(true);
    });
  });

  describe("Public Operations", () => {
    it("should allow anyone to view invitation by token", async () => {
      const adminCtx = createAuthContext("admin");
      const adminCaller = appRouter.createCaller(adminCtx);

      // Create invitation as admin
      const created = await adminCaller.invitations.create({
        email: "public@ezyhelpers.com",
        expiresInDays: 7,
      });

      // View as public (no auth)
      const publicCtx: TrpcContext = {
        user: undefined,
        req: {
          protocol: "https",
          headers: { host: "onboarding.ezyhelpers.com" },
        } as TrpcContext["req"],
        res: {} as TrpcContext["res"],
      };
      const publicCaller = appRouter.createCaller(publicCtx);

      const invitation = await publicCaller.invitations.getByToken({ token: created.token });
      expect(invitation.email).toBe("public@ezyhelpers.com");
      expect(invitation.status).toBe("pending");
    });

    it("should reject invalid invitation tokens", async () => {
      const publicCtx: TrpcContext = {
        user: undefined,
        req: {
          protocol: "https",
          headers: { host: "onboarding.ezyhelpers.com" },
        } as TrpcContext["req"],
        res: {} as TrpcContext["res"],
      };
      const publicCaller = appRouter.createCaller(publicCtx);

      await expect(
        publicCaller.invitations.getByToken({ token: "invalid-token-12345" })
      ).rejects.toThrow("Invitation not found");
    });

    it("should allow accepting valid invitations", async () => {
      const adminCtx = createAuthContext("admin");
      const adminCaller = appRouter.createCaller(adminCtx);

      // Create invitation as admin
      const created = await adminCaller.invitations.create({
        email: "accept@ezyhelpers.com",
        expiresInDays: 7,
      });

      // Accept as public
      const publicCtx: TrpcContext = {
        user: undefined,
        req: {
          protocol: "https",
          headers: { host: "onboarding.ezyhelpers.com" },
        } as TrpcContext["req"],
        res: {} as TrpcContext["res"],
      };
      const publicCaller = appRouter.createCaller(publicCtx);

      const result = await publicCaller.invitations.accept({ token: created.token });
      expect(result.success).toBe(true);
      expect(result.email).toBe("accept@ezyhelpers.com");
    });

    it("should reject accepting already accepted invitations", async () => {
      const adminCtx = createAuthContext("admin");
      const adminCaller = appRouter.createCaller(adminCtx);

      // Create and accept invitation
      const created = await adminCaller.invitations.create({
        email: "duplicate@ezyhelpers.com",
        expiresInDays: 7,
      });

      const publicCtx: TrpcContext = {
        user: undefined,
        req: {
          protocol: "https",
          headers: { host: "onboarding.ezyhelpers.com" },
        } as TrpcContext["req"],
        res: {} as TrpcContext["res"],
      };
      const publicCaller = appRouter.createCaller(publicCtx);

      // First acceptance
      await publicCaller.invitations.accept({ token: created.token });

      // Second acceptance should fail
      await expect(
        publicCaller.invitations.accept({ token: created.token })
      ).rejects.toThrow("Invitation already accepted");
    });
  });

  describe("Email Validation", () => {
    it("should reject invalid email addresses", async () => {
      const ctx = createAuthContext("admin");
      const caller = appRouter.createCaller(ctx);

      await expect(
        caller.invitations.create({
          email: "invalid-email",
          expiresInDays: 7,
        })
      ).rejects.toThrow();
    });

    it("should accept valid email addresses", async () => {
      const ctx = createAuthContext("admin");
      const caller = appRouter.createCaller(ctx);

      const result = await caller.invitations.create({
        email: "valid.email+test@ezyhelpers.com",
        expiresInDays: 7,
      });

      expect(result.success).toBe(true);
    });
  });
});
