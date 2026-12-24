"use client";

import {
  Folder,
  FolderPlus,
  Layers,
  Pencil,
  Star,
  Tag,
  Trash2,
} from "lucide-react";
import type { LinkFilterKey } from "@/store/linkStore";
import type { LinkCollectionItem, LinkTagItem } from "@/hook/links";

interface LinksSidebarNavProps {
  activeFilter: LinkFilterKey;
  selectedCollectionId: string | null;
  selectedTagName: string | null;
  collections: LinkCollectionItem[];
  tags: LinkTagItem[];
  stats: {
    total: number;
    favorites: number;
  };
  onSelectFilter: (filter: LinkFilterKey) => void;
  onSelectCollection: (collectionId: string | null) => void;
  onSelectTag: (tagName: string) => void;
  onCreateCollection: () => void;
  onEditCollection: (collection: LinkCollectionItem) => void;
  onDeleteCollection: (collectionId: string) => void;
}

const FILTER_ITEMS: Array<{
  key: LinkFilterKey;
  label: string;
  icon: typeof Layers;
  countKey: keyof LinksSidebarNavProps["stats"];
}> = [
  { key: "all", label: "All Links", icon: Layers, countKey: "total" },
  { key: "favorites", label: "Favorites", icon: Star, countKey: "favorites" },
];

export function LinksSidebarNav({
  activeFilter,
  selectedCollectionId,
  selectedTagName,
  collections,
  tags,
  stats,
  onSelectFilter,
  onSelectCollection,
  onSelectTag,
  onCreateCollection,
  onEditCollection,
  onDeleteCollection,
}: LinksSidebarNavProps) {
  return (
    <aside className="w-full lg:w-60 shrink-0 space-y-5">
      {/* Core views */}
      <nav className="space-y-0.5">
        <p className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--m)]">
          Library
        </p>
        {FILTER_ITEMS.map(({ key, label, icon: Icon, countKey }) => {
          const isActive =
            !selectedCollectionId && !selectedTagName && activeFilter === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectFilter(key)}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                isActive
                  ? "bg-[var(--p)] text-[var(--pt)]"
                  : "text-[var(--b)] hover:bg-[var(--s)] hover:text-[var(--i)]"
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <Icon size={14} className="shrink-0" />
                <span className="truncate">{label}</span>
              </span>
              <span
                className={`text-[11px] tabular-nums ${
                  isActive ? "opacity-80" : "text-[var(--m)]"
                }`}
              >
                {stats[countKey]}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Collections (Folders) */}
      <div className="space-y-1">
        <div className="flex items-center justify-between px-2.5 pb-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--m)]">
            Collections
          </p>
          <button
            type="button"
            onClick={onCreateCollection}
            title="New collection"
            aria-label="New collection"
            className="p-1 rounded-md text-[var(--m)] hover:text-[var(--i)] hover:bg-[var(--s)] transition-colors"
          >
            <FolderPlus size={14} />
          </button>
        </div>

        {collections.length === 0 ? (
          <button
            type="button"
            onClick={onCreateCollection}
            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg border border-dashed border-[var(--h)] text-xs text-[var(--m)] hover:text-[var(--i)] hover:bg-[var(--s)] transition-colors"
          >
            <FolderPlus size={13} />
            <span>Create collection</span>
          </button>
        ) : (
          <div className="space-y-0.5 max-h-56 overflow-y-auto styled-scrollbar pr-0.5">
            {collections.map((collection) => {
              const isActive = selectedCollectionId === collection.collectionId;
              return (
                <div
                  key={collection.collectionId}
                  className={`group flex items-center gap-1 rounded-lg transition-colors ${
                    isActive
                      ? "bg-[var(--p)] text-[var(--pt)]"
                      : "text-[var(--b)] hover:bg-[var(--s)] hover:text-[var(--i)]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectCollection(collection.collectionId)}
                    className="flex-1 flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs font-medium min-w-0 text-left"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Folder
                        size={14}
                        className="shrink-0"
                        style={{
                          color: isActive ? "currentColor" : collection.color,
                        }}
                      />
                      <span className="truncate">{collection.name}</span>
                    </span>
                    <span
                      className={`text-[11px] tabular-nums shrink-0 group-hover:hidden ${
                        isActive ? "opacity-80" : "text-[var(--m)]"
                      }`}
                    >
                      {collection.linkCount}
                    </span>
                  </button>

                  <div className="hidden group-hover:flex items-center pr-1 gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditCollection(collection)}
                      aria-label={`Edit ${collection.name}`}
                      className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10"
                    >
                      <Pencil size={11} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onDeleteCollection(collection.collectionId)
                      }
                      aria-label={`Delete ${collection.name}`}
                      className="p-1 rounded hover:bg-red-500/20 hover:text-red-500"
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Tags */}
      {tags.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 px-2.5">
            <Tag size={12} className="text-[var(--m)]" />
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--m)]">
              Tags
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 px-2 max-h-48 overflow-y-auto styled-scrollbar">
            {tags.map((tag) => {
              const isActive =
                selectedTagName?.toLowerCase() === tag.name.toLowerCase();
              return (
                <button
                  key={tag.tagId}
                  type="button"
                  onClick={() => onSelectTag(tag.name)}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                    isActive
                      ? "bg-[var(--p)] text-[var(--pt)] border-[var(--p)]"
                      : "bg-[var(--s)] text-[var(--b)] border-[var(--h)] hover:text-[var(--i)] hover:border-[var(--m)]"
                  }`}
                >
                  <span>#{tag.name}</span>
                  <span className={isActive ? "opacity-75" : "text-[var(--m)]"}>
                    {tag.linkCount}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}
