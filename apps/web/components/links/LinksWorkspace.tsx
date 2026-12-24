"use client";

import { useState } from "react";
import {
  ChevronDown,
  LayoutGrid,
  Link2,
  List,
  Loader2,
  Search,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useUIStore, useInitUIStore } from "@/store/uiStore";
import type { LinkSortBy } from "@/store/linkStore";
import {
  useLinks,
  type LinkCollectionItem,
  type SavedLinkItem,
} from "@/hook/links";
import { QuickPasteBar } from "./QuickPasteBar";
import { LinksSidebarNav } from "./LinksSidebarNav";
import { LinkCard } from "./LinkCard";
import { LinkEditModal } from "./LinkEditModal";
import { CollectionModal } from "./CollectionModal";

export function LinksWorkspace() {
  useInitUIStore();
  const { darkMode, toggleTheme } = useUIStore();

  const {
    filteredLinks,
    collections,
    tags,
    stats,
    isLoading,
    error,
    viewMode,
    activeFilter,
    selectedCollectionId,
    selectedTagName,
    searchQuery,
    sortBy,
    setViewMode,
    setActiveFilter,
    selectCollection,
    selectTag,
    setSearchQuery,
    setSortBy,
    resetFilters,
    checkDuplicate,
    fetchMetadata,
    createLink,
    updateLink,
    deleteLink,
    refreshMetadata,
    toggleFavorite,
    createCollection,
    updateCollection,
    deleteCollection,
  } = useLinks();

  const [editingLink, setEditingLink] = useState<SavedLinkItem | null>(null);
  const [collectionModalOpen, setCollectionModalOpen] = useState(false);
  const [editingCollection, setEditingCollection] =
    useState<LinkCollectionItem | null>(null);

  const activeCollection = collections.find(
    (c) => c.collectionId === selectedCollectionId,
  );

  const headingLabel = activeCollection
    ? activeCollection.name
    : selectedTagName
      ? `#${selectedTagName}`
      : activeFilter === "favorites"
        ? "Favorites"
        : "All Links";

  const hasActiveFilter =
    Boolean(selectedCollectionId) ||
    Boolean(selectedTagName) ||
    activeFilter !== "all" ||
    searchQuery.trim().length > 0;

  return (
    <div className="min-h-full w-full bg-[var(--bg)] text-[var(--i)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-5 sm:py-6 space-y-5">
        {/* Workspace Header */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--h)] bg-[var(--s)] shrink-0">
              <Link2 size={18} className="text-[var(--i)]" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-semibold tracking-[-0.025em] text-[var(--i)] truncate">
                Links
              </h1>
              <p className="text-xs text-[var(--m)] truncate">
                Save, organize, and search web links with automatic metadata and
                duplicate detection.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="badge-pill text-[var(--m)] bg-[var(--s)]">
              {stats.total} saved
            </span>
            <ThemeToggle darkMode={darkMode} onToggle={toggleTheme} />
          </div>
        </header>

        {/* One-Paste Quick Save Bar */}
        <QuickPasteBar
          collections={collections}
          defaultCollectionId={selectedCollectionId}
          onFetchMetadata={fetchMetadata}
          onCheckDuplicate={checkDuplicate}
          onSave={createLink}
          onEditExisting={(link) => setEditingLink(link)}
        />

        {/* Main Content Grid: Rail + Toolbar + Cards */}
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          <LinksSidebarNav
            activeFilter={activeFilter}
            selectedCollectionId={selectedCollectionId}
            selectedTagName={selectedTagName}
            collections={collections}
            tags={tags}
            stats={stats}
            onSelectFilter={setActiveFilter}
            onSelectCollection={selectCollection}
            onSelectTag={selectTag}
            onCreateCollection={() => {
              setEditingCollection(null);
              setCollectionModalOpen(true);
            }}
            onEditCollection={(col) => {
              setEditingCollection(col);
              setCollectionModalOpen(true);
            }}
            onDeleteCollection={(id) => void deleteCollection(id)}
          />

          <section className="flex-1 w-full min-w-0 space-y-4">
            {/* Search, Sort & View Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="text-base font-semibold tracking-[-0.02em] text-[var(--i)] truncate">
                  {headingLabel}
                </h2>
                <span className="text-xs text-[var(--m)] tabular-nums shrink-0">
                  ({filteredLinks.length})
                </span>
                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-[11px] font-medium text-[var(--m)] hover:text-[var(--i)] underline shrink-0"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                <div className="relative flex-1 sm:w-64 min-w-[180px]">
                  <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--m)] pointer-events-none"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search title, URL, tag, note..."
                    className="w-full h-9 pl-9 pr-8 rounded-lg border border-[var(--h)] bg-[var(--s)] text-xs text-[var(--i)] placeholder:text-[var(--m)] focus:outline-none focus:border-[var(--p)]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Clear search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-[var(--m)] hover:text-[var(--i)]"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                <div className="relative shrink-0">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as LinkSortBy)}
                    aria-label="Sort links"
                    className="appearance-none h-9 pl-3 pr-8 rounded-lg border border-[var(--h)] bg-[var(--s)] text-xs font-medium text-[var(--i)] focus:outline-none focus:border-[var(--p)] cursor-pointer"
                  >
                    <option
                      value="newest"
                      className="bg-[var(--surface-card)] text-[var(--i)]"
                    >
                      Newest
                    </option>
                    <option
                      value="oldest"
                      className="bg-[var(--surface-card)] text-[var(--i)]"
                    >
                      Oldest
                    </option>
                    <option
                      value="title"
                      className="bg-[var(--surface-card)] text-[var(--i)]"
                    >
                      Title A-Z
                    </option>
                  </select>
                  <ChevronDown
                    size={14}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--m)] pointer-events-none"
                  />
                </div>

                <div className="inline-flex items-center p-0.5 rounded-lg border border-[var(--h)] bg-[var(--s)] shrink-0">
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    aria-label="Grid view"
                    className={`p-1.5 rounded-md transition-colors ${
                      viewMode === "grid"
                        ? "bg-[var(--p)] text-[var(--pt)]"
                        : "text-[var(--m)] hover:text-[var(--i)]"
                    }`}
                  >
                    <LayoutGrid size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    aria-label="List view"
                    className={`p-1.5 rounded-md transition-colors ${
                      viewMode === "list"
                        ? "bg-[var(--p)] text-[var(--pt)]"
                        : "text-[var(--m)] hover:text-[var(--i)]"
                    }`}
                  >
                    <List size={14} />
                  </button>
                </div>
              </div>
            </div>

            {/* Links Grid / List / States */}
            {error && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-xs text-red-500">
                {error}
              </div>
            )}

            {isLoading ? (
              <div className="flex items-center justify-center py-20 text-[var(--m)]">
                <Loader2 size={22} className="animate-spin" />
              </div>
            ) : filteredLinks.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--h)] bg-[var(--s)]/40 px-6 py-16 text-center space-y-2">
                <div className="h-11 w-11 rounded-xl border border-[var(--h)] bg-[var(--bg)] flex items-center justify-center text-[var(--m)]">
                  <Link2 size={20} />
                </div>
                <p className="text-sm font-semibold text-[var(--i)]">
                  {hasActiveFilter ? "No matching links" : "No links saved yet"}
                </p>
                <p className="text-xs text-[var(--m)] max-w-sm">
                  {hasActiveFilter
                    ? "Try adjusting your search query, collection, or filter."
                    : "Paste any URL above to auto-fetch its title, description, favicon, and preview image."}
                </p>
              </div>
            ) : viewMode === "grid" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredLinks.map((link) => (
                  <LinkCard
                    key={link.linkId}
                    link={link}
                    viewMode="grid"
                    onToggleFavorite={(id) => void toggleFavorite(id)}
                    onRefreshMetadata={refreshMetadata}
                    onEdit={(l) => setEditingLink(l)}
                    onDelete={(id) => void deleteLink(id)}
                    onSelectTag={(tag) => selectTag(tag)}
                    onSelectCollection={(colId) => selectCollection(colId)}
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredLinks.map((link) => (
                  <LinkCard
                    key={link.linkId}
                    link={link}
                    viewMode="list"
                    onToggleFavorite={(id) => void toggleFavorite(id)}
                    onRefreshMetadata={refreshMetadata}
                    onEdit={(l) => setEditingLink(l)}
                    onDelete={(id) => void deleteLink(id)}
                    onSelectTag={(tag) => selectTag(tag)}
                    onSelectCollection={(colId) => selectCollection(colId)}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Modals */}
      <LinkEditModal
        isOpen={Boolean(editingLink)}
        link={editingLink}
        collections={collections}
        allTags={tags}
        onClose={() => setEditingLink(null)}
        onFetchMetadata={fetchMetadata}
        onSave={updateLink}
        onDelete={deleteLink}
      />

      <CollectionModal
        isOpen={collectionModalOpen}
        collection={editingCollection}
        onClose={() => {
          setCollectionModalOpen(false);
          setEditingCollection(null);
        }}
        onSave={async (input) => {
          if (input.collectionId) {
            await updateCollection({
              collectionId: input.collectionId,
              name: input.name,
              description: input.description,
              color: input.color,
            });
          } else {
            await createCollection({
              name: input.name,
              description: input.description,
              color: input.color,
            });
          }
        }}
      />
    </div>
  );
}
