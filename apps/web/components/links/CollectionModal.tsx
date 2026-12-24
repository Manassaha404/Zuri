"use client";

import { useState, useEffect } from "react";
import { Loader2, X } from "lucide-react";
import type { LinkCollectionItem } from "@/hook/links";
import { LINK_COLLECTION_COLORS, getApiErrorMessage } from "@/lib/links";

interface CollectionModalProps {
  isOpen: boolean;
  collection: LinkCollectionItem | null;
  onClose: () => void;
  onSave: (input: {
    collectionId?: string;
    name: string;
    description?: string | null;
    color: string;
  }) => Promise<unknown>;
}

export function CollectionModal({
  isOpen,
  collection,
  onClose,
  onSave,
}: CollectionModalProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState<string>(LINK_COLLECTION_COLORS[0]);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setName(collection?.name ?? "");
    setDescription(collection?.description ?? "");
    setColor(collection?.color ?? LINK_COLLECTION_COLORS[0]);
    setError(null);
  }, [isOpen, collection]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Collection name is required");
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      await onSave({
        collectionId: collection?.collectionId,
        name: name.trim(),
        description: description.trim() || null,
        color,
      });
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to save collection"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[var(--h)] bg-[var(--bg)] p-5 shadow-lg space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[var(--i)]">
            {collection ? "Edit Collection" : "New Collection"}
          </h2>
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
          <div className="space-y-1">
            <label className="text-xs font-medium text-[var(--b)]">Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Engineering Reads"
              autoFocus
              className="w-full h-10 px-3 rounded-lg border border-[var(--h)] bg-[var(--s)] text-sm text-[var(--i)] focus:outline-none focus:border-[var(--p)]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[var(--b)]">
              Description (optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short note about this folder"
              className="w-full h-10 px-3 rounded-lg border border-[var(--h)] bg-[var(--s)] text-sm text-[var(--i)] focus:outline-none focus:border-[var(--p)]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--b)]">Color</label>
            <div className="flex flex-wrap items-center gap-2">
              {LINK_COLLECTION_COLORS.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => setColor(swatch)}
                  aria-label={`Color ${swatch}`}
                  className={`w-6 h-6 rounded-full border-2 transition-transform ${
                    color === swatch
                      ? "border-[var(--i)] scale-110"
                      : "border-transparent hover:scale-105"
                  }`}
                  style={{ backgroundColor: swatch }}
                />
              ))}
            </div>
          </div>

          {error && <p className="text-xs text-red-500">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-2">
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
              <span>{collection ? "Save Changes" : "Create Collection"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
