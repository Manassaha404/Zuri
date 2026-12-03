import { create } from "zustand";

// Types
export type AgentStatus = "idle" | "running" | "interrupted" | "done" | "error";

export interface ConnectionToolkit {
  toolkit: string;
  redirectUrl: string | null;
  connectionId: string;
}

export interface ApprovalToolCall {
  id: string;
  name: string;
  args: any;
  reason: string;
}

export interface AgentInterrupt {
  type: "connection" | "approval";
  message?: string;
  question?: string;
  toolkits?: ConnectionToolkit[];
  calls?: ApprovalToolCall[];
}

export interface AttachedFile {
  id: string;
  name: string;
  file?: File;
  url?: string;
  size?: number;
  status: "idle" | "uploading" | "uploaded" | "error";
  error?: string;
}

export interface MessageAttachment {
  name: string;
  url: string;
  size?: number;
}

export interface AgentMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
  fileUrls?: string[];
  attachments?: MessageAttachment[];
}

export interface AgentProgress {
  step: string;
  label: string;
  detail?: string;
  tools?: string[];
  timestamp: number;
}

export interface AgentState {
  conversationId: string | null;
  status: AgentStatus;
  progress: AgentProgress | null;
  interrupt: AgentInterrupt | null;
  messages: AgentMessage[];
  error: string | null;
  title: string | null;
  isTitleUpdating: boolean;
  attachedFiles: AttachedFile[];

  // Actions
  sendUserMessage: (
    userMessage: string,
    fileUrls?: string[],
    attachments?: MessageAttachment[],
  ) => void;
  setConversationId: (id: string) => void;
  setTitle: (title: string) => void;
  setStatus: (status: AgentStatus) => void;
  setProgress: (progress: AgentProgress | null) => void;
  setInterrupt: (interrupt: AgentInterrupt | null) => void;
  appendAssistantChunk: (chunk: string) => void;
  appendAssistantMessage: (content: string) => void;
  setMessages: (messages: AgentMessage[]) => void;
  setError: (message: string) => void;
  addAttachedFile: (file: AttachedFile) => void;
  updateAttachedFile: (id: string, updates: Partial<AttachedFile>) => void;
  removeAttachedFile: (id: string) => void;
  clearAttachedFiles: () => void;
  reset: () => void;
}

// Initial state
const INITIAL_STATE: Pick<
  AgentState,
  | "conversationId"
  | "status"
  | "progress"
  | "interrupt"
  | "messages"
  | "error"
  | "title"
  | "isTitleUpdating"
  | "attachedFiles"
> = {
  conversationId: null,
  status: "idle",
  progress: null,
  interrupt: null,
  messages: [],
  error: null,
  title: null,
  isTitleUpdating: false,
  attachedFiles: [],
};

// Store
export const useAgentStore = create<AgentState>((set, get) => ({
  ...INITIAL_STATE,

  // Optimistic user message
  sendUserMessage: (userMessage, fileUrls, attachments) => {
    const message: AgentMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: userMessage,
      createdAt: Date.now(),
      fileUrls: fileUrls && fileUrls.length > 0 ? fileUrls : undefined,
      attachments:
        attachments && attachments.length > 0 ? attachments : undefined,
    };
    set({
      status: "running",
      progress: null,
      error: null,
      messages: [...get().messages, message],
    });
  },

  // Attached files actions
  addAttachedFile: (file) =>
    set({ attachedFiles: [...get().attachedFiles, file] }),
  updateAttachedFile: (id, updates) =>
    set({
      attachedFiles: get().attachedFiles.map((f) =>
        f.id === id ? { ...f, ...updates } : f,
      ),
    }),
  removeAttachedFile: (id) =>
    set({
      attachedFiles: get().attachedFiles.filter((f) => f.id !== id),
    }),
  clearAttachedFiles: () => set({ attachedFiles: [] }),

  // Set conversation ID
  setConversationId: (id) => set({ conversationId: id }),

  // Set title with animation trigger
  setTitle: (title) => {
    const trimmed = title.trim();
    if (!trimmed || trimmed === get().title) return;
    set({ title: trimmed, isTitleUpdating: true });
    setTimeout(() => {
      set({ isTitleUpdating: false });
    }, 1500);
  },

  // Set agent status
  setStatus: (status) =>
    set({
      status,
      ...(status !== "running" ? { progress: null } : {}),
      ...(status !== "interrupted" ? { interrupt: null } : {}),
    }),

  // Set live agent progress
  setProgress: (progress) => set({ progress }),

  // Set agent interrupt
  setInterrupt: (interrupt) => set({ interrupt, progress: null }),

  // Append streaming chunk
  appendAssistantChunk: (chunk) => {
    if (!chunk) return;
    const messages = get().messages;
    const lastMsg = messages[messages.length - 1];

    if (lastMsg && lastMsg.role === "assistant") {
      const updated = [...messages];
      updated[updated.length - 1] = {
        ...lastMsg,
        content: lastMsg.content + chunk,
      };
      set({ messages: updated, status: "running" });
      return;
    }

    const message: AgentMessage = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: chunk,
      createdAt: Date.now(),
    };
    set({
      status: "running",
      messages: [...messages, message],
    });
  },

  // Finalize assistant message
  appendAssistantMessage: (content) => {
    const trimmed = content.trim();
    const messages = get().messages;
    const lastMsg = messages[messages.length - 1];

    // Synchronize final content with streamed assistant message
    if (lastMsg && lastMsg.role === "assistant") {
      if (trimmed && lastMsg.content !== trimmed) {
        const updated = [...messages];
        updated[updated.length - 1] = {
          ...lastMsg,
          content: trimmed,
        };
        set({ status: "done", progress: null, messages: updated });
        return;
      }
      set({ status: "done", progress: null });
      return;
    }

    if (!trimmed) {
      set({ status: "done", progress: null });
      return;
    }

    const message: AgentMessage = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: trimmed,
      createdAt: Date.now(),
    };
    set({
      status: "done",
      progress: null,
      messages: [...messages, message],
    });
  },

  // Set past messages directly from backend history
  setMessages: (messages) => set({ messages, error: null }),

  // Set error
  setError: (message) =>
    set({ status: "error", progress: null, error: message }),

  // Reset store
  reset: () => set({ ...INITIAL_STATE }),
}));
