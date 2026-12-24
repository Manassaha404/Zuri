"use client";

import { useState } from "react";
import {
  ExternalLink,
  Folder,
  Globe,
  Pencil,
  RefreshCw,
  Star,
  StickyNote,
  Trash2,
} from "lucide-react";
import type { SavedLinkItem } from "@/hook/links";
import type { LinkViewMode } from "@/store/linkStore";
import { formatShortDate } from "@/lib/links";

interface LinkCardProps {
  link: SavedLinkItem;
  viewMode: LinkViewMode;
  onToggleFavorite: (linkId: string) => void;
  onRefreshMetadata: (linkId: string) => Promise<unknown>;
  onEdit: (link: SavedLinkItem) => void;
  onDelete: (linkId: string) => void;
  onSelectTag: (tagName: string) => void;
  onSelectCollection: (collectionId: string) => void;
}

export function LinkCard({
  link,
  viewMode,
  onToggleFavorite,
  onRefreshMetadata,
  onEdit,
  onDelete,
  onSelectTag,
  onSelectCollection,
}: LinkCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [faviconFailed, setFaviconFailed] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await onRefreshMetadata(link.linkId);
      setImgFailed(false);
      setFaviconFailed(false);
    } finally {
      setIsRefreshing(false);
    }
  };

  if (viewMode === "list") {
    return (
      <article className="group flex flex-col sm:flex-row sm:items-center gap-3 p-3.5 rounded-xl border border-[var(--h)] bg-[var(--bg)] hover:bg-[var(--s)]/60 transition-colors">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className="w-8 h-8 rounded-lg border border-[var(--h)] bg-[var(--s)] flex items-center justify-center shrink-0 mt-0.5 overflow-hidden">
            {link.faviconUrl && !faviconFailed ? (
              <img
                src={link.faviconUrl}
                alt=""
                onError={() => setFaviconFailed(true)}
                className="w-4 h-4 object-contain"
              />
            ) : (
              <Globe size={14} className="text-[var(--m)]" />
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2 min-w-0">
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-semibold text-[var(--i)] hover:underline truncate"
              >
                {link.title}
              </a>
              <span className="text-[11px] text-[var(--m)] shrink-0 hidden sm:inline">
                {link.domain}
              </span>
            </div>

            {link.note && (
              <p className="text-xs text-[var(--b)] flex items-center gap-1.5 truncate">
                <StickyNote size={12} className="text-[var(--m)] shrink-0" />
                <span className="truncate">{link.note}</span>
              </p>
            )}

            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {link.collectionName && link.collectionId && (
                <button
                  type="button"
                  onClick={() => onSelectCollection(link.collectionId!)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border border-[var(--h)] bg-[var(--s)] text-[var(--b)] hover:text-[var(--i)]"
                >
                  <Folder
                    size={10}
                    style={{ color: link.collectionColor || undefined }}
                  />
                  <span>{link.collectionName}</span>
                </button>
              )}
              {link.tags.map((tag) => (
                <button
                  key={tag.tagId}
                  type="button"
                  onClick={() => onSelectTag(tag.name)}
                  className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[var(--s)] border border-[var(--h)] text-[var(--m)] hover:text-[var(--i)]"
                >
                  #{tag.name}
                </button>
              ))}
              <span className="text-[10px] text-[var(--m)]">
                {formatShortDate(link.createdAt)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
          <ActionButton
            active={link.isFavorite}
            activeClass="text-amber-500"
            title={link.isFavorite ? "Remove favorite" : "Favorite"}
            onClick={() => onToggleFavorite(link.linkId)}
          >
            <Star size={14} fill={link.isFavorite ? "currentColor" : "none"} />
          </ActionButton>
          <ActionButton title="Edit link" onClick={() => onEdit(link)}>
            <Pencil size={14} />
          </ActionButton>
          <ActionButton
            title="Delete link"
            onClick={() => onDelete(link.linkId)}
            className="hover:text-red-500"
          >
            <Trash2 size={14} />
          </ActionButton>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col rounded-2xl border border-[var(--h)] bg-[var(--bg)] overflow-hidden hover:border-[var(--m)] transition-colors">
      {/* Preview image header */}
      <a
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        className="relative block aspect-[16/9] w-full bg-[var(--s)] border-b border-[var(--h)] overflow-hidden"
      >
        {link.previewImageUrl && !imgFailed ? (
          <img
            src={link.previewImageUrl}
            alt={link.title}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-[var(--m)] px-4">
            {link.faviconUrl && !faviconFailed ? (
              <img
                src={link.faviconUrl}
                alt=""
                onError={() => setFaviconFailed(true)}
                className="w-8 h-8 object-contain"
              />
            ) : (
              <Globe size={24} />
            )}
            <span className="text-xs font-medium truncate max-w-full">
              {link.domain}
            </span>
          </div>
        )}
      </a>

      {/* Body */}
      <div className="flex-1 flex flex-col p-3.5 gap-2 min-w-0">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            {link.faviconUrl && !faviconFailed ? (
              <img
                src={link.faviconUrl}
                alt=""
                onError={() => setFaviconFailed(true)}
                className="w-3.5 h-3.5 object-contain shrink-0 rounded-sm"
              />
            ) : (
              <Globe size={12} className="text-[var(--m)] shrink-0" />
            )}
            <span className="text-[11px] font-medium text-[var(--m)] truncate">
              {link.domain}
            </span>
          </div>
          <span className="text-[10px] text-[var(--m)] shrink-0">
            {formatShortDate(link.createdAt)}
          </span>
        </div>

        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-semibold leading-snug line-clamp-2 text-[var(--i)] hover:underline"
        >
          {link.title}
        </a>

        {link.description && (
          <p className="text-xs text-[var(--b)] line-clamp-2 leading-relaxed">
            {link.description}
          </p>
        )}

        {link.note && (
          <div className="rounded-lg bg-[var(--s)] border border-[var(--h)] px-2.5 py-1.5 text-[11px] text-[var(--b)] flex items-start gap-1.5">
            <StickyNote size={12} className="text-[var(--m)] shrink-0 mt-0.5" />
            <span className="line-clamp-2">{link.note}</span>
          </div>
        )}

        {/* Tags & collection */}
        {(link.collectionName || link.tags.length > 0) && (
          <div className="flex flex-wrap items-center gap-1.5 mt-auto pt-1">
            {link.collectionName && link.collectionId && (
              <button
                type="button"
                onClick={() => onSelectCollection(link.collectionId!)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border border-[var(--h)] bg-[var(--s)] text-[var(--b)] hover:text-[var(--i)] transition-colors"
              >
                <Folder
                  size={10}
                  style={{ color: link.collectionColor || undefined }}
                />
                <span className="truncate max-w-[110px]">
                  {link.collectionName}
                </span>
              </button>
            )}
            {link.tags.slice(0, 4).map((tag) => (
              <button
                key={tag.tagId}
                type="button"
                onClick={() => onSelectTag(tag.name)}
                className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[var(--s)] border border-[var(--h)] text-[var(--m)] hover:text-[var(--i)] transition-colors"
              >
                #{tag.name}
              </button>
            ))}
            {link.tags.length > 4 && (
              <span className="text-[10px] text-[var(--m)]">
                +{link.tags.length - 4}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Footer actions */}
      <div className="flex items-center justify-between gap-1 px-3 py-2 border-t border-[var(--h)] bg-[var(--s)]/40">
        <div className="flex items-center gap-0.5">
          <ActionButton
            active={link.isFavorite}
            activeClass="text-amber-500"
            title={link.isFavorite ? "Remove favorite" : "Favorite"}
            onClick={() => onToggleFavorite(link.linkId)}
          >
            <Star size={14} fill={link.isFavorite ? "currentColor" : "none"} />
          </ActionButton>
        </div>

        <div className="flex items-center gap-0.5">
          <ActionButton
            title="Re-fetch metadata"
            onClick={() => void handleRefresh()}
          >
            <RefreshCw
              size={13}
              className={isRefreshing ? "animate-spin" : ""}
            />
          </ActionButton>
          <ActionButton title="Edit link" onClick={() => onEdit(link)}>
            <Pencil size={13} />
          </ActionButton>
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            title="Open link"
            className="p-1.5 rounded-lg text-[var(--m)] hover:text-[var(--i)] hover:bg-[var(--s)] transition-colors"
          >
            <ExternalLink size={13} />
          </a>
          <ActionButton
            title="Delete link"
            onClick={() => onDelete(link.linkId)}
            className="hover:text-red-500"
          >
            <Trash2 size={13} />
          </ActionButton>
        </div>
      </div>
    </article>
  );
}

function ActionButton({
  children,
  onClick,
  title,
  active,
  activeClass,
  className = "",
}: {
  children: React.ReactNode;
  onClick: () => void;
  title: string;
  active?: boolean;
  activeClass?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className={`p-1.5 rounded-lg hover:bg-[var(--s)] transition-colors ${
        active && activeClass
          ? activeClass
          : "text-[var(--m)] hover:text-[var(--i)]"
      } ${className}`}
    >
      {children}
    </button>
  );
}
