// Quick Note Service - End-to-end encrypted vault and note storage
import db, { eq, and, desc } from "@repo/database";
import {
  quickNoteVaults,
  quickNotes,
  type QuickNoteVault,
  type QuickNote,
} from "@repo/database/models";
import { AppError } from "@repo/error";

export interface SetupVaultInput {
  version?: number;
  kdfIterations?: number;
  passwordSalt: string;
  passwordWrapIv: string;
  wrappedKeyByPassword: string;
  recoverySalt: string;
  recoveryWrapIv: string;
  wrappedKeyByRecovery: string;
}

export interface UpdatePasswordWrapInput {
  kdfIterations?: number;
  passwordSalt: string;
  passwordWrapIv: string;
  wrappedKeyByPassword: string;
  recoverySalt?: string;
  recoveryWrapIv?: string;
  wrappedKeyByRecovery?: string;
}

export interface CreateQuickNoteInput {
  encryptedTitle: string;
  titleIv: string;
  encryptedContent: string;
  contentIv: string;
  encryptedTags: string;
  tagsIv: string;
  keyVersion?: number;
}

export interface UpdateQuickNoteInput {
  noteId: string;
  encryptedTitle: string;
  titleIv: string;
  encryptedContent: string;
  contentIv: string;
  encryptedTags: string;
  tagsIv: string;
  keyVersion?: number;
}

export class QuickNoteService {
  // Get the user's vault metadata or null if not yet initialized
  async getVault(userId: string): Promise<QuickNoteVault | null> {
    const [vault] = await db
      .select()
      .from(quickNoteVaults)
      .where(eq(quickNoteVaults.userId, userId));

    return vault ?? null;
  }

  // Initialize a new encrypted vault for the user
  async setupVault(
    userId: string,
    input: SetupVaultInput,
  ): Promise<QuickNoteVault> {
    const existing = await this.getVault(userId);
    if (existing) {
      throw new AppError("CONFLICT", "Vault already exists for this user.");
    }

    const [created] = await db
      .insert(quickNoteVaults)
      .values({
        userId,
        version: input.version ?? 1,
        kdfIterations: input.kdfIterations ?? 600000,
        passwordSalt: input.passwordSalt,
        passwordWrapIv: input.passwordWrapIv,
        wrappedKeyByPassword: input.wrappedKeyByPassword,
        recoverySalt: input.recoverySalt,
        recoveryWrapIv: input.recoveryWrapIv,
        wrappedKeyByRecovery: input.wrappedKeyByRecovery,
      })
      .returning();

    if (!created) {
      throw new AppError("INTERNAL_SERVER_ERROR", "Failed to create vault.");
    }
    return created;
  }

  // Rotate the password-wrapped vault key (and optionally recovery wrap)
  async updatePasswordWrap(
    userId: string,
    input: UpdatePasswordWrapInput,
  ): Promise<QuickNoteVault> {
    const existing = await this.getVault(userId);
    if (!existing) {
      throw new AppError("NOT_FOUND", "Vault not found.");
    }

    const updateValues: Partial<typeof quickNoteVaults.$inferInsert> = {
      passwordSalt: input.passwordSalt,
      passwordWrapIv: input.passwordWrapIv,
      wrappedKeyByPassword: input.wrappedKeyByPassword,
      updatedAt: new Date(),
    };

    if (input.kdfIterations !== undefined) {
      updateValues.kdfIterations = input.kdfIterations;
    }
    if (input.recoverySalt !== undefined) {
      updateValues.recoverySalt = input.recoverySalt;
    }
    if (input.recoveryWrapIv !== undefined) {
      updateValues.recoveryWrapIv = input.recoveryWrapIv;
    }
    if (input.wrappedKeyByRecovery !== undefined) {
      updateValues.wrappedKeyByRecovery = input.wrappedKeyByRecovery;
    }

    const [updated] = await db
      .update(quickNoteVaults)
      .set(updateValues)
      .where(eq(quickNoteVaults.userId, userId))
      .returning();

    if (!updated) {
      throw new AppError("INTERNAL_SERVER_ERROR", "Failed to update vault.");
    }
    return updated;
  }

  // Atomically delete all encrypted notes and the vault itself
  async resetVault(userId: string): Promise<{ success: boolean }> {
    await db.transaction(async (tx) => {
      await tx.delete(quickNotes).where(eq(quickNotes.userId, userId));
      await tx
        .delete(quickNoteVaults)
        .where(eq(quickNoteVaults.userId, userId));
    });

    return { success: true };
  }

  // List all encrypted notes for the user ordered by most recently updated
  async listNotes(userId: string): Promise<QuickNote[]> {
    return await db
      .select()
      .from(quickNotes)
      .where(eq(quickNotes.userId, userId))
      .orderBy(desc(quickNotes.updatedAt));
  }

  // Fetch a single encrypted note owned by the user
  async getNoteById(noteId: string, userId: string): Promise<QuickNote> {
    const [note] = await db
      .select()
      .from(quickNotes)
      .where(and(eq(quickNotes.noteId, noteId), eq(quickNotes.userId, userId)));

    if (!note) {
      throw new AppError("NOT_FOUND", "Quick note not found.");
    }
    return note;
  }

  // Create a new encrypted note after verifying the vault exists
  async createNote(
    userId: string,
    input: CreateQuickNoteInput,
  ): Promise<QuickNote> {
    const vault = await this.getVault(userId);
    if (!vault) {
      throw new AppError(
        "BAD_REQUEST",
        "Set up your vault before creating notes.",
      );
    }

    const [created] = await db
      .insert(quickNotes)
      .values({
        userId,
        encryptedTitle: input.encryptedTitle,
        titleIv: input.titleIv,
        encryptedContent: input.encryptedContent,
        contentIv: input.contentIv,
        encryptedTags: input.encryptedTags,
        tagsIv: input.tagsIv,
        keyVersion: input.keyVersion ?? 1,
      })
      .returning();

    if (!created) {
      throw new AppError("INTERNAL_SERVER_ERROR", "Failed to create note.");
    }
    return created;
  }

  // Update an encrypted note while enforcing fresh IVs on every save
  async updateNote(
    userId: string,
    input: UpdateQuickNoteInput,
  ): Promise<QuickNote> {
    const existing = await this.getNoteById(input.noteId, userId);

    // Defense-in-depth check to prevent AES-GCM nonce reuse
    if (
      input.titleIv === existing.titleIv ||
      input.contentIv === existing.contentIv ||
      input.tagsIv === existing.tagsIv
    ) {
      throw new AppError(
        "BAD_REQUEST",
        "A fresh IV is required for every save.",
      );
    }

    const updateValues: Partial<typeof quickNotes.$inferInsert> = {
      encryptedTitle: input.encryptedTitle,
      titleIv: input.titleIv,
      encryptedContent: input.encryptedContent,
      contentIv: input.contentIv,
      encryptedTags: input.encryptedTags,
      tagsIv: input.tagsIv,
      updatedAt: new Date(),
    };

    if (input.keyVersion !== undefined) {
      updateValues.keyVersion = input.keyVersion;
    }

    const [updated] = await db
      .update(quickNotes)
      .set(updateValues)
      .where(
        and(eq(quickNotes.noteId, input.noteId), eq(quickNotes.userId, userId)),
      )
      .returning();

    if (!updated) {
      throw new AppError("INTERNAL_SERVER_ERROR", "Failed to update note.");
    }
    return updated;
  }

  // Delete an encrypted note owned by the user
  async deleteNote(
    noteId: string,
    userId: string,
  ): Promise<{ success: boolean; noteId: string }> {
    const [deleted] = await db
      .delete(quickNotes)
      .where(and(eq(quickNotes.noteId, noteId), eq(quickNotes.userId, userId)))
      .returning({ noteId: quickNotes.noteId });

    if (!deleted) {
      throw new AppError("NOT_FOUND", "Quick note not found.");
    }

    return { success: true, noteId: deleted.noteId };
  }
}

export default QuickNoteService;
