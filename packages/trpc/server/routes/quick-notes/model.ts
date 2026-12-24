import { z } from "zod";

const nonEmptyTrimmedString = (label: string) =>
  z.string().trim().min(1, `${label} is required`);

export const setupVaultDto = z.object({
  version: z.number().int().positive().optional(),
  kdfIterations: z.number().int().positive().optional(),
  passwordSalt: nonEmptyTrimmedString("Password salt"),
  passwordWrapIv: nonEmptyTrimmedString("Password wrap IV"),
  wrappedKeyByPassword: nonEmptyTrimmedString("Wrapped key by password"),
  recoverySalt: nonEmptyTrimmedString("Recovery salt"),
  recoveryWrapIv: nonEmptyTrimmedString("Recovery wrap IV"),
  wrappedKeyByRecovery: nonEmptyTrimmedString("Wrapped key by recovery"),
});

export const updatePasswordWrapDto = z.object({
  kdfIterations: z.number().int().positive().optional(),
  passwordSalt: nonEmptyTrimmedString("Password salt"),
  passwordWrapIv: nonEmptyTrimmedString("Password wrap IV"),
  wrappedKeyByPassword: nonEmptyTrimmedString("Wrapped key by password"),
  recoverySalt: nonEmptyTrimmedString("Recovery salt").optional(),
  recoveryWrapIv: nonEmptyTrimmedString("Recovery wrap IV").optional(),
  wrappedKeyByRecovery: nonEmptyTrimmedString(
    "Wrapped key by recovery",
  ).optional(),
});

export const createQuickNoteDto = z.object({
  encryptedTitle: nonEmptyTrimmedString("Encrypted title"),
  titleIv: nonEmptyTrimmedString("Title IV"),
  encryptedContent: nonEmptyTrimmedString("Encrypted content"),
  contentIv: nonEmptyTrimmedString("Content IV"),
  encryptedTags: nonEmptyTrimmedString("Encrypted tags"),
  tagsIv: nonEmptyTrimmedString("Tags IV"),
  keyVersion: z.number().int().positive().optional(),
});

export const updateQuickNoteDto = z.object({
  noteId: z.string().uuid("Invalid note ID"),
  encryptedTitle: nonEmptyTrimmedString("Encrypted title"),
  titleIv: nonEmptyTrimmedString("Title IV"),
  encryptedContent: nonEmptyTrimmedString("Encrypted content"),
  contentIv: nonEmptyTrimmedString("Content IV"),
  encryptedTags: nonEmptyTrimmedString("Encrypted tags"),
  tagsIv: nonEmptyTrimmedString("Tags IV"),
  keyVersion: z.number().int().positive().optional(),
});

export const quickNoteIdDto = z.object({
  noteId: z.string().uuid("Invalid note ID"),
});

export type SetupVaultDto = z.infer<typeof setupVaultDto>;
export type UpdatePasswordWrapDto = z.infer<typeof updatePasswordWrapDto>;
export type CreateQuickNoteDto = z.infer<typeof createQuickNoteDto>;
export type UpdateQuickNoteDto = z.infer<typeof updateQuickNoteDto>;
export type QuickNoteIdDto = z.infer<typeof quickNoteIdDto>;
