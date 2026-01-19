import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import * as db from "./db";

// Admin-only procedure
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== 'admin') {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Admin access required' });
  }
  return next({ ctx });
});

export const appRouter = router({
  system: systemRouter,
  
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  handbook: router({
    // Get all sections (public for now, will add auth later)
    getAllSections: protectedProcedure.query(async () => {
      return await db.getAllHandbookSections();
    }),

    // Get a single section by slug
    getSectionBySlug: protectedProcedure
      .input(z.object({ slug: z.string() }))
      .query(async ({ input, ctx }) => {
        const section = await db.getHandbookSectionBySlug(input.slug);
        
        if (!section) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Section not found' });
        }

        // Track analytics event
        await db.trackAnalyticsEvent({
          userId: ctx.user.id,
          sectionId: section.id,
          eventType: 'section_view',
          metadata: JSON.stringify({ slug: input.slug }),
        });

        // Update last viewed timestamp
        const existingProgress = await db.getSectionProgress(ctx.user.id, section.id);
        if (existingProgress) {
          await db.upsertUserProgress({
            userId: ctx.user.id,
            sectionId: section.id,
            completed: existingProgress.completed,
            timeSpentSeconds: existingProgress.timeSpentSeconds,
          });
        } else {
          await db.upsertUserProgress({
            userId: ctx.user.id,
            sectionId: section.id,
            completed: false,
            timeSpentSeconds: 0,
          });
        }

        return section;
      }),

    // Admin: Create new section
    createSection: adminProcedure
      .input(z.object({
        slug: z.string(),
        title: z.string(),
        description: z.string().optional(),
        content: z.string(),
        orderIndex: z.number(),
        icon: z.string().optional(),
        estimatedReadTime: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        return await db.createHandbookSection(input);
      }),

    // Admin: Update section
    updateSection: adminProcedure
      .input(z.object({
        id: z.number(),
        updates: z.object({
          title: z.string().optional(),
          description: z.string().optional(),
          content: z.string().optional(),
          orderIndex: z.number().optional(),
          icon: z.string().optional(),
          estimatedReadTime: z.number().optional(),
        }),
      }))
      .mutation(async ({ input }) => {
        await db.updateHandbookSection(input.id, input.updates);
        return { success: true };
      }),
  }),

  progress: router({
    // Get user's overall progress
    getOverallProgress: protectedProcedure.query(async ({ ctx }) => {
      return await db.getOverallProgress(ctx.user.id);
    }),

    // Get user's progress for all sections
    getUserProgress: protectedProcedure.query(async ({ ctx }) => {
      return await db.getUserProgress(ctx.user.id);
    }),

    // Mark section as complete/incomplete
    markSectionComplete: protectedProcedure
      .input(z.object({
        sectionId: z.number(),
        completed: z.boolean(),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.upsertUserProgress({
          userId: ctx.user.id,
          sectionId: input.sectionId,
          completed: input.completed,
        });

        // Track analytics event
        if (input.completed) {
          await db.trackAnalyticsEvent({
            userId: ctx.user.id,
            sectionId: input.sectionId,
            eventType: 'section_complete',
          });
        }

        return { success: true };
      }),

    // Update time spent on section
    updateTimeSpent: protectedProcedure
      .input(z.object({
        sectionId: z.number(),
        secondsSpent: z.number(),
      }))
      .mutation(async ({ input, ctx }) => {
        const existing = await db.getSectionProgress(ctx.user.id, input.sectionId);
        const currentTime = existing?.timeSpentSeconds ?? 0;
        
        await db.upsertUserProgress({
          userId: ctx.user.id,
          sectionId: input.sectionId,
          completed: existing?.completed ?? false,
          timeSpentSeconds: currentTime + input.secondsSpent,
        });

        return { success: true };
      }),
  }),

  analytics: router({
    // Admin: Get section view counts
    getSectionViews: adminProcedure.query(async () => {
      return await db.getSectionViewCounts();
    }),

    // Admin: Get user engagement stats
    getUserEngagement: adminProcedure.query(async () => {
      return await db.getUserEngagementStats();
    }),

    // Admin: Get completion rates
    getCompletionRates: adminProcedure.query(async () => {
      const rates = await db.getCompletionRates();
      const sections = await db.getAllHandbookSections();
      
      return rates.map(rate => {
        const section = sections.find(s => s.id === rate.sectionId);
        const completionPercentage = rate.totalUsers > 0 
          ? Math.round((Number(rate.completedUsers) / Number(rate.totalUsers)) * 100)
          : 0;
        
        return {
          sectionId: rate.sectionId,
          sectionTitle: section?.title ?? 'Unknown',
          totalUsers: Number(rate.totalUsers),
          completedUsers: Number(rate.completedUsers),
          completionPercentage,
        };
      });
    }),

    // Admin: Get recent activity
    getRecentActivity: adminProcedure
      .input(z.object({ limit: z.number().optional().default(50) }))
      .query(async ({ input }) => {
        return await db.getRecentActivity(input.limit);
      }),
  }),

  admin: router({
    // Get all users
    getAllUsers: adminProcedure.query(async () => {
      return await db.getAllUsers();
    }),

    // Get user statistics
    getUserStats: adminProcedure.query(async () => {
      const users = await db.getAllUsers();
      const totalUsers = users.length;
      const adminUsers = users.filter(u => u.role === 'admin').length;
      const activeUsers = users.filter(u => {
        const daysSinceLastLogin = (Date.now() - new Date(u.lastSignedIn).getTime()) / (1000 * 60 * 60 * 24);
        return daysSinceLastLogin <= 7;
      }).length;

      return {
        totalUsers,
        adminUsers,
        regularUsers: totalUsers - adminUsers,
        activeUsers,
      };
    }),
  }),

  invitations: router({
    // Admin: Get all invitations
    getAll: adminProcedure.query(async () => {
      return await db.getAllInvitations();
    }),

    // Admin: Get invitation statistics
    getStats: adminProcedure.query(async () => {
      return await db.getInvitationStats();
    }),

    // Admin: Create new invitation
    create: adminProcedure
      .input(z.object({
        email: z.string().email(),
        expiresInDays: z.number().optional().default(7),
      }))
      .mutation(async ({ input, ctx }) => {
        const result = await db.createInvitation({
          email: input.email,
          invitedBy: ctx.user.id,
          expiresInDays: input.expiresInDays,
        });

        // TODO: Send invitation email here
        // For now, return the invitation link
        const invitationUrl = `${ctx.req.protocol}://${ctx.req.headers.host}/invite/${result.token}`;

        return {
          success: true,
          invitationUrl,
          token: result.token,
        };
      }),

    // Admin: Delete invitation
    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteInvitation(input.id);
        return { success: true };
      }),

    // Public: Get invitation details by token
    getByToken: publicProcedure
      .input(z.object({ token: z.string() }))
      .query(async ({ input }) => {
        const invitation = await db.getInvitationByToken(input.token);
        
        if (!invitation) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Invitation not found' });
        }

        // Check if expired
        if (new Date(invitation.expiresAt) < new Date()) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invitation has expired' });
        }

        // Check if already accepted
        if (invitation.status === 'accepted') {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invitation already accepted' });
        }

        return invitation;
      }),

    // Public: Accept invitation
    accept: publicProcedure
      .input(z.object({ token: z.string() }))
      .mutation(async ({ input }) => {
        const invitation = await db.getInvitationByToken(input.token);
        
        if (!invitation) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Invitation not found' });
        }

        // Check if expired
        if (new Date(invitation.expiresAt) < new Date()) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invitation has expired' });
        }

        // Check if already accepted
        if (invitation.status === 'accepted') {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invitation already accepted' });
        }

        await db.acceptInvitation(input.token);
        
        return { success: true, email: invitation.email };
      }),
  }),
});

export type AppRouter = typeof appRouter;
