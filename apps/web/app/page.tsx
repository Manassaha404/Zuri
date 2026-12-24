"use client";

import { useState, useEffect, useMemo } from "react";
import dynamic from "next/dynamic";
import { Loader2, Menu } from "lucide-react";
import {
  ChatHeader,
  ChatInterface,
  formatConversationsToGroups,
  initialConnectors,
  Sidebar,
  type ChatGroup,
  type Connector,
  type PinnedMessage,
  type SidebarFeatureId,
  type User,
} from "@/components/chat";
import { useUIStore, useInitUIStore } from "@/store/uiStore";
import { useUserInfoStore } from "@/store/userInfoStore";
import { useAgentStore } from "@/store/agentStore";
import {
  useConversations,
  usePinConversation,
  useUpdateConversationTitle,
  useDeleteConversation,
} from "@/hook/agent";

function WorkspaceLoader() {
  return (
    <div className="flex-1 flex items-center justify-center h-full min-h-[240px] w-full bg-[var(--bg)]">
      <Loader2 className="h-6 w-6 animate-spin text-[var(--m)]" />
    </div>
  );
}

const NotesWorkspace = dynamic(
  () =>
    import("@/components/notes/NotesWorkspace").then((m) => m.NotesWorkspace),
  { ssr: false, loading: WorkspaceLoader },
);
const QuickNotesWorkspace = dynamic(
  () => import("@/components/quick-notes").then((m) => m.QuickNotesWorkspace),
  { ssr: false, loading: WorkspaceLoader },
);
const LinksWorkspace = dynamic(
  () => import("@/components/links").then((m) => m.LinksWorkspace),
  { ssr: false, loading: WorkspaceLoader },
);
const HabitsWorkspace = dynamic(
  () =>
    import("@/components/habits/HabitsWorkspace").then(
      (m) => m.HabitsWorkspace,
    ),
  { ssr: false, loading: WorkspaceLoader },
);
const ExpensesWorkspace = dynamic(
  () =>
    import("@/components/expenses/ExpensesWorkspace").then(
      (m) => m.ExpensesWorkspace,
    ),
  { ssr: false, loading: WorkspaceLoader },
);
const DeadlinesWorkspace = dynamic(
  () => import("@/components/deadlines").then((m) => m.DeadlinesWorkspace),
  { ssr: false, loading: WorkspaceLoader },
);
const MeetingsWorkspace = dynamic(
  () => import("@/components/meetings").then((m) => m.MeetingsWorkspace),
  { ssr: false, loading: WorkspaceLoader },
);
const TasksWorkspace = dynamic(
  () => import("@/components/tasks").then((m) => m.TasksWorkspace),
  { ssr: false, loading: WorkspaceLoader },
);
const ProjectsWorkspace = dynamic(
  () => import("@/components/projects").then((m) => m.ProjectsWorkspace),
  { ssr: false, loading: WorkspaceLoader },
);
const FitnessWorkspace = dynamic(
  () =>
    import("@/components/fitness/FitnessWorkspace").then(
      (m) => m.FitnessWorkspace,
    ),
  { ssr: false, loading: WorkspaceLoader },
);
const ContactsWorkspace = dynamic(
  () => import("@/components/contacts").then((m) => m.ContactsWorkspace),
  { ssr: false, loading: WorkspaceLoader },
);
const FileDockWorkspace = dynamic(
  () => import("@/components/file-dock").then((m) => m.FileDockWorkspace),
  { ssr: false, loading: WorkspaceLoader },
);
const CreditsWorkspace = dynamic(
  () => import("@/components/payment").then((m) => m.CreditsWorkspace),
  { ssr: false, loading: WorkspaceLoader },
);
const ProfileWorkspace = dynamic(
  () => import("@/components/profile").then((m) => m.ProfileWorkspace),
  { ssr: false, loading: WorkspaceLoader },
);

export default function DashboardPage() {
  useInitUIStore();
  const { darkMode, setSidebarOpen } = useUIStore();
  const [activeFeature, setActiveFeature] = useState<SidebarFeatureId | null>(
    null,
  );
  const { fullName, username, email: userEmail } = useUserInfoStore();
  const {
    conversations,
    pinnedConversations,
    isLoading: isConversationsLoading,
  } = useConversations();
  const { togglePin } = usePinConversation();
  const { updateTitle } = useUpdateConversationTitle();
  const { deleteConversation } = useDeleteConversation();
  const isAgentRunning = useAgentStore((state) => state.status === "running");
  const agentMessages = useAgentStore((state) => state.messages);
  const lastAgentMessage = agentMessages[agentMessages.length - 1];
  const isAgentThinking =
    isAgentRunning &&
    (!lastAgentMessage ||
      lastAgentMessage.role !== "assistant" ||
      lastAgentMessage.content.trim().length === 0);
  const agentTitle = useAgentStore((state) => state.title);
  const isTitleUpdating = useAgentStore((state) => state.isTitleUpdating);
  const currentConversationId = useAgentStore((state) => state.conversationId);
  const [reloadKey, setReloadKey] = useState(0);
  const [activeSessionId, setActiveSessionId] = useState(() =>
    crypto.randomUUID(),
  );

  const [selectedChat, setSelectedChat] = useState("New chat");

  const [chatGroups, setChatGroups] = useState<ChatGroup[]>([]);

  const [connectors, setConnectors] = useState<Connector[]>(initialConnectors);

  const [pinnedMessages, setPinnedMessages] = useState<PinnedMessage[]>([]);

  const [memory, setMemory] = useState("");

  const user: User = {
    name: fullName?.trim() || username?.trim() || "alex",
    email: userEmail?.trim() || "alex@zuri.chat",
  };

  const currentConversation = useMemo(
    () => conversations.find((c) => c.conversationId === currentConversationId),
    [conversations, currentConversationId],
  );
  const isCurrentChatPinned = Boolean(currentConversation?.isPinned);

  // Always reset agent store to clean state on initial page load
  useEffect(() => {
    useAgentStore.getState().reset();
  }, []);

  // Sync conversation groups with backend conversations (unpinned conversations grouped chronologically)
  useEffect(() => {
    if (conversations && conversations.length > 0) {
      const unpinned = conversations.filter((c) => !c.isPinned);
      const formatted = formatConversationsToGroups(unpinned);
      setChatGroups(formatted);
    } else {
      setChatGroups((prev) => (prev.length === 0 ? prev : []));
    }
  }, [conversations]);

  // Sync real-time title generated by the agent
  useEffect(() => {
    if (agentTitle && agentTitle.trim() && agentTitle !== selectedChat) {
      const prevTitle = selectedChat;
      setSelectedChat(agentTitle);
      setChatGroups((prev) =>
        prev.map((group) => ({
          ...group,
          items: group.items.map((item) => {
            const itemTitle = typeof item === "string" ? item : item.title;
            if (itemTitle === prevTitle || itemTitle.startsWith("New chat")) {
              return typeof item === "string"
                ? agentTitle
                : { ...item, title: agentTitle };
            }
            return item;
          }),
        })),
      );
    }
  }, [agentTitle, selectedChat]);

  function newChat() {
    setActiveFeature(null);
    useAgentStore.getState().reset();
    setActiveSessionId(crypto.randomUUID());
    setSelectedChat("New chat");
  }

  function selectChat(title: string, conversationId?: string) {
    setActiveFeature(null);
    if (
      title === selectedChat &&
      (!conversationId ||
        conversationId === useAgentStore.getState().conversationId)
    ) {
      return;
    }
    useAgentStore.getState().reset();
    if (conversationId) {
      useAgentStore.getState().setConversationId(conversationId);
    }
    useAgentStore.getState().setTitle(title);
    setActiveSessionId(conversationId ?? crypto.randomUUID());
    setSelectedChat(title);
  }

  function handleReload() {
    setReloadKey((k) => k + 1);
  }

  const handleTogglePin = async (
    conversationId: string,
    targetPinned?: boolean,
  ) => {
    try {
      await togglePin(conversationId, targetPinned);
    } catch (err) {
      console.error("Failed to toggle pin on conversation:", err);
    }
  };

  const handleRenameConversation = async (
    conversationId: string,
    newTitle: string,
  ) => {
    try {
      await updateTitle(conversationId, newTitle);
      if (conversationId === currentConversationId) {
        setSelectedChat(newTitle);
      }
    } catch (err) {
      console.error("Failed to rename conversation:", err);
    }
  };

  const handleDeleteConversation = async (conversationId: string) => {
    try {
      await deleteConversation(conversationId);
      if (conversationId === currentConversationId) {
        newChat();
      }
    } catch (err) {
      console.error("Failed to delete conversation:", err);
    }
  };

  function pinMessage(title: string) {
    if (currentConversationId) {
      void handleTogglePin(currentConversationId, true);
    }
  }

  const themeClass = darkMode ? "D dark" : "L";

  return (
    <div className={`app ${themeClass}`}>
      <Sidebar
        user={user}
        onNewChat={newChat}
        onSelectChat={selectChat}
        selectedChat={selectedChat}
        chatGroups={chatGroups}
        setChatGroups={setChatGroups}
        connectors={connectors}
        setConnectors={setConnectors}
        pinnedMessages={pinnedMessages}
        setPinnedMessages={setPinnedMessages}
        pinnedConversations={pinnedConversations}
        onTogglePin={handleTogglePin}
        onRenameConversation={handleRenameConversation}
        onDeleteConversation={handleDeleteConversation}
        memory={memory}
        setMemory={setMemory}
        isLoadingConversations={isConversationsLoading}
        activeFeature={activeFeature}
        onSelectFeature={setActiveFeature}
      />

      <div className="relative flex-1 flex flex-col h-full min-h-0 min-w-0 overflow-hidden">
        {activeFeature ? (
          <>
            <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-b border-[var(--h)] bg-[var(--bg)] shrink-0 lg:hidden">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open sidebar"
                className="inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[var(--i)] border border-[var(--h)] bg-[var(--s)] hover:bg-[var(--h)] transition-colors"
              >
                <Menu size={16} />
                <span>Menu</span>
              </button>
              <span className="text-xs font-semibold capitalize text-[var(--m)] truncate">
                {activeFeature === "files"
                  ? "File Dock"
                  : activeFeature === "quick-notes"
                    ? "Quick Notes"
                    : activeFeature === "links"
                      ? "Links"
                      : activeFeature}
              </span>
            </div>
            {activeFeature === "notes" ? (
              <NotesWorkspace embedded />
            ) : (
              <div className="flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden styled-scrollbar">
                {activeFeature === "quick-notes" && <QuickNotesWorkspace />}
                {activeFeature === "links" && <LinksWorkspace />}
                {activeFeature === "habits" && <HabitsWorkspace />}
                {activeFeature === "expenses" && <ExpensesWorkspace />}
                {activeFeature === "deadlines" && <DeadlinesWorkspace />}
                {activeFeature === "meetings" && <MeetingsWorkspace />}
                {activeFeature === "tasks" && <TasksWorkspace />}
                {activeFeature === "projects" && <ProjectsWorkspace />}
                {activeFeature === "fitness" && <FitnessWorkspace />}
                {activeFeature === "contacts" && <ContactsWorkspace />}
                {activeFeature === "files" && <FileDockWorkspace />}
                {activeFeature === "credits" && (
                  <CreditsWorkspace user={user} />
                )}
                {activeFeature === "profile" && <ProfileWorkspace />}
              </div>
            )}
          </>
        ) : (
          <>
            {/* Top Header with animated chat topic on the left and reload button on the right */}
            <ChatHeader
              selectedChat={selectedChat}
              isTitleUpdating={isTitleUpdating}
              darkMode={darkMode}
              loading={isAgentThinking}
              onReload={handleReload}
              onNewChat={newChat}
              isPinned={isCurrentChatPinned}
              canPin={Boolean(currentConversationId)}
              canManage={Boolean(currentConversationId)}
              onTogglePin={() => {
                if (currentConversationId) {
                  void handleTogglePin(
                    currentConversationId,
                    !isCurrentChatPinned,
                  );
                }
              }}
              onRename={(newTitle) => {
                if (currentConversationId) {
                  void handleRenameConversation(
                    currentConversationId,
                    newTitle,
                  );
                }
              }}
              onDelete={() => {
                if (currentConversationId) {
                  void handleDeleteConversation(currentConversationId);
                }
              }}
              className="pt-3.5 pb-2.5 sm:pt-4 sm:pb-3"
            />

            {/* Main chat interface */}
            <ChatInterface
              key={`${activeSessionId}-${reloadKey}`}
              selectedChat={selectedChat}
              darkMode={darkMode}
              onPinMessage={pinMessage}
              userName={user.name}
              onOpenCredits={() => setActiveFeature("credits")}
              onSelectFeature={setActiveFeature}
            />
          </>
        )}
      </div>
    </div>
  );
}
