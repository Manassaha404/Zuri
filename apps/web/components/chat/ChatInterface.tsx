"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import type { ChatMessage } from "./types";
import type { SidebarFeatureId } from "./Sidebar";
import { EmptyState } from "./EmptyState";
import { MessageBubble } from "./MessageBubble";
import { ChatComposer } from "./ChatComposer";
import { ConnectorsModal } from "./ConnectorsModal";
import { AgentInterruptCard } from "./AgentInterruptCard";
import { Sparkles, Coins } from "lucide-react";
import { useCreditsStore } from "@/store/creditsStore";
import { ZuriAvatar } from "@/components/ui/avatar-logo/ZuriAvatar";
import { useAgent } from "@/hook/agent/useAgent";
import { useAgentUpload } from "@/hook/agent/useAgentUpload";
import { useAgentStore } from "@/store/agentStore";
import {
  extractYouTubeVideoId,
  extractYouTubeUrls,
  fetchYouTubeVideoDetails,
} from "@/lib/youtube";

interface ChatInterfaceProps {
  selectedChat: string;
  darkMode: boolean;
  onPinMessage: (title: string) => void;
  userName?: string;
  onOpenCredits?: () => void;
  onSelectFeature?: (feature: SidebarFeatureId | null) => void;
}

export function ChatInterface({
  selectedChat,
  darkMode,
  onPinMessage,
  userName = "alex",
  onOpenCredits,
  onSelectFeature,
}: ChatInterfaceProps) {
  const agent = useAgent();
  const {
    uploadFile,
    attachedFiles,
    removeAttachedFile,
    clearAttachedFiles,
    isUploading,
  } = useAgentUpload();
  const addAttachedFile = useAgentStore((state) => state.addAttachedFile);
  const updateAttachedFile = useAgentStore((state) => state.updateAttachedFile);

  const [input, setInput] = useState("");
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [copiedId, setCopiedId] = useState("");
  const [connectorsModalOpen, setConnectorsModalOpen] = useState(false);

  // Attach YouTube video link
  const handleAttachYouTubeUrl = useCallback(
    async (url: string) => {
      const videoId = extractYouTubeVideoId(url);
      if (!videoId) return;

      const normalizedUrl = `https://www.youtube.com/watch?v=${videoId}`;
      const existing = attachedFiles.find((f) => f.url === normalizedUrl);
      if (existing) return;

      const fileId = crypto.randomUUID();
      addAttachedFile({
        id: fileId,
        name: "YouTube Video",
        url: normalizedUrl,
        status: "uploaded",
      });

      try {
        const details = await fetchYouTubeVideoDetails(videoId);
        if (details?.title) {
          updateAttachedFile(fileId, {
            name: details.title,
          });
        }
      } catch {
        // Fallback default name is retained
      }
    },
    [attachedFiles, addAttachedFile, updateAttachedFile],
  );

  const messages: ChatMessage[] = agent.messages.map((m) => ({
    id: m.id,
    role: m.role,
    content: m.content,
    fileUrls: m.fileUrls,
    attachments: m.attachments,
  }));

  // Identify active turn message to determine streaming and thinking states
  const lastMessage = messages[messages.length - 1];

  // The active response is streaming only when the agent is running and the last message is an assistant message with content
  const isStreaming =
    agent.isRunning &&
    lastMessage?.role === "assistant" &&
    lastMessage.content.trim().length > 0;

  const streamingMessageId = isStreaming ? lastMessage?.id : null;

  // The thinking animation pill displays while waiting for the assistant response to begin
  const isThinking = agent.isRunning && !isStreaming;

  // Active assistant message receives the avatar when streaming or done; while thinking, the avatar moves to the thinking indicator
  const lastAssistantMessage = [...messages]
    .reverse()
    .find((m) => m.role === "assistant");

  const lastAssistantMessageId =
    agent.isRunning && isThinking ? null : lastAssistantMessage?.id;

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Reset local composer input when selecting a new chat
  const prevSelectedChatRef = useRef(selectedChat);
  useEffect(() => {
    if (prevSelectedChatRef.current !== selectedChat) {
      prevSelectedChatRef.current = selectedChat;
      setInput("");
      clearAttachedFiles();
      setModelMenuOpen(false);
    }
  }, [selectedChat, clearAttachedFiles]);

  // Auto-scroll to the bottom on new messages, loading state, or agent interrupts
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: isStreaming ? "auto" : "smooth",
    });
  }, [
    messages,
    agent.isRunning,
    isStreaming,
    agent.isInterrupted,
    agent.interrupt,
  ]);

  async function copyMessage(message: ChatMessage) {
    try {
      const content = message.code
        ? `${message.content}\n\n${message.code}`
        : message.content;

      await navigator.clipboard.writeText(content);
      setCopiedId(message.id);

      window.setTimeout(() => {
        setCopiedId((current) => (current === message.id ? "" : current));
      }, 1500);
    } catch {
      setCopiedId("");
    }
  }

  async function sendMessage(event?: React.FormEvent<HTMLFormElement>) {
    event?.preventDefault();

    const text = input.trim();
    if (
      (!text && attachedFiles.length === 0) ||
      agent.isRunning ||
      isUploading
    ) {
      return;
    }

    const attachments = attachedFiles
      .filter((f): f is typeof f & { url: string } => Boolean(f.url))
      .map((f) => ({
        name: f.name,
        url: f.url,
        size: f.size,
      }));

    const fileUrls = attachments.map((a) => a.url);

    // Auto-detect YouTube links in user message if not already attached
    const ytUrls = extractYouTubeUrls(text);
    for (const ytUrl of ytUrls) {
      if (!fileUrls.includes(ytUrl)) {
        fileUrls.push(ytUrl);
        attachments.push({
          name: "YouTube Video",
          url: ytUrl,
          size: undefined,
        });
      }
    }

    setInput("");
    clearAttachedFiles();
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    await agent.send(text, fileUrls, attachments);
    textareaRef.current?.focus();
  }

  function handleTextareaChange(event: React.ChangeEvent<HTMLTextAreaElement>) {
    setInput(event.target.value);
    event.target.style.height = "auto";
    event.target.style.height = `${Math.min(event.target.scrollHeight, 140)}px`;
  }

  function handleComposerKeyDown(
    event: React.KeyboardEvent<HTMLTextAreaElement>,
  ) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  }

  return (
    <main className="mn">
      {agent.isLoadingMessages && messages.length === 0 ? (
        <div className="flex-1 flex flex-col gap-4 p-6 max-w-2xl mx-auto w-full animate-in fade-in-0 duration-200">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[var(--h)] animate-pulse" />
            <div className="h-4 w-32 bg-[var(--h)] rounded animate-pulse" />
          </div>
          <div className="h-16 w-full bg-[var(--h)]/50 rounded-xl animate-pulse" />
          <div className="h-12 w-2/3 ml-auto bg-[var(--h)]/40 rounded-xl animate-pulse" />
          <div className="h-20 w-4/5 bg-[var(--h)]/50 rounded-xl animate-pulse" />
        </div>
      ) : messages.length === 0 ? (
        <EmptyState
          onSetInput={setInput}
          onFocusTextarea={() => textareaRef.current?.focus()}
          userName={userName}
          onSelectFeature={onSelectFeature}
        />
      ) : (
        <div className="ms flex-1 no-scrollbar">
          {messages
            .filter((m) => m.content != "")
            .map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                darkMode={darkMode}
                copiedId={copiedId}
                showAvatar={message.id === lastAssistantMessageId}
                isStreaming={message.id === streamingMessageId}
                onCopy={(msg) => void copyMessage(msg)}
                onPin={(msg) => onPinMessage(msg.content.slice(0, 70))}
                onRetry={() => void sendMessage()}
              />
            ))}

          {isThinking && (
            <div className="flex items-center gap-2.5 py-1 animate-in fade-in duration-300">
              <div className="ai-logo shrink-0 flex items-center justify-center">
                <ZuriAvatar
                  size={32}
                  defaultAnimation="thinking"
                  ariaLabel="Zuri is thinking"
                />
              </div>

              {/* Compact thinking pill directly beside ZuriAvatar */}
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[var(--h)] bg-[var(--s)]/80 text-xs shadow-xs">
                {/* Fluid soundwave / audio visualizer bars */}
                <div className="flex items-center gap-0.5 h-3.5 w-3 justify-center">
                  <span className="thinking-wave-bar [animation-delay:0ms]" />
                  <span className="thinking-wave-bar [animation-delay:200ms]" />
                  <span className="thinking-wave-bar [animation-delay:400ms]" />
                </div>

                {/* Shimmering animated status text + sparkles */}
                <Sparkles
                  size={12}
                  className="text-[var(--accent)] animate-spin [animation-duration:5s]"
                />
                <span className="font-medium tracking-tight thinking-shimmer select-none">
                  {agent.progress?.label ?? "Thinking…"}
                </span>
                {agent.progress?.detail && (
                  <span className="text-[var(--m)] max-w-[200px] truncate hidden sm:inline">
                    {agent.progress.detail}
                  </span>
                )}
              </div>
            </div>
          )}

          {agent.isRunning &&
            !isThinking &&
            agent.progress &&
            agent.progress.step !== "llm_call" && (
              <div className="flex items-center gap-2 py-1 pl-10 animate-in fade-in duration-200">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--h)] bg-[var(--s)]/70 text-xs">
                  <Sparkles
                    size={11}
                    className="text-[var(--accent)] animate-spin [animation-duration:5s]"
                  />
                  <span className="font-medium tracking-tight thinking-shimmer select-none">
                    {agent.progress.label}
                  </span>
                </div>
              </div>
            )}

          {agent.error && (
            <div className="ai">
              <div className="ai-logo shrink-0">
                <ZuriAvatar
                  size={32}
                  defaultAnimation="idle"
                  ariaLabel="Zuri"
                />
              </div>
              <div className="ai-body space-y-2">
                <p className="text-red-500 text-sm">{agent.error}</p>
                {agent.error.toLowerCase().includes("credit") && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenCredits
                        ? onOpenCredits()
                        : useCreditsStore.getState().openModal()
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#3b82f6] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2563eb] transition-colors"
                  >
                    <Coins size={13} />
                    <span>Buy Credits</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {agent.isInterrupted && agent.interrupt && (
            <AgentInterruptCard
              interrupt={agent.interrupt}
              onResume={(val) => agent.resume(val)}
              onOpenConnectorsModal={() => setConnectorsModalOpen(true)}
            />
          )}

          <div ref={messagesEndRef} />
        </div>
      )}

      <ChatComposer
        darkMode={darkMode}
        input={input}
        attachedFiles={attachedFiles}
        modelMenuOpen={modelMenuOpen}
        loading={agent.isRunning}
        isUploading={isUploading}
        textareaRef={textareaRef}
        fileInputRef={fileInputRef}
        onInputChange={handleTextareaChange}
        onKeyDown={handleComposerKeyDown}
        onSubmit={(e) => void sendMessage(e)}
        onAttachFile={(file) => void uploadFile(file)}
        onAttachYouTubeUrl={handleAttachYouTubeUrl}
        onRemoveAttachment={(id) => removeAttachedFile(id)}
        onModelMenuToggle={() => setModelMenuOpen((open) => !open)}
        onOpenConnectors={() => setConnectorsModalOpen(true)}
      />

      {/* Connectors Dialog */}
      <ConnectorsModal
        isOpen={connectorsModalOpen}
        onClose={() => setConnectorsModalOpen(false)}
      />
    </main>
  );
}
