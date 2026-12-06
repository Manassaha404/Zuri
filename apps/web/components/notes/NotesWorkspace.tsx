"use client";

// Primary workspace shell uniting Sidebar, Header, Editor, Diagrams, Search & Chapter File Dock
import dynamic from "next/dynamic";
import { useNotesStore } from "@/store/notesStore";
import { useInitUIStore } from "@/store/uiStore";
import { useNotes, useNoteAutosave } from "@/hook/notes";
import { NotesSidebar } from "./sidebar/NotesSidebar";
import { NotesHeader } from "./header/NotesHeader";
import { BlockEditor } from "./editor/BlockEditor";

const AllPagesView = dynamic(
  () => import("./views/AllPagesView").then((m) => m.AllPagesView),
  { ssr: false },
);
const DiagramModal = dynamic(
  () => import("./diagrams/DiagramModal").then((m) => m.DiagramModal),
  { ssr: false },
);
const ChapterFileDock = dynamic(
  () => import("./attachments/ChapterFileDock").then((m) => m.ChapterFileDock),
  { ssr: false },
);
const SearchModal = dynamic(
  () => import("./search/SearchModal").then((m) => m.SearchModal),
  { ssr: false },
);

export function NotesWorkspace({ embedded = false }: { embedded?: boolean }) {
  useInitUIStore();
  useNotes();
  useNoteAutosave();

  const {
    activeView,
    isDiagramModalOpen,
    isChapterFileDockOpen,
    isSearchOpen,
  } = useNotesStore();

  return (
    <div
      className={`notes-app flex ${
        embedded ? "h-full w-full" : "h-screen w-screen"
      } overflow-hidden bg-[var(--bg)] text-[var(--b)] font-sans antialiased`}
    >
      {/* Sidebar Navigation */}
      <NotesSidebar />

      {/* Main Workspace Area */}
      <main className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <NotesHeader />

        {/* Dynamic View: Block Editor Canvas or Flat All-Pages Query */}
        {activeView === "all-pages" ? <AllPagesView /> : <BlockEditor />}
      </main>

      {/* Global Modals & Overlays */}
      {isDiagramModalOpen && <DiagramModal />}
      {isChapterFileDockOpen && <ChapterFileDock />}
      {isSearchOpen && <SearchModal />}
    </div>
  );
}
