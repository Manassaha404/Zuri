import { z } from "zod";

export const linkIdDto = z.object({
  linkId: z.string().uuid(),
});

export const linkUrlDto = z.object({
  url: z.string().trim().min(1),
});

export const listLinksDto = z
  .object({
    search: z.string().optional(),
    collectionId: z.string().uuid().optional(),
    tagId: z.string().uuid().optional(),
    tagName: z.string().optional(),
    favoritesOnly: z.boolean().optional(),
  })
  .optional();

export const createLinkDto = z.object({
  url: z.string().trim().min(1),
  title: z.string().trim().max(300).optional(),
  description: z.string().trim().max(600).nullable().optional(),
  faviconUrl: z.string().trim().nullable().optional(),
  previewImageUrl: z.string().trim().nullable().optional(),
  note: z.string().max(4000).nullable().optional(),
  collectionId: z.string().uuid().nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
  isFavorite: z.boolean().optional(),
  autoFetch: z.boolean().optional(),
});

export const updateLinkDto = z.object({
  linkId: z.string().uuid(),
  url: z.string().trim().min(1).optional(),
  title: z.string().trim().min(1).max(300).optional(),
  description: z.string().trim().max(600).nullable().optional(),
  faviconUrl: z.string().trim().nullable().optional(),
  previewImageUrl: z.string().trim().nullable().optional(),
  note: z.string().max(4000).nullable().optional(),
  collectionId: z.string().uuid().nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
  isFavorite: z.boolean().optional(),
});

export const collectionIdDto = z.object({
  collectionId: z.string().uuid(),
});

export const createCollectionDto = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(300).nullable().optional(),
  color: z.string().trim().min(1).max(30).optional(),
  icon: z.string().trim().min(1).max(40).optional(),
});

export const updateCollectionDto = z.object({
  collectionId: z.string().uuid(),
  name: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().max(300).nullable().optional(),
  color: z.string().trim().min(1).max(30).optional(),
  icon: z.string().trim().min(1).max(40).optional(),
});

export const tagIdDto = z.object({
  tagId: z.string().uuid(),
});

export const createTagDto = z.object({
  name: z.string().trim().min(1).max(60),
  color: z.string().trim().min(1).max(30).optional(),
});

export const updateTagDto = z.object({
  tagId: z.string().uuid(),
  name: z.string().trim().min(1).max(60).optional(),
  color: z.string().trim().min(1).max(30).optional(),
});

export type CreateLinkDto = z.infer<typeof createLinkDto>;
export type UpdateLinkDto = z.infer<typeof updateLinkDto>;
export type ListLinksDto = z.infer<typeof listLinksDto>;
export type CreateCollectionDto = z.infer<typeof createCollectionDto>;
export type UpdateCollectionDto = z.infer<typeof updateCollectionDto>;
export type CreateTagDto = z.infer<typeof createTagDto>;
export type UpdateTagDto = z.infer<typeof updateTagDto>;
