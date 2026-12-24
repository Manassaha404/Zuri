"use client";

import { useState, useEffect } from "react";
import { ChevronDown, Loader2, RefreshCw, Star, X } from "lucide-react";
import type {
  FetchedLinkMetadata,
  LinkCollectionItem,
  LinkTagItem,
  SavedLinkItem,
} from "@/hook/links";
import { getApiErrorMessage } from "@/lib/links";

interface LinkEditModalProps {
  isOpen: boolean;
  link: SavedLinkItem | null;
  collections: LinkCollectionItem[];
  allTags: LinkTagItem[];
  onClose: () => void;
  onFetchMetadata: (url: string) => Promise<FetchedLinkMetadata>;
  onSave: (input: {
    linkId: string;
    url: string;
    title: string;
    description: string | null;
    faviconUrl: string | null;
    previewImageUrl: string | null;
    note: string | null;
    collectionId: string | null;
    tags: string[];
    isFavorite: boolean;
  }) => Promise<unknown>;
  onDelete: (linkId: string) => Promise<unknown>;
}

export function LinkEditModal({
  isOpen,
  link,
  collections,
  allTags,
  onClose,
  onFetchMetadata,
  onSave,
  onDelete,
}: LinkEditModalProps) {
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [faviconUrl, setFaviconUrl] = useState("");
  const [previewImageUrl, setPreviewImageUrl] = useState("");
  const [note, setNote] = useState("");
  const [collectionId, setCollectionId] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState("");
  const [isFavorite, setIsFavorite] = useState(false);

  const [isFetching, setIsFetching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !link) return;
    setUrl(link.url);
    setTitle(link.title);
    setDescription(link.description ?? "");
    setFaviconUrl(link.faviconUrl ?? "");
    setPreviewImageUrl(link.previewImageUrl ?? "");
    setNote(link.note ?? "");
    setCollectionId(link.collectionId ?? "");
    setTags(link.tags.map((t) => t.name));
    setTagDraft("");
    setIsFavorite(link.isFavorite);
    setError(null);
  }, [isOpen, link]);

  if (!isOpen || !link) return null;

  const addTag = (raw: string) => {
    const clean = raw.trim().toLowerCase().replace(/^#+/, "");
    if (!clean) return;
    if (!tags.includes(clean)) {
      setTags((prev) => [...prev, clean]);
    }
    setTagDraft("");
  };

  const removeTag = (name: string) => {
    setTags((prev) => prev.filter((t) => t !== name));
  };

  const handleRefetch = async () => {
    if (!url.trim()) return;
    setIsFetching(true);
    setError(null);
    try {
      const meta = await onFetchMetadata(url.trim());
      if (meta.title) setTitle(meta.title);
      if (meta.description !== null) setDescription(meta.description);
      if (meta.faviconUrl) setFaviconUrl(meta.faviconUrl);
      if (meta.previewImageUrl) setPreviewImageUrl(meta.previewImageUrl);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to re-fetch metadata"));
    } finally {
      setIsFetching(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim() || !title.trim()) {
      setError("URL and title are required");
      return;
    }

    const finalTags = tagDraft.trim()
      ? Array.from(
          new Set([...tags, tagDraft.trim().toLowerCase().replace(/^#+/, "")]),
        )
      : tags;

    setIsSaving(true);
    setError(null);
    try {
      await onSave({
        linkId: link.linkId,
        url: url.trim(),
        title: title.trim(),
        description: description.trim() || null,
        faviconUrl: faviconUrl.trim() || null,
        previewImageUrl: previewImageUrl.trim() || null,
        note: note.trim() || null,
        collectionId: collectionId || null,
        tags: finalTags,
        isFavorite,
      });
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to update link"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await onDelete(link.linkId);
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to delete link"));
      setIsDeleting(false);
    }
  };

  const suggestedTags = allTags
    .map((t) => t.name)
    .filter((name) => !tags.includes(name))
    .slice(0, 8);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto styled-scrollbar rounded-2xl border border-[var(--h)] bg-[var(--bg)] p-5 shadow-lg space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[var(--i)]">Edit Link</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[var(--m)] hover:text-[var(--i)] hover:bg-[var(--s)] transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* URL + re-fetch button */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-[var(--b)]">URL</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="flex-1 h-9 px-3 rounded-lg border border-[var(--h)] bg-[var(--s)] text-xs text-[var(--i)] focus:outline-none focus:border-[var(--p)]"
              />
              <button
                type="button"
                disabled={isFetching}
                onClick={() => void handleRefetch()}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[var(--h)] bg-[var(--bg)] text-xs font-semibold text-[var(--i)] hover:bg-[var(--s)] transition-colors shrink-0 disabled:opacity-50"
              >
                <RefreshCw
                  size={13}
                  className={isFetching ? "animate-spin" : ""}
                />
                <span>Re-fetch</span>
              </button>
            </div>
          </div>

          {/* Title */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-[var(--b)]">
              Title (manual override)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-[var(--h)] bg-[var(--s)] text-sm text-[var(--i)] focus:outline-none focus:border-[var(--p)]"
            />
          </div>

          {/* Description */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-[var(--b)]">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 rounded-lg border border-[var(--h)] bg-[var(--s)] text-xs text-[var(--i)] focus:outline-none focus:border-[var(--p)] resize-none"
            />
          </div>

          {/* Personal Note */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-[var(--b)]">
              Personal Note (searchable)
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder="Why you saved this link, key takeaways..."
              className="w-full px-3 py-2 rounded-lg border border-[var(--h)] bg-[var(--s)] text-xs text-[var(--i)] placeholder:text-[var(--m)] focus:outline-none focus:border-[var(--p)] resize-none"
            />
          </div>

          {/* Collection + Tags */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--b)]">
                Collection
              </label>
              <div className="relative">
                <select
                  value={collectionId}
                  onChange={(e) => setCollectionId(e.target.value)}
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
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--b)]">
                Add tag
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={tagDraft}
                  onChange={(e) => setTagDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      addTag(tagDraft);
                    }
                  }}
                  placeholder="Type tag & press Enter"
                  className="flex-1 h-9 px-3 rounded-lg border border-[var(--h)] bg-[var(--s)] text-xs text-[var(--i)] placeholder:text-[var(--m)] focus:outline-none focus:border-[var(--p)]"
                />
                <button
                  type="button"
                  onClick={() => addTag(tagDraft)}
                  className="h-9 px-3 rounded-lg border border-[var(--h)] bg-[var(--bg)] text-xs font-semibold text-[var(--i)] hover:bg-[var(--s)]"
                >
                  Add
                </button>
              </div>
            </div>
          </div>

          {/* Active tags */}
          {(tags.length > 0 || suggestedTags.length > 0) && (
            <div className="space-y-1.5">
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[var(--p)] text-[var(--pt)]"
                    >
                      #{tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        aria-label={`Remove ${tag}`}
                        className="opacity-75 hover:opacity-100"
                      >
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              {suggestedTags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-[10px] text-[var(--m)] mr-1">
                    Suggestions:
                  </span>
                  {suggestedTags.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => addTag(name)}
                      className="px-2 py-0.5 rounded-full text-[10px] font-medium border border-[var(--h)] bg-[var(--s)] text-[var(--m)] hover:text-[var(--i)]"
                    >
                      +{name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Manual preview image & favicon overrides */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--b)]">
                Preview Image URL
              </label>
              <input
                type="text"
                value={previewImageUrl}
                onChange={(e) => setPreviewImageUrl(e.target.value)}
                placeholder="https://.../preview.png"
                className="w-full h-9 px-3 rounded-lg border border-[var(--h)] bg-[var(--s)] text-xs text-[var(--i)] placeholder:text-[var(--m)] focus:outline-none focus:border-[var(--p)]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--b)]">
                Favicon URL
              </label>
              <input
                type="text"
                value={faviconUrl}
                onChange={(e) => setFaviconUrl(e.target.value)}
                placeholder="https://.../favicon.ico"
                className="w-full h-9 px-3 rounded-lg border border-[var(--h)] bg-[var(--s)] text-xs text-[var(--i)] placeholder:text-[var(--m)] focus:outline-none focus:border-[var(--p)]"
              />
            </div>
          </div>

          {previewImageUrl && (
            <div className="rounded-xl border border-[var(--h)] overflow-hidden bg-[var(--s)] aspect-[21/9]">
              <img
                src={previewImageUrl}
                alt="Preview override"
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Status toggles */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsFavorite((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                isFavorite
                  ? "bg-amber-500/15 border-amber-500/40 text-amber-500"
                  : "border-[var(--h)] bg-[var(--s)] text-[var(--m)] hover:text-[var(--i)]"
              }`}
            >
              <Star size={13} fill={isFavorite ? "currentColor" : "none"} />
              <span>Favorite</span>
            </button>
          </div>

          {error && <p className="text-xs text-red-500">{error}</p>}

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--h)]">
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => void handleDelete()}
              className="h-9 px-3 rounded-lg text-xs font-semibold text-red-500 hover:bg-red-500/10 transition-colors disabled:opacity-50"
            >
              {isDeleting ? "Deleting..." : "Delete Link"}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-3.5 rounded-lg border border-[var(--h)] bg-[var(--bg)] text-xs font-semibold text-[var(--i)] hover:bg-[var(--s)] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[var(--p)] text-[var(--pt)] text-xs font-semibold hover:opacity-90 disabled:opacity-50"
              >
                {isSaving && <Loader2 size={13} className="animate-spin" />}
                <span>Save Changes</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
