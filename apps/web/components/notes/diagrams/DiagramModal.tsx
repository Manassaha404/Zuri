"use client";

// Visual diagram studio modal
import { useState, useEffect, useRef, useCallback } from "react";
import { useNotesStore } from "@/store/notesStore";
import { useUIStore } from "@/store/uiStore";
import { useNoteAutosave } from "@/hook/notes";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useDiagramStudioStore } from "@/store/diagramStudioStore";
import { DiagramStudioApp } from "./canvas-studio";
import { X, Layers, Save, Check, Loader2 } from "lucide-react";

type DiagramSaveState = "idle" | "unsaved" | "saving" | "saved" | "error";

export function DiagramModal() {
  const { darkMode, toggleTheme } = useUIStore();
  const isDiagramModalOpen = useNotesStore((s) => s.isDiagramModalOpen);
  const activeDiagramId = useNotesStore((s) => s.activeDiagramId);
  const activePageId = useNotesStore((s) => s.activePageId);
  const pages = useNotesStore((s) => s.pages);
  const closeDiagramModal = useNotesStore((s) => s.closeDiagramModal);
  const diagrams = useNotesStore((s) => s.diagrams);
  const updateDiagram = useNotesStore((s) => s.updateDiagram);
  const createDiagram = useNotesStore((s) => s.createDiagram);

  const { saveDiagram } = useNoteAutosave();

  const [diagramSaveState, setDiagramSaveState] =
    useState<DiagramSaveState>("idle");
  const hydratedSessionRef = useRef<string | null>(null);
  const skipNextSubRef = useRef(false);
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSavingRef = useRef(false);

  const activePage = pages.find((p) => p.pageId === activePageId);
  const diagram =
    diagrams.find((d) => d.diagramId === activeDiagramId) ||
    diagrams.find((d) => d.pageId === activePageId);

  // Hydrate studio store only once when modal opens for a given page/diagram
  useEffect(() => {
    if (!isDiagramModalOpen) {
      hydratedSessionRef.current = null;
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = null;
      }
      return;
    }

    const sessionKey = `${activePageId ?? ""}:${activeDiagramId ?? diagram?.diagramId ?? "new"}`;
    if (hydratedSessionRef.current === sessionKey) return;
    hydratedSessionRef.current = sessionKey;

    skipNextSubRef.current = true;
    const title = activePage?.title
      ? `${activePage.title} Diagram`
      : "Page Diagram";

    useDiagramStudioStore.setState({
      elements: (diagram?.scene?.elements as any) || [],
      docTitle: title,
      selectedIds: [],
      smartGuides: [],
      selectionBox: null,
      hoveredId: null,
      hoveredAnchor: null,
    });
    setDiagramSaveState("idle");
  }, [isDiagramModalOpen, activePageId, activeDiagramId, diagram, activePage]);

  const persistDiagramNow = useCallback(async () => {
    if (!activePageId || isSavingRef.current) return;
    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }

    isSavingRef.current = true;
    setDiagramSaveState("saving");

    try {
      const studioState = useDiagramStudioStore.getState();
      const scene = {
        elements: studioState.elements as any,
        zoom: studioState.zoom,
        panX: studioState.panX,
        panY: studioState.panY,
      };
      const title = activePage?.title
        ? `${activePage.title} Diagram`
        : "Page Diagram";

      const currentDiagrams = useNotesStore.getState().diagrams;
      const currentDiagram =
        currentDiagrams.find((d) => d.diagramId === activeDiagramId) ||
        currentDiagrams.find((d) => d.pageId === activePageId);

      if (currentDiagram) {
        updateDiagram(currentDiagram.diagramId, {
          title,
          kind: "canvas",
          scene,
        });
      } else {
        createDiagram(activePageId, {
          title,
          kind: "canvas",
          scene,
        });
      }

      await saveDiagram({
        title,
        kind: "canvas",
        scene,
      });
      setDiagramSaveState("saved");
    } catch {
      setDiagramSaveState("error");
    } finally {
      isSavingRef.current = false;
    }
  }, [
    activePageId,
    activeDiagramId,
    activePage?.title,
    updateDiagram,
    createDiagram,
    saveDiagram,
  ]);

  // Debounced idle autosave (2s) on elements changes only, never during active drag frames
  useEffect(() => {
    if (!isDiagramModalOpen || !activePageId) return;

    let prevElements = useDiagramStudioStore.getState().elements;

    const unsubscribe = useDiagramStudioStore.subscribe((state) => {
      if (state.elements === prevElements) return;
      prevElements = state.elements;

      if (skipNextSubRef.current) {
        skipNextSubRef.current = false;
        return;
      }

      setDiagramSaveState("unsaved");
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
      }
      autosaveTimerRef.current = setTimeout(() => {
        void persistDiagramNow();
      }, 2000);
    });

    return () => {
      unsubscribe();
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = null;
      }
    };
  }, [isDiagramModalOpen, activePageId, persistDiagramNow]);

  if (!isDiagramModalOpen) return null;

  const handleSaveAndClose = async () => {
    await persistDiagramNow();
    closeDiagramModal();
  };

  const handleClose = () => {
    if (diagramSaveState === "unsaved") {
      void persistDiagramNow();
    }
    closeDiagramModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 animate-in fade-in-0 select-none">
      <div className="w-full max-w-[96vw] h-[92vh] rounded-2xl border border-[var(--h)] bg-[var(--bg)] shadow-2xl flex flex-col overflow-hidden">
        {/* Header - Diagram has no separate name, directly bound to page */}
        <div className="flex items-center justify-between border-b border-[var(--h)] bg-[var(--s)]/70 px-6 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--h)] bg-[var(--bg)] text-[var(--i)] shadow-2xs">
              <Layers className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-[var(--i)]">
                  {activePage?.title
                    ? `${activePage.title} — Diagram`
                    : "Page Diagram"}
                </span>
                <span className="rounded-md bg-blue-500/10 px-2 py-0.5 text-[10px] font-medium text-blue-600 dark:text-blue-400">
                  Page Canvas
                </span>
                {diagramSaveState === "saving" && (
                  <span className="flex items-center gap-1 text-[10px] text-[var(--m)]">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Saving...
                  </span>
                )}
                {diagramSaveState === "saved" && (
                  <span className="flex items-center gap-1 text-[10px] text-emerald-500">
                    <Check className="h-3 w-3" />
                    Saved
                  </span>
                )}
                {diagramSaveState === "error" && (
                  <span className="text-[10px] text-red-500">Save failed</span>
                )}
              </div>
              <p className="text-[11px] text-[var(--m)]">
                Visual diagram directly connected to this page
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle
              darkMode={darkMode}
              onToggle={toggleTheme}
              size={15}
              className="w-8 h-8 rounded-lg border border-[var(--h)] bg-transparent text-[var(--m)] hover:text-[var(--i)] hover:bg-[var(--s)]"
            />
            <button
              type="button"
              onClick={handleSaveAndClose}
              className="flex items-center gap-1.5 rounded-lg bg-[var(--p)] px-3.5 py-1.5 text-xs font-semibold text-[var(--pt)] hover:opacity-90 active:scale-[0.99] transition-all shadow-2xs"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Save</span>
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--m)] hover:bg-[var(--s)] hover:text-[var(--i)] transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Studio Workspace Content */}
        <div className="flex-1 flex overflow-hidden min-h-0 relative">
          <div className="flex-1 h-full w-full overflow-hidden min-h-0 relative">
            <DiagramStudioApp standalone={false} />
          </div>
        </div>

        {/* Modal Footer */}
        <div className="relative z-10 flex items-center justify-between border-t border-[var(--h)] bg-[var(--s)] px-6 py-3 text-xs shrink-0">
          <span className="text-[var(--m)]">
            Changes autosave automatically and persist to page diagram
            references.
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-lg border border-[var(--h)] bg-[var(--bg)] px-4 py-2 text-xs font-medium text-[var(--b)] hover:bg-[var(--s)] transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveAndClose}
              className="flex items-center gap-1.5 rounded-lg bg-[var(--p)] px-4 py-2 text-xs font-semibold text-[var(--pt)] hover:opacity-90 active:scale-[0.99] transition-all"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Save &amp; Embed Diagram</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
