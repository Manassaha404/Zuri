import { db } from "@repo/database";
import {
  linkCollections,
  linkTags,
  savedLinks,
  savedLinkTags,
} from "@repo/database/models";
import { AppError } from "@repo/error";
import { and, asc, desc, eq, inArray, ne } from "drizzle-orm";
import { fetchUrlMetadata, type LinkMetadata } from "./metadata";
import { normalizeLinkUrl } from "./urlUtils";

export interface LinkTagSummary {
  tagId: string;
  name: string;
  color: string;
}

export interface LinkItem {
  linkId: string;
  userId: string;
  collectionId: string | null;
  collectionName: string | null;
  collectionColor: string | null;
  url: string;
  normalizedUrl: string;
  domain: string;
  title: string;
  description: string | null;
  faviconUrl: string | null;
  previewImageUrl: string | null;
  note: string | null;
  isFavorite: boolean;
  createdAt: Date;
  updatedAt: Date;
  tags: LinkTagSummary[];
}

export interface LinkFilters {
  search?: string;
  collectionId?: string | null;
  tagId?: string;
  tagName?: string;
  favoritesOnly?: boolean;
}

export interface CreateLinkInput {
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
}

export interface UpdateLinkInput {
  linkId: string;
  url?: string;
  title?: string;
  description?: string | null;
  faviconUrl?: string | null;
  previewImageUrl?: string | null;
  note?: string | null;
  collectionId?: string | null;
  tags?: string[];
  isFavorite?: boolean;
}

export interface CreateCollectionInput {
  name: string;
  description?: string | null;
  color?: string;
  icon?: string;
}

export interface UpdateCollectionInput {
  collectionId: string;
  name?: string;
  description?: string | null;
  color?: string;
  icon?: string;
}

export interface CreateTagInput {
  name: string;
  color?: string;
}

export interface UpdateTagInput {
  tagId: string;
  name?: string;
  color?: string;
}

const DEFAULT_TAG_COLORS = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
  "#64748b",
];

function normalizeTagName(raw: string): string {
  return raw.trim().toLowerCase().replace(/^#+/, "").replace(/\s+/g, " ");
}

function pickTagColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % DEFAULT_TAG_COLORS.length;
  }
  return DEFAULT_TAG_COLORS[Math.abs(hash)] || "#64748b";
}

export default class LinkService {
  // Fetch metadata preview for a pasted URL without saving it
  async fetchMetadata(rawUrl: string): Promise<LinkMetadata> {
    try {
      return await fetchUrlMetadata(rawUrl);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Invalid URL provided";
      throw new AppError("BAD_REQUEST", message);
    }
  }

  // Check if a normalized URL already exists for the user (ignores tracking params)
  async checkDuplicate(userId: string, rawUrl: string) {
    let normalized: ReturnType<typeof normalizeLinkUrl>;
    try {
      normalized = normalizeLinkUrl(rawUrl);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Invalid URL provided";
      throw new AppError("BAD_REQUEST", message);
    }

    const [existing] = await db
      .select()
      .from(savedLinks)
      .where(
        and(
          eq(savedLinks.userId, userId),
          eq(savedLinks.normalizedUrl, normalized.normalizedUrl),
        ),
      )
      .limit(1);

    if (!existing) {
      return {
        isDuplicate: false,
        normalizedUrl: normalized.normalizedUrl,
        domain: normalized.domain,
        existingLink: null,
      };
    }

    const hydrated = await this.hydrateLinks(userId, [existing]);
    return {
      isDuplicate: true,
      normalizedUrl: normalized.normalizedUrl,
      domain: normalized.domain,
      existingLink: hydrated[0] || null,
    };
  }

  // Return full workspace data: links, collections, tags, and summary counts
  async getWorkspace(userId: string) {
    const [rawLinks, collections, tags] = await Promise.all([
      db
        .select()
        .from(savedLinks)
        .where(eq(savedLinks.userId, userId))
        .orderBy(desc(savedLinks.createdAt)),
      db
        .select()
        .from(linkCollections)
        .where(eq(linkCollections.userId, userId))
        .orderBy(asc(linkCollections.name)),
      db
        .select()
        .from(linkTags)
        .where(eq(linkTags.userId, userId))
        .orderBy(asc(linkTags.name)),
    ]);

    const links = await this.hydrateLinks(userId, rawLinks, collections, tags);

    // Count links per collection and per tag
    const collectionCounts = new Map<string, number>();
    const tagCounts = new Map<string, number>();
    let favorites = 0;

    for (const link of links) {
      if (link.collectionId) {
        collectionCounts.set(
          link.collectionId,
          (collectionCounts.get(link.collectionId) || 0) + 1,
        );
      }
      for (const tag of link.tags) {
        tagCounts.set(tag.tagId, (tagCounts.get(tag.tagId) || 0) + 1);
      }
      if (link.isFavorite) favorites += 1;
    }

    return {
      links,
      collections: collections.map((c) => ({
        ...c,
        linkCount: collectionCounts.get(c.collectionId) || 0,
      })),
      tags: tags.map((t) => ({
        ...t,
        linkCount: tagCounts.get(t.tagId) || 0,
      })),
      stats: {
        total: links.length,
        favorites,
      },
    };
  }

  // Filter and search saved links by title, URL, tag, and personal note
  async listLinks(
    userId: string,
    filters: LinkFilters = {},
  ): Promise<LinkItem[]> {
    const rawLinks = await db
      .select()
      .from(savedLinks)
      .where(eq(savedLinks.userId, userId))
      .orderBy(desc(savedLinks.createdAt));

    let links = await this.hydrateLinks(userId, rawLinks);

    if (filters.collectionId) {
      links = links.filter((l) => l.collectionId === filters.collectionId);
    }

    if (filters.favoritesOnly) {
      links = links.filter((l) => l.isFavorite);
    }

    if (filters.tagId) {
      links = links.filter((l) =>
        l.tags.some((t) => t.tagId === filters.tagId),
      );
    }

    if (filters.tagName) {
      const target = normalizeTagName(filters.tagName);
      links = links.filter((l) =>
        l.tags.some((t) => normalizeTagName(t.name) === target),
      );
    }

    if (filters.search && filters.search.trim().length > 0) {
      const q = filters.search.trim().toLowerCase();
      links = links.filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          l.url.toLowerCase().includes(q) ||
          l.domain.toLowerCase().includes(q) ||
          (l.description?.toLowerCase().includes(q) ?? false) ||
          (l.note?.toLowerCase().includes(q) ?? false) ||
          l.tags.some((t) => t.name.toLowerCase().includes(q)),
      );
    }

    return links;
  }

  async getLinkById(linkId: string, userId: string): Promise<LinkItem> {
    const [existing] = await db
      .select()
      .from(savedLinks)
      .where(and(eq(savedLinks.linkId, linkId), eq(savedLinks.userId, userId)))
      .limit(1);

    if (!existing) {
      throw new AppError("NOT_FOUND", "Link not found");
    }

    const [hydrated] = await this.hydrateLinks(userId, [existing]);
    if (!hydrated) {
      throw new AppError("NOT_FOUND", "Link not found");
    }
    return hydrated;
  }

  // Save a new link with duplicate detection and optional metadata auto-fetch
  async createLink(userId: string, input: CreateLinkInput): Promise<LinkItem> {
    let normalized: ReturnType<typeof normalizeLinkUrl>;
    try {
      normalized = normalizeLinkUrl(input.url);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Invalid URL provided";
      throw new AppError("BAD_REQUEST", message);
    }

    // Duplicate detection ignoring tracking params
    const [duplicate] = await db
      .select()
      .from(savedLinks)
      .where(
        and(
          eq(savedLinks.userId, userId),
          eq(savedLinks.normalizedUrl, normalized.normalizedUrl),
        ),
      )
      .limit(1);

    if (duplicate) {
      throw new AppError(
        "CONFLICT",
        `This link is already saved as "${duplicate.title}"`,
      );
    }

    // Validate target collection ownership if provided
    if (input.collectionId) {
      const [col] = await db
        .select({ collectionId: linkCollections.collectionId })
        .from(linkCollections)
        .where(
          and(
            eq(linkCollections.collectionId, input.collectionId),
            eq(linkCollections.userId, userId),
          ),
        )
        .limit(1);
      if (!col) {
        throw new AppError("NOT_FOUND", "Collection not found");
      }
    }

    // Auto-fetch metadata when any display field is omitted
    const shouldFetch =
      input.autoFetch !== false &&
      (!input.title?.trim() ||
        input.description === undefined ||
        input.faviconUrl === undefined ||
        input.previewImageUrl === undefined);

    const fetched = shouldFetch ? await fetchUrlMetadata(normalized.url) : null;

    const title = input.title?.trim() || fetched?.title || normalized.domain;
    const description =
      input.description !== undefined
        ? input.description?.trim() || null
        : (fetched?.description ?? null);
    const faviconUrl =
      input.faviconUrl !== undefined
        ? input.faviconUrl?.trim() || null
        : (fetched?.faviconUrl ??
          `https://www.google.com/s2/favicons?domain=${encodeURIComponent(normalized.domain)}&sz=64`);
    const previewImageUrl =
      input.previewImageUrl !== undefined
        ? input.previewImageUrl?.trim() || null
        : (fetched?.previewImageUrl ?? null);

    const [created] = await db
      .insert(savedLinks)
      .values({
        userId,
        collectionId: input.collectionId ?? null,
        url: normalized.url,
        normalizedUrl: normalized.normalizedUrl,
        domain: normalized.domain,
        title,
        description,
        faviconUrl,
        previewImageUrl,
        note: input.note?.trim() || null,
        isFavorite: input.isFavorite ?? false,
      })
      .returning();

    if (!created) {
      throw new AppError("INTERNAL_SERVER_ERROR", "Failed to save link");
    }

    if (input.tags && input.tags.length > 0) {
      await this.syncLinkTags(userId, created.linkId, input.tags);
    }

    return await this.getLinkById(created.linkId, userId);
  }

  // Edit link fields, manual metadata overrides, collection, tags, or status
  async updateLink(userId: string, input: UpdateLinkInput): Promise<LinkItem> {
    const [existing] = await db
      .select()
      .from(savedLinks)
      .where(
        and(eq(savedLinks.linkId, input.linkId), eq(savedLinks.userId, userId)),
      )
      .limit(1);

    if (!existing) {
      throw new AppError("NOT_FOUND", "Link not found");
    }

    const patch: Partial<typeof savedLinks.$inferInsert> = {};

    if (input.url !== undefined) {
      let normalized: ReturnType<typeof normalizeLinkUrl>;
      try {
        normalized = normalizeLinkUrl(input.url);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Invalid URL provided";
        throw new AppError("BAD_REQUEST", message);
      }

      const [duplicate] = await db
        .select({ linkId: savedLinks.linkId, title: savedLinks.title })
        .from(savedLinks)
        .where(
          and(
            eq(savedLinks.userId, userId),
            eq(savedLinks.normalizedUrl, normalized.normalizedUrl),
            ne(savedLinks.linkId, input.linkId),
          ),
        )
        .limit(1);

      if (duplicate) {
        throw new AppError(
          "CONFLICT",
          `Another saved link already points to this URL ("${duplicate.title}")`,
        );
      }

      patch.url = normalized.url;
      patch.normalizedUrl = normalized.normalizedUrl;
      patch.domain = normalized.domain;
    }

    if (input.collectionId !== undefined) {
      if (input.collectionId !== null) {
        const [col] = await db
          .select({ collectionId: linkCollections.collectionId })
          .from(linkCollections)
          .where(
            and(
              eq(linkCollections.collectionId, input.collectionId),
              eq(linkCollections.userId, userId),
            ),
          )
          .limit(1);
        if (!col) {
          throw new AppError("NOT_FOUND", "Collection not found");
        }
      }
      patch.collectionId = input.collectionId;
    }

    if (input.title !== undefined) {
      const trimmed = input.title.trim();
      if (!trimmed) {
        throw new AppError("BAD_REQUEST", "Title cannot be empty");
      }
      patch.title = trimmed;
    }
    if (input.description !== undefined) {
      patch.description = input.description?.trim() || null;
    }
    if (input.faviconUrl !== undefined) {
      patch.faviconUrl = input.faviconUrl?.trim() || null;
    }
    if (input.previewImageUrl !== undefined) {
      patch.previewImageUrl = input.previewImageUrl?.trim() || null;
    }
    if (input.note !== undefined) {
      patch.note = input.note?.trim() || null;
    }
    if (input.isFavorite !== undefined) {
      patch.isFavorite = input.isFavorite;
    }

    if (Object.keys(patch).length > 0) {
      patch.updatedAt = new Date();
      await db
        .update(savedLinks)
        .set(patch)
        .where(
          and(
            eq(savedLinks.linkId, input.linkId),
            eq(savedLinks.userId, userId),
          ),
        );
    }

    if (input.tags !== undefined) {
      await this.syncLinkTags(userId, input.linkId, input.tags);
    }

    return await this.getLinkById(input.linkId, userId);
  }

  // Re-fetch metadata from the saved URL and update display fields
  async refreshMetadata(linkId: string, userId: string): Promise<LinkItem> {
    const existing = await this.getLinkById(linkId, userId);
    const metadata = await fetchUrlMetadata(existing.url);

    await db
      .update(savedLinks)
      .set({
        title: metadata.title || existing.title,
        description: metadata.description ?? existing.description,
        faviconUrl: metadata.faviconUrl ?? existing.faviconUrl,
        previewImageUrl: metadata.previewImageUrl ?? existing.previewImageUrl,
        updatedAt: new Date(),
      })
      .where(and(eq(savedLinks.linkId, linkId), eq(savedLinks.userId, userId)));

    return await this.getLinkById(linkId, userId);
  }

  async toggleFavorite(linkId: string, userId: string): Promise<LinkItem> {
    const existing = await this.getLinkById(linkId, userId);
    return await this.updateLink(userId, {
      linkId,
      isFavorite: !existing.isFavorite,
    });
  }

  async deleteLink(linkId: string, userId: string) {
    const [deleted] = await db
      .delete(savedLinks)
      .where(and(eq(savedLinks.linkId, linkId), eq(savedLinks.userId, userId)))
      .returning({ linkId: savedLinks.linkId });

    if (!deleted) {
      throw new AppError("NOT_FOUND", "Link not found");
    }

    return { deleted: true, linkId: deleted.linkId };
  }

  // Collections CRUD
  async listCollections(userId: string) {
    return await db
      .select()
      .from(linkCollections)
      .where(eq(linkCollections.userId, userId))
      .orderBy(asc(linkCollections.name));
  }

  async createCollection(userId: string, input: CreateCollectionInput) {
    const name = input.name.trim();
    if (!name) {
      throw new AppError("BAD_REQUEST", "Collection name is required");
    }
    const [created] = await db
      .insert(linkCollections)
      .values({
        userId,
        name,
        description: input.description?.trim() || null,
        color: input.color || "#3b82f6",
        icon: input.icon || "folder",
      })
      .returning();

    if (!created) {
      throw new AppError(
        "INTERNAL_SERVER_ERROR",
        "Failed to create collection",
      );
    }
    return { ...created, linkCount: 0 };
  }

  async updateCollection(userId: string, input: UpdateCollectionInput) {
    const [existing] = await db
      .select()
      .from(linkCollections)
      .where(
        and(
          eq(linkCollections.collectionId, input.collectionId),
          eq(linkCollections.userId, userId),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new AppError("NOT_FOUND", "Collection not found");
    }

    const patch: Partial<typeof linkCollections.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (input.name !== undefined) {
      const trimmed = input.name.trim();
      if (!trimmed) {
        throw new AppError("BAD_REQUEST", "Collection name cannot be empty");
      }
      patch.name = trimmed;
    }
    if (input.description !== undefined) {
      patch.description = input.description?.trim() || null;
    }
    if (input.color !== undefined) patch.color = input.color;
    if (input.icon !== undefined) patch.icon = input.icon;

    const [updated] = await db
      .update(linkCollections)
      .set(patch)
      .where(
        and(
          eq(linkCollections.collectionId, input.collectionId),
          eq(linkCollections.userId, userId),
        ),
      )
      .returning();

    return updated;
  }

  async deleteCollection(collectionId: string, userId: string) {
    const [deleted] = await db
      .delete(linkCollections)
      .where(
        and(
          eq(linkCollections.collectionId, collectionId),
          eq(linkCollections.userId, userId),
        ),
      )
      .returning({ collectionId: linkCollections.collectionId });

    if (!deleted) {
      throw new AppError("NOT_FOUND", "Collection not found");
    }
    return { deleted: true, collectionId: deleted.collectionId };
  }

  // Tags CRUD
  async listTags(userId: string) {
    return await db
      .select()
      .from(linkTags)
      .where(eq(linkTags.userId, userId))
      .orderBy(asc(linkTags.name));
  }

  async createTag(userId: string, input: CreateTagInput) {
    const name = normalizeTagName(input.name);
    if (!name) {
      throw new AppError("BAD_REQUEST", "Tag name is required");
    }

    const [existing] = await db
      .select()
      .from(linkTags)
      .where(and(eq(linkTags.userId, userId), eq(linkTags.name, name)))
      .limit(1);

    if (existing) {
      return { ...existing, linkCount: 0 };
    }

    const [created] = await db
      .insert(linkTags)
      .values({
        userId,
        name,
        color: input.color || pickTagColor(name),
      })
      .returning();

    if (!created) {
      throw new AppError("INTERNAL_SERVER_ERROR", "Failed to create tag");
    }
    return { ...created, linkCount: 0 };
  }

  async updateTag(userId: string, input: UpdateTagInput) {
    const [existing] = await db
      .select()
      .from(linkTags)
      .where(and(eq(linkTags.tagId, input.tagId), eq(linkTags.userId, userId)))
      .limit(1);

    if (!existing) {
      throw new AppError("NOT_FOUND", "Tag not found");
    }

    const patch: Partial<typeof linkTags.$inferInsert> = {};
    if (input.name !== undefined) {
      const name = normalizeTagName(input.name);
      if (!name) {
        throw new AppError("BAD_REQUEST", "Tag name cannot be empty");
      }
      patch.name = name;
    }
    if (input.color !== undefined) patch.color = input.color;

    if (Object.keys(patch).length === 0) return existing;

    const [updated] = await db
      .update(linkTags)
      .set(patch)
      .where(and(eq(linkTags.tagId, input.tagId), eq(linkTags.userId, userId)))
      .returning();

    return updated;
  }

  async deleteTag(tagId: string, userId: string) {
    const [deleted] = await db
      .delete(linkTags)
      .where(and(eq(linkTags.tagId, tagId), eq(linkTags.userId, userId)))
      .returning({ tagId: linkTags.tagId });

    if (!deleted) {
      throw new AppError("NOT_FOUND", "Tag not found");
    }
    return { deleted: true, tagId: deleted.tagId };
  }

  // Upsert tags by name and replace link tag associations
  private async syncLinkTags(
    userId: string,
    linkId: string,
    rawNames: string[],
  ) {
    const uniqueNames = Array.from(
      new Set(rawNames.map(normalizeTagName).filter((n) => n.length > 0)),
    );

    await db.delete(savedLinkTags).where(eq(savedLinkTags.linkId, linkId));
    if (uniqueNames.length === 0) return;

    const existingTags = await db
      .select()
      .from(linkTags)
      .where(
        and(eq(linkTags.userId, userId), inArray(linkTags.name, uniqueNames)),
      );

    const byName = new Map(existingTags.map((t) => [t.name, t]));
    const missingNames = uniqueNames.filter((name) => !byName.has(name));

    if (missingNames.length > 0) {
      const inserted = await db
        .insert(linkTags)
        .values(
          missingNames.map((name) => ({
            userId,
            name,
            color: pickTagColor(name),
          })),
        )
        .onConflictDoNothing()
        .returning();

      for (const tag of inserted) {
        byName.set(tag.name, tag);
      }
    }

    const relations = uniqueNames
      .map((name) => byName.get(name))
      .filter((t): t is typeof linkTags.$inferSelect => Boolean(t))
      .map((tag) => ({ linkId, tagId: tag.tagId }));

    if (relations.length > 0) {
      await db.insert(savedLinkTags).values(relations).onConflictDoNothing();
    }
  }

  // Attach collection metadata and tags array to raw saved link rows
  private async hydrateLinks(
    userId: string,
    rawLinks: Array<typeof savedLinks.$inferSelect>,
    preloadedCollections?: Array<typeof linkCollections.$inferSelect>,
    preloadedTags?: Array<typeof linkTags.$inferSelect>,
  ): Promise<LinkItem[]> {
    if (rawLinks.length === 0) return [];

    const linkIds = rawLinks.map((l) => l.linkId);
    const [collections, tags, relations] = await Promise.all([
      preloadedCollections
        ? Promise.resolve(preloadedCollections)
        : db
            .select()
            .from(linkCollections)
            .where(eq(linkCollections.userId, userId)),
      preloadedTags
        ? Promise.resolve(preloadedTags)
        : db.select().from(linkTags).where(eq(linkTags.userId, userId)),
      db
        .select()
        .from(savedLinkTags)
        .where(inArray(savedLinkTags.linkId, linkIds)),
    ]);

    const collectionMap = new Map(collections.map((c) => [c.collectionId, c]));
    const tagMap = new Map(tags.map((t) => [t.tagId, t]));
    const tagsByLink = new Map<string, LinkTagSummary[]>();

    for (const rel of relations) {
      const tag = tagMap.get(rel.tagId);
      if (!tag) continue;
      const list = tagsByLink.get(rel.linkId) || [];
      list.push({ tagId: tag.tagId, name: tag.name, color: tag.color });
      tagsByLink.set(rel.linkId, list);
    }

    return rawLinks.map((link) => {
      const col = link.collectionId
        ? collectionMap.get(link.collectionId)
        : undefined;
      return {
        ...link,
        collectionName: col?.name ?? null,
        collectionColor: col?.color ?? null,
        tags: (tagsByLink.get(link.linkId) || []).sort((a, b) =>
          a.name.localeCompare(b.name),
        ),
      };
    });
  }
}
