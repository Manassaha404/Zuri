// Domain hook managing Quick Notes encrypted vault lifecycle, decryption, and tRPC persistence
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { trpc } from "@/trpc/client";
import { useUserInfoStore } from "@/store/userInfoStore";
import { useQuickNoteStore } from "@/store/quickNoteStore";
import {
  createVaultEnvelope,
  decryptQuickNote,
  encryptQuickNote,
  rewrapDekWithNewPassword,
  unlockVaultWithPassword,
  unlockVaultWithRecoveryKey,
  type DecryptedQuickNote,
  type EncryptedQuickNoteRow,
  type QuickNoteVault,
} from "@/lib/quickNoteCrypto";

interface NoteContentInput {
  title: string;
  content: string;
  tags: string[];
}

interface UpdateNoteInput extends NoteContentInput {
  noteId: string;
}

function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

function toIsoString(value: string | Date): string {
  if (typeof value === "string") return value;
  return value.toISOString();
}

export function useQuickNotes() {
  const userId = useUserInfoStore((s) => s.userId);
  const isInitialized = useUserInfoStore((s) => s.isInitialized);

  const dek = useQuickNoteStore((s) => s.dek);
  const isUnlocked = useQuickNoteStore((s) => s.isUnlocked);
  const pendingRecoveryKey = useQuickNoteStore((s) => s.pendingRecoveryKey);
  const searchQuery = useQuickNoteStore((s) => s.searchQuery);
  const selectedTag = useQuickNoteStore((s) => s.selectedTag);
  const activeNoteId = useQuickNoteStore((s) => s.activeNoteId);

  const setUnlocked = useQuickNoteStore((s) => s.setUnlocked);
  const storeLockVault = useQuickNoteStore((s) => s.lockVault);
  const setPendingRecoveryKey = useQuickNoteStore(
    (s) => s.setPendingRecoveryKey,
  );
  const clearPendingRecoveryKey = useQuickNoteStore(
    (s) => s.clearPendingRecoveryKey,
  );
  const setSearchQuery = useQuickNoteStore((s) => s.setSearchQuery);
  const setSelectedTag = useQuickNoteStore((s) => s.setSelectedTag);
  const setActiveNoteId = useQuickNoteStore((s) => s.setActiveNoteId);

  const [decryptedNotes, setDecryptedNotes] = useState<DecryptedQuickNote[]>(
    [],
  );
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [isCryptoBusy, setIsCryptoBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const utils = trpc.useUtils();
  const enabled = Boolean(isInitialized && userId);

  const vaultQuery = trpc.quickNotes.getVault.useQuery(undefined, {
    enabled,
    staleTime: 1000 * 60,
    refetchOnWindowFocus: false,
  });

  const vault: QuickNoteVault | null = vaultQuery.data ?? null;
  const hasVault = vault !== null;

  const notesQuery = trpc.quickNotes.listNotes.useQuery(undefined, {
    enabled: enabled && hasVault,
    staleTime: 1000 * 30,
    refetchOnWindowFocus: false,
  });

  const encryptedRows: EncryptedQuickNoteRow[] = useMemo(
    () => (Array.isArray(notesQuery.data) ? notesQuery.data : []),
    [notesQuery.data],
  );

  // Decrypt fetched encrypted rows whenever the vault is unlocked
  useEffect(() => {
    if (!isUnlocked || !dek) {
      setDecryptedNotes([]);
      setIsDecrypting(false);
      return;
    }

    let cancelled = false;
    setIsDecrypting(true);

    const decryptAll = async () => {
      const results = await Promise.all(
        encryptedRows.map(async (row): Promise<DecryptedQuickNote> => {
          try {
            return await decryptQuickNote(row, dek);
          } catch {
            return {
              noteId: row.noteId,
              title: "Unable to decrypt note",
              content: "",
              tags: [],
              titleIv: row.titleIv,
              contentIv: row.contentIv,
              tagsIv: row.tagsIv,
              keyVersion: row.keyVersion,
              createdAt: toIsoString(row.createdAt),
              updatedAt: toIsoString(row.updatedAt),
              decryptionError: true,
            };
          }
        }),
      );

      if (!cancelled) {
        setDecryptedNotes(results);
        setIsDecrypting(false);
      }
    };

    void decryptAll();

    return () => {
      cancelled = true;
    };
  }, [encryptedRows, isUnlocked, dek]);

  const setupVaultMutation = trpc.quickNotes.setupVault.useMutation({
    onSuccess: async () => {
      await utils.quickNotes.getVault.invalidate();
      await utils.quickNotes.listNotes.invalidate();
    },
  });

  const updatePasswordWrapMutation =
    trpc.quickNotes.updatePasswordWrap.useMutation({
      onSuccess: async () => {
        await utils.quickNotes.getVault.invalidate();
      },
    });

  const resetVaultMutation = trpc.quickNotes.resetVault.useMutation({
    onSuccess: async () => {
      await utils.quickNotes.getVault.invalidate();
      await utils.quickNotes.listNotes.invalidate();
    },
  });

  const createNoteMutation = trpc.quickNotes.createNote.useMutation({
    onSuccess: async () => {
      await utils.quickNotes.listNotes.invalidate();
    },
  });

  const updateNoteMutation = trpc.quickNotes.updateNote.useMutation({
    onSuccess: async () => {
      await utils.quickNotes.listNotes.invalidate();
    },
  });

  const deleteNoteMutation = trpc.quickNotes.deleteNote.useMutation({
    onSuccess: async () => {
      await utils.quickNotes.listNotes.invalidate();
    },
  });

  const clearError = useCallback(() => setError(null), []);

  const setupVault = useCallback(
    async (password: string) => {
      setError(null);
      setIsCryptoBusy(true);
      try {
        const envelope = await createVaultEnvelope(password);
        await setupVaultMutation.mutateAsync(envelope.payload);
        setUnlocked(envelope.dek);
        setPendingRecoveryKey(envelope.recoveryKey);
        return envelope.recoveryKey;
      } catch (err) {
        const message = getErrorMessage(err, "Failed to set up vault.");
        setError(message);
        throw new Error(message);
      } finally {
        setIsCryptoBusy(false);
      }
    },
    [setupVaultMutation, setUnlocked, setPendingRecoveryKey],
  );

  const acknowledgeRecoveryKey = useCallback(() => {
    clearPendingRecoveryKey();
  }, [clearPendingRecoveryKey]);

  const unlockWithPassword = useCallback(
    async (password: string) => {
      if (!vault) {
        const message = "Vault is not set up yet.";
        setError(message);
        throw new Error(message);
      }
      setError(null);
      setIsCryptoBusy(true);
      try {
        const unwrappedDek = await unlockVaultWithPassword(password, vault);
        setUnlocked(unwrappedDek);
      } catch (err) {
        const message = getErrorMessage(err, "Incorrect vault password.");
        setError(message);
        throw new Error(message);
      } finally {
        setIsCryptoBusy(false);
      }
    },
    [vault, setUnlocked],
  );

  const recoverWithKey = useCallback(
    async (recoveryKey: string, newPassword: string) => {
      if (!vault) {
        const message = "Vault is not set up yet.";
        setError(message);
        throw new Error(message);
      }
      setError(null);
      setIsCryptoBusy(true);
      try {
        const unwrappedDek = await unlockVaultWithRecoveryKey(
          recoveryKey,
          vault,
        );
        const rewrapped = await rewrapDekWithNewPassword(
          unwrappedDek,
          newPassword,
        );
        await updatePasswordWrapMutation.mutateAsync(rewrapped);
        setUnlocked(unwrappedDek);
      } catch (err) {
        const message = getErrorMessage(err, "Invalid recovery key.");
        setError(message);
        throw new Error(message);
      } finally {
        setIsCryptoBusy(false);
      }
    },
    [vault, updatePasswordWrapMutation, setUnlocked],
  );

  const changePassword = useCallback(
    async (newPassword: string) => {
      if (!isUnlocked || !dek) {
        const message = "Unlock your vault before changing the password.";
        setError(message);
        throw new Error(message);
      }
      setError(null);
      setIsCryptoBusy(true);
      try {
        const rewrapped = await rewrapDekWithNewPassword(dek, newPassword);
        await updatePasswordWrapMutation.mutateAsync(rewrapped);
      } catch (err) {
        const message = getErrorMessage(err, "Failed to update password.");
        setError(message);
        throw new Error(message);
      } finally {
        setIsCryptoBusy(false);
      }
    },
    [isUnlocked, dek, updatePasswordWrapMutation],
  );

  const lockVault = useCallback(() => {
    setError(null);
    setDecryptedNotes([]);
    storeLockVault();
  }, [storeLockVault]);

  const resetVault = useCallback(async () => {
    setError(null);
    try {
      await resetVaultMutation.mutateAsync();
      setDecryptedNotes([]);
      storeLockVault();
    } catch (err) {
      const message = getErrorMessage(err, "Failed to reset vault.");
      setError(message);
      throw new Error(message);
    }
  }, [resetVaultMutation, storeLockVault]);

  const createNote = useCallback(
    async (input: NoteContentInput) => {
      if (!isUnlocked || !dek) {
        const message = "Unlock your vault to create a note.";
        setError(message);
        throw new Error(message);
      }
      setError(null);
      try {
        const encrypted = await encryptQuickNote(input, dek);
        const created = await createNoteMutation.mutateAsync({
          ...encrypted,
          keyVersion: vault?.version ?? 1,
        });
        return created;
      } catch (err) {
        const message = getErrorMessage(err, "Failed to create note.");
        setError(message);
        throw new Error(message);
      }
    },
    [isUnlocked, dek, vault?.version, createNoteMutation],
  );

  const updateNote = useCallback(
    async (input: UpdateNoteInput) => {
      if (!isUnlocked || !dek) {
        const message = "Unlock your vault to update a note.";
        setError(message);
        throw new Error(message);
      }
      setError(null);
      try {
        const encrypted = await encryptQuickNote(
          {
            title: input.title,
            content: input.content,
            tags: input.tags,
          },
          dek,
        );
        const updated = await updateNoteMutation.mutateAsync({
          noteId: input.noteId,
          ...encrypted,
          keyVersion: vault?.version ?? 1,
        });
        return updated;
      } catch (err) {
        const message = getErrorMessage(err, "Failed to update note.");
        setError(message);
        throw new Error(message);
      }
    },
    [isUnlocked, dek, vault?.version, updateNoteMutation],
  );

  const deleteNote = useCallback(
    async (noteId: string) => {
      setError(null);
      try {
        await deleteNoteMutation.mutateAsync({ noteId });
        if (activeNoteId === noteId) {
          setActiveNoteId(null);
        }
      } catch (err) {
        const message = getErrorMessage(err, "Failed to delete note.");
        setError(message);
        throw new Error(message);
      }
    },
    [deleteNoteMutation, activeNoteId, setActiveNoteId],
  );

  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    for (const note of decryptedNotes) {
      for (const tag of note.tags) {
        const trimmed = tag.trim();
        if (trimmed) tagSet.add(trimmed);
      }
    }
    return Array.from(tagSet).sort((a, b) => a.localeCompare(b));
  }, [decryptedNotes]);

  const notes = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return decryptedNotes.filter((note) => {
      if (selectedTag && !note.tags.includes(selectedTag)) {
        return false;
      }
      if (!normalizedQuery) return true;
      const inTitle = note.title.toLowerCase().includes(normalizedQuery);
      const inContent = note.content.toLowerCase().includes(normalizedQuery);
      const inTags = note.tags.some((t) =>
        t.toLowerCase().includes(normalizedQuery),
      );
      return inTitle || inContent || inTags;
    });
  }, [decryptedNotes, searchQuery, selectedTag]);

  const isMutating =
    isCryptoBusy ||
    setupVaultMutation.isPending ||
    updatePasswordWrapMutation.isPending ||
    resetVaultMutation.isPending ||
    createNoteMutation.isPending ||
    updateNoteMutation.isPending ||
    deleteNoteMutation.isPending;

  return {
    vault,
    isLoadingVault: vaultQuery.isLoading,
    hasVault,
    isUnlocked,
    pendingRecoveryKey,
    notes,
    allTags,
    totalEncryptedCount: encryptedRows.length,
    isLoadingNotes: notesQuery.isLoading,
    isDecrypting,
    searchQuery,
    setSearchQuery,
    selectedTag,
    setSelectedTag,
    activeNoteId,
    setActiveNoteId,
    setupVault,
    acknowledgeRecoveryKey,
    unlockWithPassword,
    recoverWithKey,
    changePassword,
    lockVault,
    resetVault,
    createNote,
    updateNote,
    deleteNote,
    isMutating,
    error,
    clearError,
    refetchVault: vaultQuery.refetch,
    refetchNotes: notesQuery.refetch,
  };
}
