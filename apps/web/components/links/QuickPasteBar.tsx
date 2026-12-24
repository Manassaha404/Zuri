"use client";

import { useState, useRef } from "react";
import {
  AlertCircle,
  ChevronDown,
  ExternalLink,
  Link2,
  Loader2,
  Plus,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import type {
  FetchedLinkMetadata,
  LinkCollectionItem,
  SavedLinkItem,
} from "@/hook/links";
import { getApiErrorMessage, isLikelyUrl } from "@/lib/links";

interface QuickPasteBarProps {
  collections: LinkCollectionItem[];
  defaultCollectionId: string | null;
  onFetchMetadata: (url: string) => Promise<FetchedLinkMetadata>;
  onCheckDuplicate: (url: string) => Promise<{
    isDuplicate: boolean;
    normalizedUrl: string;
    domain: string;
    existingLink: SavedLinkItem | null;
  }>;
  onSave: (input: {
    url: string;
    title?: string;
    description?: string | null;
    faviconUrl?: string | null;
    previewImageUrl?: string | null;
    note?: string | null;
    collectionId?: string | null;
    tags?: string[];
    isFavorite?: boolean;
    autoFetch?: boolean;
  }) => Promise<unknown>;
  onEditExisting: (link: SavedLinkItem) => void;
}

export function QuickPasteBar({
  collections,
  defaultCollectionId,
  onFetchMetadata,
  onCheckDuplicate,
  onSave,
  onEditExisting,
}: QuickPasteBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [urlInput, setUrlInput] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [preview, setPreview] = useState<FetchedLinkMetadata | null>(null);
  const [duplicate, setDuplicate] = useState<SavedLinkItem | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [titleOverride, setTitleOverride] = useState("");
  const [descriptionOverride, setDescriptionOverride] = useState("");
  const [note, setNote] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [collectionId, setCollectionId] = useState<string>(
    defaultCollectionId || "",
  );
  const [isFavorite, setIsFavorite] = useState(false);

  const resetAll = () => {
    setUrlInput("");
    setExpanded(false);
    setPreview(null);
    setDuplicate(null);
    setError(null);
    setTitleOverride("");
    setDescriptionOverride("");
    setNote("");
    setTagsInput("");
    setIsFavorite(false);
  };

  // Run duplicate detection and metadata auto-fetch when a URL is pasted
  const inspectUrl = async (raw: string) => {
    if (!isLikelyUrl(raw)) return;
    setIsChecking(true);
    setError(null);
    setDuplicate(null);
    setPreview(null);
    setExpanded(true);

    try {
      const [dupResult, metaResult] = await Promise.all([
        onCheckDuplicate(raw),
        onFetchMetadata(raw),
      ]);

      if (dupResult.isDuplicate && dupResult.existingLink) {
        setDuplicate(dupResult.existingLink);
      }

      setPreview(metaResult);
      setTitleOverride(metaResult.title || "");
      setDescriptionOverride(metaResult.description || "");
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not inspect this URL"));
    } finally {
      setIsChecking(false);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").trim();
    if (isLikelyUrl(pasted)) {
      setUrlInput(pasted);
      if (defaultCollectionId && !collectionId) {
        setCollectionId(defaultCollectionId);
      }
      void inspectUrl(pasted);
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) {
      inputRef.current?.focus();
      return;
    }
    if (!isLikelyUrl(trimmed)) {
      setError("Please enter a valid web URL (e.g. https://example.com)");
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      const parsedTags = tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t.length > 0);

      await onSave({
        url: trimmed,
        title: titleOverride.trim() || undefined,
        description:
          descriptionOverride.trim() !== ""
            ? descriptionOverride.trim()
            : preview
              ? preview.description
              : undefined,
        faviconUrl: preview?.faviconUrl ?? undefined,
        previewImageUrl: preview?.previewImageUrl ?? undefined,
        note: note.trim() || null,
        collectionId: collectionId || defaultCollectionId || null,
        tags: parsedTags.length > 0 ? parsedTags : undefined,
        isFavorite,
        autoFetch: !preview,
      });

      resetAll();
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to save link"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[var(--h)] bg-[var(--s)] p-3 sm:p-4">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col sm:flex-row gap-2.5"
      >
        <div className="relative flex-1 flex items-center min-w-0">
          <Link2
            size={16}
            className="absolute left-3.5 text-[var(--m)] pointer-events-none shrink-0"
          />
          <input
            ref={inputRef}
            type="text"
            value={urlInput}
            onChange={(e) => {
              setUrlInput(e.target.value);
              if (error) setError(null);
              if (duplicate) setDuplicate(null);
            }}
            onPaste={handlePaste}
            placeholder="Paste a URL to save instantly (tracking params are ignored for duplicates)..."
            className="w-full h-10 pl-10 pr-20 rounded-xl border border-[var(--h)] bg-[var(--bg)] text-sm text-[var(--i)] placeholder:text-[var(--m)] focus:outline-none focus:border-[var(--p)] transition-colors"
          />
          {urlInput && (
            <button
              type="button"
              onClick={resetAll}
              aria-label="Clear URL"
              className="absolute right-2.5 p-1 rounded-md text-[var(--m)] hover:text-[var(--i)] hover:bg-[var(--s)] transition-colors"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {urlInput && isLikelyUrl(urlInput) && !preview && (
            <button
              type="button"
              disabled={isChecking}
              onClick={() => void inspectUrl(urlInput)}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl border border-[var(--h)] bg-[var(--bg)] text-xs font-semibold text-[var(--i)] hover:bg-[var(--surface-card)] transition-colors disabled:opacity-50"
            >
              {isChecking ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Sparkles size={14} />
              )}
              <span>Fetch</span>
            </button>
          )}
          <button
            type="submit"
            disabled={isSaving || isChecking || Boolean(duplicate)}
            className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-[var(--p)] text-[var(--pt)] text-xs font-semibold hover:opacity-90 active:scale-[0.99] transition-all disabled:opacity-50"
          >
            {isSaving ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Plus size={14} />
            )}
            <span>Save Link</span>
          </button>
        </div>
      </form>

      {/* Duplicate warning banner */}
      {duplicate && (
        <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-[var(--i)]">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle size={15} className="text-amber-500 shrink-0" />
            <span className="truncate">
              Already saved as{" "}
              <strong className="font-semibold">{duplicate.title}</strong>{" "}
              <span className="text-[var(--m)]">({duplicate.domain})</span>
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onEditExisting(duplicate)}
              className="px-2.5 py-1 rounded-lg border border-[var(--h)] bg-[var(--bg)] text-xs font-medium hover:bg-[var(--surface-card)] transition-colors"
            >
              Edit existing
            </button>
            <a
              href={duplicate.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--p)] text-[var(--pt)] text-xs font-medium hover:opacity-90 transition-opacity"
            >
              <span>Open</span>
              <ExternalLink size={12} />
            </a>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs text-red-500">
          <AlertCircle size={14} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading indicator while auto-fetching metadata */}
      {isChecking && (
        <div className="mt-3 flex items-center gap-2 text-xs text-[var(--m)] px-1">
          <Loader2 size={14} className="animate-spin" />
          <span>Checking duplicates and fetching page preview...</span>
        </div>
      )}

      {/* Expanded preview & optional manual overrides */}
      {expanded && !isChecking && (preview || urlInput) && !duplicate && (
        <div className="mt-3 rounded-xl border border-[var(--h)] bg-[var(--bg)] p-3 sm:p-4 space-y-3">
          {preview && (
            <div className="flex gap-3 items-start">
              {preview.previewImageUrl ? (
                <img
                  src={preview.previewImageUrl}
                  alt=""
                  className="w-24 h-16 sm:w-28 sm:h-16 rounded-lg object-cover border border-[var(--h)] shrink-0 bg-[var(--s)]"
                />
              ) : (
                <div className="w-12 h-12 rounded-lg border border-[var(--h)] bg-[var(--s)] flex items-center justify-center shrink-0">
                  {preview.faviconUrl ? (
                    <img src={preview.faviconUrl} alt="" className="w-5 h-5" />
                  ) : (
                    <Link2 size={16} className="text-[var(--m)]" />
                  )}
                </div>
              )}
              <div className="min-w-0 flex-1 space-y-1.5">
                <input
                  type="text"
                  value={titleOverride}
                  onChange={(e) => setTitleOverride(e.target.value)}
                  placeholder="Title (auto-fetched, editable)"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--h)] bg-[var(--s)] text-xs font-semibold text-[var(--i)] focus:outline-none focus:border-[var(--p)]"
                />
                <input
                  type="text"
                  value={descriptionOverride}
                  onChange={(e) => setDescriptionOverride(e.target.value)}
                  placeholder="Description (optional override)"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--h)] bg-[var(--s)] text-xs text-[var(--b)] focus:outline-none focus:border-[var(--p)]"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="relative">
              <select
                value={collectionId}
                onChange={(e) => setCollectionId(e.target.value)}
                aria-label="Collection"
                className="appearance-none w-full h-9 pl-3 pr-8 rounded-lg border border-[var(--h)] bg-[var(--s)] text-xs font-medium text-[var(--i)] focus:outline-none focus:border-[var(--p)] cursor-pointer"
              >
                <option
                  value=""
                  className="bg-[var(--surface-card)] text-[var(--i)]"
                >
                  No collection
                </option>
                {collections.map((c) => (
                  <option
                    key={c.collectionId}
                    value={c.collectionId}
                    className="bg-[var(--surface-card)] text-[var(--i)]"
                  >
                    {c.name}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={14}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--m)] pointer-events-none"
              />
            </div>

            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="Tags (comma separated)"
              className="h-9 px-3 rounded-lg border border-[var(--h)] bg-[var(--s)] text-xs text-[var(--i)] placeholder:text-[var(--m)] focus:outline-none focus:border-[var(--p)]"
            />

            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add a personal note..."
              className="h-9 px-3 rounded-lg border border-[var(--h)] bg-[var(--s)] text-xs text-[var(--i)] placeholder:text-[var(--m)] focus:outline-none focus:border-[var(--p)]"
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsFavorite((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                  isFavorite
                    ? "bg-amber-500/15 border-amber-500/40 text-amber-500"
                    : "border-[var(--h)] bg-[var(--s)] text-[var(--m)] hover:text-[var(--i)]"
                }`}
              >
                <Star size={12} fill={isFavorite ? "currentColor" : "none"} />
                <span>Favorite</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="text-[11px] font-medium text-[var(--m)] hover:text-[var(--i)] transition-colors"
            >
              Collapse
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
