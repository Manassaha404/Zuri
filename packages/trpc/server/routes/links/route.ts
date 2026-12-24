import { protectedProcedure, router } from "../../trpc";
import { handleRouteError } from "../../utils/error";
import { linkService } from "../../services";
import {
  collectionIdDto,
  createCollectionDto,
  createLinkDto,
  createTagDto,
  linkIdDto,
  linkUrlDto,
  listLinksDto,
  tagIdDto,
  updateCollectionDto,
  updateLinkDto,
  updateTagDto,
} from "./model";

export const linksRouter = router({
  getWorkspace: protectedProcedure.query(async ({ ctx }) => {
    try {
      return await linkService.getWorkspace(ctx.user.id);
    } catch (error) {
      return handleRouteError(error);
    }
  }),

  listLinks: protectedProcedure
    .input(listLinksDto)
    .query(async ({ ctx, input }) => {
      try {
        return await linkService.listLinks(ctx.user.id, input ?? {});
      } catch (error) {
        return handleRouteError(error);
      }
    }),

  getLinkById: protectedProcedure
    .input(linkIdDto)
    .query(async ({ ctx, input }) => {
      try {
        return await linkService.getLinkById(input.linkId, ctx.user.id);
      } catch (error) {
        return handleRouteError(error);
      }
    }),

  fetchMetadata: protectedProcedure
    .input(linkUrlDto)
    .mutation(async ({ input }) => {
      try {
        return await linkService.fetchMetadata(input.url);
      } catch (error) {
        return handleRouteError(error);
      }
    }),

  checkDuplicate: protectedProcedure
    .input(linkUrlDto)
    .query(async ({ ctx, input }) => {
      try {
        return await linkService.checkDuplicate(ctx.user.id, input.url);
      } catch (error) {
        return handleRouteError(error);
      }
    }),

  createLink: protectedProcedure
    .input(createLinkDto)
    .mutation(async ({ ctx, input }) => {
      try {
        return await linkService.createLink(ctx.user.id, input);
      } catch (error) {
        return handleRouteError(error);
      }
    }),

  updateLink: protectedProcedure
    .input(updateLinkDto)
    .mutation(async ({ ctx, input }) => {
      try {
        return await linkService.updateLink(ctx.user.id, input);
      } catch (error) {
        return handleRouteError(error);
      }
    }),

  refreshMetadata: protectedProcedure
    .input(linkIdDto)
    .mutation(async ({ ctx, input }) => {
      try {
        return await linkService.refreshMetadata(input.linkId, ctx.user.id);
      } catch (error) {
        return handleRouteError(error);
      }
    }),

  toggleFavorite: protectedProcedure
    .input(linkIdDto)
    .mutation(async ({ ctx, input }) => {
      try {
        return await linkService.toggleFavorite(input.linkId, ctx.user.id);
      } catch (error) {
        return handleRouteError(error);
      }
    }),

  deleteLink: protectedProcedure
    .input(linkIdDto)
    .mutation(async ({ ctx, input }) => {
      try {
        return await linkService.deleteLink(input.linkId, ctx.user.id);
      } catch (error) {
        return handleRouteError(error);
      }
    }),

  listCollections: protectedProcedure.query(async ({ ctx }) => {
    try {
      return await linkService.listCollections(ctx.user.id);
    } catch (error) {
      return handleRouteError(error);
    }
  }),

  createCollection: protectedProcedure
    .input(createCollectionDto)
    .mutation(async ({ ctx, input }) => {
      try {
        return await linkService.createCollection(ctx.user.id, input);
      } catch (error) {
        return handleRouteError(error);
      }
    }),

  updateCollection: protectedProcedure
    .input(updateCollectionDto)
    .mutation(async ({ ctx, input }) => {
      try {
        return await linkService.updateCollection(ctx.user.id, input);
      } catch (error) {
        return handleRouteError(error);
      }
    }),

  deleteCollection: protectedProcedure
    .input(collectionIdDto)
    .mutation(async ({ ctx, input }) => {
      try {
        return await linkService.deleteCollection(
          input.collectionId,
          ctx.user.id,
        );
      } catch (error) {
        return handleRouteError(error);
      }
    }),

  listTags: protectedProcedure.query(async ({ ctx }) => {
    try {
      return await linkService.listTags(ctx.user.id);
    } catch (error) {
      return handleRouteError(error);
    }
  }),

  createTag: protectedProcedure
    .input(createTagDto)
    .mutation(async ({ ctx, input }) => {
      try {
        return await linkService.createTag(ctx.user.id, input);
      } catch (error) {
        return handleRouteError(error);
      }
    }),

  updateTag: protectedProcedure
    .input(updateTagDto)
    .mutation(async ({ ctx, input }) => {
      try {
        return await linkService.updateTag(ctx.user.id, input);
      } catch (error) {
        return handleRouteError(error);
      }
    }),

  deleteTag: protectedProcedure
    .input(tagIdDto)
    .mutation(async ({ ctx, input }) => {
      try {
        return await linkService.deleteTag(input.tagId, ctx.user.id);
      } catch (error) {
        return handleRouteError(error);
      }
    }),
});
