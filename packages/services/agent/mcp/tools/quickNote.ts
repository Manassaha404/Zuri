import { FastMCP, UserError } from "fastmcp";
import { z } from "zod";
import QuickNoteService from "../../../quick-notes";

const quickNoteService = new QuickNoteService();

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

export const quickNoteTools = [
  {
    name: "quick_notes_get_vault_status",
    description:
      "Retrieve safe metadata status for the user's end-to-end encrypted Quick Notes vault (never returns wrapped keys, salts, passwords, or recovery keys).",
    parameters: z.object({}),
    execute: async (_args: {}, context: any) => {
      const userId = requireUserId(context);
      try {
        const vault = await quickNoteService.getVault(userId);
        if (!vault) {
          return JSON.stringify({ exists: false }, null, 2);
        }
        return JSON.stringify(
          {
            exists: true,
            version: vault.version,
            kdfIterations: vault.kdfIterations,
            createdAt: vault.createdAt,
            updatedAt: vault.updatedAt,
          },
          null,
          2,
        );
      } catch (error: any) {
        throw new UserError(
          error.message || "Failed to get quick notes vault status",
        );
      }
    },
  },

  {
    name: "quick_notes_list_notes",
    description:
      "List all end-to-end encrypted Quick Note ciphertext envelopes for the authenticated user.",
    parameters: z.object({}),
    execute: async (_args: {}, context: any) => {
      const userId = requireUserId(context);
      try {
        const result = await quickNoteService.listNotes(userId);
        return JSON.stringify(result, null, 2);
      } catch (error: any) {
        throw new UserError(error.message || "Failed to list quick notes");
      }
    },
  },

  {
    name: "quick_notes_get_note_by_id",
    description:
      "Retrieve a single end-to-end encrypted Quick Note ciphertext envelope by noteId.",
    parameters: z.object({
      noteId: z
        .string()
        .uuid()
        .describe("Unique identifier of the encrypted quick note"),
    }),
    execute: async (args: { noteId: string }, context: any) => {
      const userId = requireUserId(context);
      try {
        const result = await quickNoteService.getNoteById(args.noteId, userId);
        return JSON.stringify(result, null, 2);
      } catch (error: any) {
        throw new UserError(error.message || "Failed to get quick note");
      }
    },
  },

  {
    name: "quick_notes_create_note",
    description:
      "Store a new client-encrypted Quick Note envelope (AES-256-GCM base64 ciphertext fields with fresh IVs). Never pass plaintext.",
    parameters: z.object({
      encryptedTitle: z
        .string()
        .min(1)
        .describe("Base64 AES-256-GCM encrypted title ciphertext"),
      titleIv: z
        .string()
        .min(1)
        .describe("Fresh base64 initialization vector for the encrypted title"),
      encryptedContent: z
        .string()
        .min(1)
        .describe("Base64 AES-256-GCM encrypted content ciphertext"),
      contentIv: z
        .string()
        .min(1)
        .describe(
          "Fresh base64 initialization vector for the encrypted content",
        ),
      encryptedTags: z
        .string()
        .min(1)
        .describe("Base64 AES-256-GCM encrypted tags ciphertext"),
      tagsIv: z
        .string()
        .min(1)
        .describe("Fresh base64 initialization vector for the encrypted tags"),
      keyVersion: z
        .number()
        .int()
        .positive()
        .optional()
        .describe("Optional vault key version used to encrypt the envelope"),
    }),
    execute: async (
      args: {
        encryptedTitle: string;
        titleIv: string;
        encryptedContent: string;
        contentIv: string;
        encryptedTags: string;
        tagsIv: string;
        keyVersion?: number;
      },
      context: any,
    ) => {
      const userId = requireUserId(context);
      try {
        const result = await quickNoteService.createNote(userId, args);
        return JSON.stringify(result, null, 2);
      } catch (error: any) {
        throw new UserError(error.message || "Failed to create quick note");
      }
    },
  },

  {
    name: "quick_notes_update_note",
    description:
      "Update an existing client-encrypted Quick Note envelope by noteId. Must provide fresh IVs for every field (server rejects reused IVs). Never pass plaintext.",
    parameters: z.object({
      noteId: z
        .string()
        .uuid()
        .describe("Unique identifier of the encrypted quick note to update"),
      encryptedTitle: z
        .string()
        .min(1)
        .describe("Base64 AES-256-GCM encrypted title ciphertext"),
      titleIv: z
        .string()
        .min(1)
        .describe(
          "Fresh base64 initialization vector for the encrypted title (must not reuse previous IV)",
        ),
      encryptedContent: z
        .string()
        .min(1)
        .describe("Base64 AES-256-GCM encrypted content ciphertext"),
      contentIv: z
        .string()
        .min(1)
        .describe(
          "Fresh base64 initialization vector for the encrypted content (must not reuse previous IV)",
        ),
      encryptedTags: z
        .string()
        .min(1)
        .describe("Base64 AES-256-GCM encrypted tags ciphertext"),
      tagsIv: z
        .string()
        .min(1)
        .describe(
          "Fresh base64 initialization vector for the encrypted tags (must not reuse previous IV)",
        ),
      keyVersion: z
        .number()
        .int()
        .positive()
        .optional()
        .describe("Optional vault key version used to encrypt the envelope"),
    }),
    execute: async (
      args: {
        noteId: string;
        encryptedTitle: string;
        titleIv: string;
        encryptedContent: string;
        contentIv: string;
        encryptedTags: string;
        tagsIv: string;
        keyVersion?: number;
      },
      context: any,
    ) => {
      const userId = requireUserId(context);
      try {
        const result = await quickNoteService.updateNote(userId, args);
        return JSON.stringify(result, null, 2);
      } catch (error: any) {
        throw new UserError(error.message || "Failed to update quick note");
      }
    },
  },

  {
    name: "quick_notes_delete_note",
    description: "Permanently delete an encrypted Quick Note by noteId.",
    parameters: z.object({
      noteId: z
        .string()
        .uuid()
        .describe("Unique identifier of the encrypted quick note to delete"),
    }),
    execute: async (args: { noteId: string }, context: any) => {
      const userId = requireUserId(context);
      try {
        const result = await quickNoteService.deleteNote(args.noteId, userId);
        return JSON.stringify(result);
      } catch (error: any) {
        throw new UserError(error.message || "Failed to delete quick note");
      }
    },
  },
];

export function registerQuickNoteTools(server: FastMCP<any>) {
  for (const tool of quickNoteTools) {
    server.addTool(tool as any);
  }
}
