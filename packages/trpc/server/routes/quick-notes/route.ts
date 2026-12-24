import { router, protectedProcedure } from "../../trpc";
import { handleRouteError } from "../../utils/error";
import { quickNoteService } from "../../services";
import {
  setupVaultDto,
  updatePasswordWrapDto,
  createQuickNoteDto,
  updateQuickNoteDto,
  quickNoteIdDto,
} from "./model";

export const quickNotesRouter = router({
  getVault: protectedProcedure.query(async ({ ctx }) => {
    try {
      return await quickNoteService.getVault(ctx.user.id);
    } catch (error) {
      return handleRouteError(error);
    }
  }),

  setupVault: protectedProcedure
    .input(setupVaultDto)
    .mutation(async ({ ctx, input }) => {
      try {
        return await quickNoteService.setupVault(ctx.user.id, input);
      } catch (error) {
        return handleRouteError(error);
      }
    }),

  updatePasswordWrap: protectedProcedure
    .input(updatePasswordWrapDto)
    .mutation(async ({ ctx, input }) => {
      try {
        return await quickNoteService.updatePasswordWrap(ctx.user.id, input);
      } catch (error) {
        return handleRouteError(error);
      }
    }),

  resetVault: protectedProcedure.mutation(async ({ ctx }) => {
    try {
      return await quickNoteService.resetVault(ctx.user.id);
    } catch (error) {
      return handleRouteError(error);
    }
  }),

  listNotes: protectedProcedure.query(async ({ ctx }) => {
    try {
      return await quickNoteService.listNotes(ctx.user.id);
    } catch (error) {
      return handleRouteError(error);
    }
  }),

  getNoteById: protectedProcedure
    .input(quickNoteIdDto)
    .query(async ({ ctx, input }) => {
      try {
        return await quickNoteService.getNoteById(input.noteId, ctx.user.id);
      } catch (error) {
        return handleRouteError(error);
      }
    }),

  createNote: protectedProcedure
    .input(createQuickNoteDto)
    .mutation(async ({ ctx, input }) => {
      try {
        return await quickNoteService.createNote(ctx.user.id, input);
      } catch (error) {
        return handleRouteError(error);
      }
    }),

  updateNote: protectedProcedure
    .input(updateQuickNoteDto)
    .mutation(async ({ ctx, input }) => {
      try {
        return await quickNoteService.updateNote(ctx.user.id, input);
      } catch (error) {
        return handleRouteError(error);
      }
    }),

  deleteNote: protectedProcedure
    .input(quickNoteIdDto)
    .mutation(async ({ ctx, input }) => {
      try {
        return await quickNoteService.deleteNote(input.noteId, ctx.user.id);
      } catch (error) {
        return handleRouteError(error);
      }
    }),
});
