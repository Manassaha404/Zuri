import { FastMCP, UserError } from "fastmcp";
import { z } from "zod";
import LinkService from "../../../links";

const linkService = new LinkService();

// Extract authenticated user ID from FastMCP session context
function requireUserId(context: any): string {
  const userId = context?.session?.userId;
  if (!userId) {
    throw new UserError(
      "Unauthorized: This tool requires an authenticated user session.",
    );
  }
  return userId;
}

export const linkTools = [
  {
    name: "links_get_workspace",
    description:
      "Retrieve the full link management workspace: all saved links with hydrated tags, collections (folders), tags, and summary counts.",
    parameters: z.object({}),
    execute: async (_args: {}, context: any) => {
      const userId = requireUserId(context);
      try {
        const result = await linkService.getWorkspace(userId);
        return JSON.stringify(result, null, 2);
      } catch (error: any) {
        throw new UserError(error.message || "Failed to load links workspace");
      }
    },
  },

  {
    name: "links_list_links",
    description:
      "Search and filter saved links by title, URL, domain, tag, personal note, collection, or favorite status.",
    parameters: z.object({
      search: z
        .string()
        .optional()
        .describe(
          "Search query matching title, URL, domain, description, tag, or personal note",
        ),
      collectionId: z
        .string()
        .uuid()
        .optional()
        .describe("Filter by collection ID"),
      tagId: z.string().uuid().optional().describe("Filter by tag ID"),
      tagName: z.string().optional().describe("Filter by tag name"),
      favoritesOnly: z
        .boolean()
        .optional()
        .describe("Only return favorited links"),
    }),
    execute: async (
      args: {
        search?: string;
        collectionId?: string;
        tagId?: string;
        tagName?: string;
        favoritesOnly?: boolean;
      },
      context: any,
    ) => {
      const userId = requireUserId(context);
      try {
        const result = await linkService.listLinks(userId, args);
        return JSON.stringify(result, null, 2);
      } catch (error: any) {
        throw new UserError(error.message || "Failed to list links");
      }
    },
  },

  {
    name: "links_get_link_by_id",
    description: "Retrieve a single saved link by linkId.",
    parameters: z.object({
      linkId: z.string().uuid().describe("Unique identifier of the saved link"),
    }),
    execute: async (args: { linkId: string }, context: any) => {
      const userId = requireUserId(context);
      try {
        const result = await linkService.getLinkById(args.linkId, userId);
        return JSON.stringify(result, null, 2);
      } catch (error: any) {
        throw new UserError(error.message || "Failed to get link");
      }
    },
  },

  {
    name: "links_fetch_metadata",
    description:
      "Auto-fetch title, description, favicon, and preview image for a URL without saving it.",
    parameters: z.object({
      url: z.string().trim().min(1).describe("Web URL to inspect"),
    }),
    execute: async (args: { url: string }, context: any) => {
      requireUserId(context);
      try {
        const result = await linkService.fetchMetadata(args.url);
        return JSON.stringify(result, null, 2);
      } catch (error: any) {
        throw new UserError(error.message || "Failed to fetch URL metadata");
      }
    },
  },

  {
    name: "links_check_duplicate",
    description:
      "Check if a URL is already saved, ignoring tracking parameters such as utm_source, fbclid, and gclid.",
    parameters: z.object({
      url: z.string().trim().min(1).describe("Web URL to check for duplicates"),
    }),
    execute: async (args: { url: string }, context: any) => {
      const userId = requireUserId(context);
      try {
        const result = await linkService.checkDuplicate(userId, args.url);
        return JSON.stringify(result, null, 2);
      } catch (error: any) {
        throw new UserError(error.message || "Failed to check duplicate URL");
      }
    },
  },

  {
    name: "links_create_link",
    description:
      "Save a new URL with automatic duplicate detection (ignoring tracking params) and metadata auto-fetch (title, description, favicon, preview image). Any manually supplied field overrides the fetched value.",
    parameters: z.object({
      url: z.string().trim().min(1).describe("URL to save"),
      title: z
        .string()
        .trim()
        .max(300)
        .optional()
        .describe("Optional manual title override"),
      description: z
        .string()
        .trim()
        .max(600)
        .nullable()
        .optional()
        .describe("Optional manual description override"),
      faviconUrl: z
        .string()
        .trim()
        .nullable()
        .optional()
        .describe("Optional manual favicon URL override"),
      previewImageUrl: z
        .string()
        .trim()
        .nullable()
        .optional()
        .describe("Optional manual preview image URL override"),
      note: z
        .string()
        .max(4000)
        .nullable()
        .optional()
        .describe("Personal note on the link"),
      collectionId: z
        .string()
        .uuid()
        .nullable()
        .optional()
        .describe("Optional collection (folder) ID"),
      tags: z
        .array(z.string().trim().min(1))
        .optional()
        .describe("Tag names to attach (auto-created if missing)"),
      isFavorite: z.boolean().optional().describe("Mark as favorite"),
      autoFetch: z
        .boolean()
        .optional()
        .describe("Auto-fetch metadata when omitted (default true)"),
    }),
    execute: async (args: any, context: any) => {
      const userId = requireUserId(context);
      try {
        const result = await linkService.createLink(userId, args);
        return JSON.stringify(result, null, 2);
      } catch (error: any) {
        throw new UserError(error.message || "Failed to save link");
      }
    },
  },

  {
    name: "links_update_link",
    description:
      "Update a saved link's URL, manual metadata overrides, personal note, collection, tags, or favorite flag.",
    parameters: z.object({
      linkId: z.string().uuid().describe("Unique identifier of the saved link"),
      url: z.string().trim().min(1).optional().describe("Updated URL"),
      title: z
        .string()
        .trim()
        .min(1)
        .max(300)
        .optional()
        .describe("Updated title"),
      description: z
        .string()
        .trim()
        .max(600)
        .nullable()
        .optional()
        .describe("Updated description or null to clear"),
      faviconUrl: z
        .string()
        .trim()
        .nullable()
        .optional()
        .describe("Updated favicon URL or null to clear"),
      previewImageUrl: z
        .string()
        .trim()
        .nullable()
        .optional()
        .describe("Updated preview image URL or null to clear"),
      note: z
        .string()
        .max(4000)
        .nullable()
        .optional()
        .describe("Updated personal note or null to clear"),
      collectionId: z
        .string()
        .uuid()
        .nullable()
        .optional()
        .describe("Target collection ID or null to unassign"),
      tags: z
        .array(z.string().trim().min(1))
        .optional()
        .describe("Replace all tags with this list of tag names"),
      isFavorite: z.boolean().optional().describe("Favorite state"),
    }),
    execute: async (args: any, context: any) => {
      const userId = requireUserId(context);
      try {
        const result = await linkService.updateLink(userId, args);
        return JSON.stringify(result, null, 2);
      } catch (error: any) {
        throw new UserError(error.message || "Failed to update link");
      }
    },
  },

  {
    name: "links_refresh_metadata",
    description:
      "Re-fetch title, description, favicon, and preview image for an existing saved link.",
    parameters: z.object({
      linkId: z.string().uuid().describe("Unique identifier of the saved link"),
    }),
    execute: async (args: { linkId: string }, context: any) => {
      const userId = requireUserId(context);
      try {
        const result = await linkService.refreshMetadata(args.linkId, userId);
        return JSON.stringify(result, null, 2);
      } catch (error: any) {
        throw new UserError(error.message || "Failed to refresh link metadata");
      }
    },
  },

  {
    name: "links_toggle_favorite",
    description: "Toggle the favorite status on a saved link.",
    parameters: z.object({
      linkId: z.string().uuid().describe("Unique identifier of the saved link"),
    }),
    execute: async (args: { linkId: string }, context: any) => {
      const userId = requireUserId(context);
      try {
        const result = await linkService.toggleFavorite(args.linkId, userId);
        return JSON.stringify(result, null, 2);
      } catch (error: any) {
        throw new UserError(error.message || "Failed to toggle favorite");
      }
    },
  },

  {
    name: "links_delete_link",
    description: "Permanently delete a saved link by linkId.",
    parameters: z.object({
      linkId: z.string().uuid().describe("Unique identifier of the saved link"),
    }),
    execute: async (args: { linkId: string }, context: any) => {
      const userId = requireUserId(context);
      try {
        const result = await linkService.deleteLink(args.linkId, userId);
        return JSON.stringify(result);
      } catch (error: any) {
        throw new UserError(error.message || "Failed to delete link");
      }
    },
  },

  {
    name: "links_list_collections",
    description:
      "List all link collections (folders) for the authenticated user.",
    parameters: z.object({}),
    execute: async (_args: {}, context: any) => {
      const userId = requireUserId(context);
      try {
        const result = await linkService.listCollections(userId);
        return JSON.stringify(result, null, 2);
      } catch (error: any) {
        throw new UserError(error.message || "Failed to list collections");
      }
    },
  },

  {
    name: "links_create_collection",
    description: "Create a new collection (folder) for organizing saved links.",
    parameters: z.object({
      name: z.string().trim().min(1).max(100).describe("Collection name"),
      description: z
        .string()
        .trim()
        .max(300)
        .nullable()
        .optional()
        .describe("Optional description"),
      color: z
        .string()
        .optional()
        .describe("Optional hex color (default '#3b82f6')"),
      icon: z
        .string()
        .optional()
        .describe("Optional icon identifier (default 'folder')"),
    }),
    execute: async (args: any, context: any) => {
      const userId = requireUserId(context);
      try {
        const result = await linkService.createCollection(userId, args);
        return JSON.stringify(result, null, 2);
      } catch (error: any) {
        throw new UserError(error.message || "Failed to create collection");
      }
    },
  },

  {
    name: "links_update_collection",
    description: "Rename or update a link collection (folder).",
    parameters: z.object({
      collectionId: z.string().uuid().describe("Collection ID"),
      name: z
        .string()
        .trim()
        .min(1)
        .max(100)
        .optional()
        .describe("Updated name"),
      description: z
        .string()
        .trim()
        .max(300)
        .nullable()
        .optional()
        .describe("Updated description or null"),
      color: z.string().optional().describe("Updated hex color"),
      icon: z.string().optional().describe("Updated icon identifier"),
    }),
    execute: async (args: any, context: any) => {
      const userId = requireUserId(context);
      try {
        const result = await linkService.updateCollection(userId, args);
        return JSON.stringify(result, null, 2);
      } catch (error: any) {
        throw new UserError(error.message || "Failed to update collection");
      }
    },
  },

  {
    name: "links_delete_collection",
    description:
      "Delete a link collection (folder). Saved links inside are kept and become uncategorized.",
    parameters: z.object({
      collectionId: z.string().uuid().describe("Collection ID"),
    }),
    execute: async (args: { collectionId: string }, context: any) => {
      const userId = requireUserId(context);
      try {
        const result = await linkService.deleteCollection(
          args.collectionId,
          userId,
        );
        return JSON.stringify(result);
      } catch (error: any) {
        throw new UserError(error.message || "Failed to delete collection");
      }
    },
  },

  {
    name: "links_list_tags",
    description: "List all link tags for the authenticated user.",
    parameters: z.object({}),
    execute: async (_args: {}, context: any) => {
      const userId = requireUserId(context);
      try {
        const result = await linkService.listTags(userId);
        return JSON.stringify(result, null, 2);
      } catch (error: any) {
        throw new UserError(error.message || "Failed to list tags");
      }
    },
  },

  {
    name: "links_create_tag",
    description: "Create a new reusable tag for saved links.",
    parameters: z.object({
      name: z
        .string()
        .trim()
        .min(1)
        .max(60)
        .describe("Tag name (normalized lowercase)"),
      color: z.string().optional().describe("Optional hex color"),
    }),
    execute: async (args: { name: string; color?: string }, context: any) => {
      const userId = requireUserId(context);
      try {
        const result = await linkService.createTag(userId, args);
        return JSON.stringify(result, null, 2);
      } catch (error: any) {
        throw new UserError(error.message || "Failed to create tag");
      }
    },
  },

  {
    name: "links_update_tag",
    description: "Rename or recolor a link tag.",
    parameters: z.object({
      tagId: z.string().uuid().describe("Tag ID"),
      name: z
        .string()
        .trim()
        .min(1)
        .max(60)
        .optional()
        .describe("Updated tag name"),
      color: z.string().optional().describe("Updated hex color"),
    }),
    execute: async (args: any, context: any) => {
      const userId = requireUserId(context);
      try {
        const result = await linkService.updateTag(userId, args);
        return JSON.stringify(result, null, 2);
      } catch (error: any) {
        throw new UserError(error.message || "Failed to update tag");
      }
    },
  },

  {
    name: "links_delete_tag",
    description: "Delete a link tag and remove it from any associated links.",
    parameters: z.object({
      tagId: z.string().uuid().describe("Tag ID"),
    }),
    execute: async (args: { tagId: string }, context: any) => {
      const userId = requireUserId(context);
      try {
        const result = await linkService.deleteTag(args.tagId, userId);
        return JSON.stringify(result);
      } catch (error: any) {
        throw new UserError(error.message || "Failed to delete tag");
      }
    },
  },
];

export function registerLinkTools(server: FastMCP<any>) {
  for (const tool of linkTools) {
    server.addTool(tool as any);
  }
}
