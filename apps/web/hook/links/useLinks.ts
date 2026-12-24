// Domain hook coordinating Link Management workspace queries and tRPC mutations
"use client";

import { useMemo } from "react";
import { trpc } from "@/trpc/client";
import { useUserInfoStore } from "@/store/userInfoStore";
import { useLinkStore } from "@/store/linkStore";

export interface SavedLinkTag {
  tagId: string;
  name: string;
  color: string;
}

export interface SavedLinkItem {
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
  createdAt: string | Date;
  updatedAt: string | Date;
  tags: SavedLinkTag[];
}

export interface LinkCollectionItem {
  collectionId: string;
  name: string;
  description: string | null;
  color: string;
  icon: string;
  linkCount: number;
}

export interface LinkTagItem {
  tagId: string;
  name: string;
  color: string;
  linkCount: number;
}

export interface FetchedLinkMetadata {
  url: string;
  normalizedUrl: string;
  domain: string;
  title: string;
  description: string | null;
  faviconUrl: string | null;
  previewImageUrl: string | null;
  fetched: boolean;
}

export function useLinks() {
  const userId = useUserInfoStore((s) => s.userId);
  const isInitialized = useUserInfoStore((s) => s.isInitialized);

  const viewMode = useLinkStore((s) => s.viewMode);
  const activeFilter = useLinkStore((s) => s.activeFilter);
  const selectedCollectionId = useLinkStore((s) => s.selectedCollectionId);
  const selectedTagName = useLinkStore((s) => s.selectedTagName);
  const searchQuery = useLinkStore((s) => s.searchQuery);
  const sortBy = useLinkStore((s) => s.sortBy);

  const setViewMode = useLinkStore((s) => s.setViewMode);
  const setActiveFilter = useLinkStore((s) => s.setActiveFilter);
  const selectCollection = useLinkStore((s) => s.selectCollection);
  const selectTag = useLinkStore((s) => s.selectTag);
  const setSearchQuery = useLinkStore((s) => s.setSearchQuery);
  const setSortBy = useLinkStore((s) => s.setSortBy);
  const resetFilters = useLinkStore((s) => s.resetFilters);

  const utils = trpc.useUtils();
  const enabled = Boolean(isInitialized && userId);

  const workspaceQuery = trpc.links.getWorkspace.useQuery(undefined, {
    enabled,
    staleTime: 1000 * 30,
    refetchOnWindowFocus: false,
  });

  const links: SavedLinkItem[] = useMemo(
    () => (workspaceQuery.data?.links ?? []) as SavedLinkItem[],
    [workspaceQuery.data?.links],
  );
  const collections: LinkCollectionItem[] = useMemo(
    () => (workspaceQuery.data?.collections ?? []) as LinkCollectionItem[],
    [workspaceQuery.data?.collections],
  );
  const tags: LinkTagItem[] = useMemo(
    () => (workspaceQuery.data?.tags ?? []) as LinkTagItem[],
    [workspaceQuery.data?.tags],
  );
  const stats = workspaceQuery.data?.stats ?? {
    total: 0,
    favorites: 0,
  };

  // Client-side filtering across title, URL, domain, tag, and personal note
  const filteredLinks = useMemo(() => {
    let result = [...links];

    if (selectedCollectionId) {
      result = result.filter((l) => l.collectionId === selectedCollectionId);
    } else if (selectedTagName) {
      const target = selectedTagName.toLowerCase();
      result = result.filter((l) =>
        l.tags.some((t) => t.name.toLowerCase() === target),
      );
    } else if (activeFilter === "favorites") {
      result = result.filter((l) => l.isFavorite);
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      result = result.filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          l.url.toLowerCase().includes(q) ||
          l.domain.toLowerCase().includes(q) ||
          (l.description?.toLowerCase().includes(q) ?? false) ||
          (l.note?.toLowerCase().includes(q) ?? false) ||
          l.tags.some((t) => t.name.toLowerCase().includes(q)),
      );
    }

    result.sort((a, b) => {
      if (sortBy === "title") {
        return a.title.localeCompare(b.title);
      }
      const aTime = new Date(a.createdAt).getTime();
      const bTime = new Date(b.createdAt).getTime();
      return sortBy === "oldest" ? aTime - bTime : bTime - aTime;
    });

    return result;
  }, [
    links,
    activeFilter,
    selectedCollectionId,
    selectedTagName,
    searchQuery,
    sortBy,
  ]);

  const invalidate = () => utils.links.getWorkspace.invalidate();

  const createLinkMutation = trpc.links.createLink.useMutation({
    onSuccess: invalidate,
  });
  const updateLinkMutation = trpc.links.updateLink.useMutation({
    onSuccess: invalidate,
  });
  const deleteLinkMutation = trpc.links.deleteLink.useMutation({
    onSuccess: invalidate,
  });
  const refreshMetadataMutation = trpc.links.refreshMetadata.useMutation({
    onSuccess: invalidate,
  });
  const fetchMetadataMutation = trpc.links.fetchMetadata.useMutation();
  const toggleFavoriteMutation = trpc.links.toggleFavorite.useMutation({
    onSuccess: invalidate,
  });

  const createCollectionMutation = trpc.links.createCollection.useMutation({
    onSuccess: invalidate,
  });
  const updateCollectionMutation = trpc.links.updateCollection.useMutation({
    onSuccess: invalidate,
  });
  const deleteCollectionMutation = trpc.links.deleteCollection.useMutation({
    onSuccess: async (_data, vars) => {
      if (selectedCollectionId === vars.collectionId) {
        selectCollection(null);
      }
      await invalidate();
    },
  });

  const createTagMutation = trpc.links.createTag.useMutation({
    onSuccess: invalidate,
  });
  const deleteTagMutation = trpc.links.deleteTag.useMutation({
    onSuccess: invalidate,
  });

  const checkDuplicate = async (url: string) => {
    return await utils.links.checkDuplicate.fetch({ url });
  };

  return {
    links,
    filteredLinks,
    collections,
    tags,
    stats,
    isLoading: workspaceQuery.isLoading,
    isFetching: workspaceQuery.isFetching,
    error: workspaceQuery.error?.message ?? null,
    refetch: workspaceQuery.refetch,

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
    fetchMetadata: (url: string) => fetchMetadataMutation.mutateAsync({ url }),
    isFetchingMetadata: fetchMetadataMutation.isPending,

    createLink: createLinkMutation.mutateAsync,
    isCreatingLink: createLinkMutation.isPending,

    updateLink: updateLinkMutation.mutateAsync,
    isUpdatingLink: updateLinkMutation.isPending,

    deleteLink: (linkId: string) => deleteLinkMutation.mutateAsync({ linkId }),
    refreshMetadata: (linkId: string) =>
      refreshMetadataMutation.mutateAsync({ linkId }),
    toggleFavorite: (linkId: string) =>
      toggleFavoriteMutation.mutateAsync({ linkId }),

    createCollection: createCollectionMutation.mutateAsync,
    updateCollection: updateCollectionMutation.mutateAsync,
    deleteCollection: (collectionId: string) =>
      deleteCollectionMutation.mutateAsync({ collectionId }),

    createTag: createTagMutation.mutateAsync,
    deleteTag: (tagId: string) => deleteTagMutation.mutateAsync({ tagId }),
  };
}
