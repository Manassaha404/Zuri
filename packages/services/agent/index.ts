import fs from "fs";
import { chatDto, chatDtoType } from "./dto-model";
import { Agent } from "./graph";
import { type AgentProgressPayload } from "./state";
import { Command, isGraphInterrupt } from "@langchain/langgraph";
import { HumanMessage } from "@langchain/core/messages";
import db, { eq, desc, and, sql } from "@repo/database";
import { conversations } from "@repo/database/models";
import { AppError } from "@repo/error";
import {
  isDownloadableUrl,
  downloadRemoteFile,
  splitter,
  textOf,
} from "./utils";
import { store } from "./pg-for-agent";
import { MemoryType } from "./model";
import loadAnyDocument from "./doc-loader";
import { vectorStore } from "./vectorStore";
import {
  ToolService,
  type UserConnectedAccount,
  type AvailableToolkitsOptions,
} from "./toolService";
import redis from "@repo/redis";
import { TokenUsageCallbackHandler, runWithTokenTracker } from "./tokenTracker";
export interface AgentChatCallbacks {
  onChunk?: (chunk: string) => Promise<void> | void;
  onProgress?: (progress: AgentProgressPayload) => Promise<void> | void;
}

export type { AgentProgressPayload, UserConnectedAccount };
export {
  extractYouTubeUrls,
  isYouTubeUrl,
  loadYouTubeTranscript,
} from "./youtube";
export { ToolService };
export { getMCPClient, getMCPServerTools, type MCPClientOptions } from "./mcp";

class AgentService {
  private static async streamAgentRun(
    input: any,
    config: {
      configurable: { thread_id: string; user_id: string };
      recursionLimit: number;
      callbacks?: any[];
    },
    callbacks: AgentChatCallbacks,
  ) {
    const stream = await Agent.stream(input, {
      ...config,
      streamMode: ["messages", "custom"],
      subgraphs: true,
    });

    for await (const [, mode, data] of stream) {
      if (mode === "custom" && callbacks.onProgress) {
        await callbacks.onProgress(data as AgentProgressPayload);
      } else if (mode === "messages" && callbacks.onChunk) {
        const [msgChunk, metadata] = data as [any, Record<string, any>];
        const node = metadata?.langgraph_node;
        const isAiChunk =
          msgChunk?._getType?.() === "ai" ||
          msgChunk?.constructor?.name === "AIMessageChunk" ||
          msgChunk?.getType?.() === "ai";
        const isToolCallChunk =
          (Array.isArray(msgChunk?.tool_call_chunks) &&
            msgChunk.tool_call_chunks.length > 0) ||
          (Array.isArray(msgChunk?.tool_calls) &&
            msgChunk.tool_calls.length > 0);
        if (isToolCallChunk) continue;

        if (
          isAiChunk &&
          (node === "llm_call" || node === "rag_node" || node === "generate")
        ) {
          const text =
            typeof msgChunk.content === "string"
              ? msgChunk.content
              : Array.isArray(msgChunk.content)
                ? msgChunk.content
                    .map((c: any) =>
                      typeof c === "string"
                        ? c
                        : c?.type === "text"
                          ? (c.text ?? "")
                          : "",
                    )
                    .join("")
                : "";
          if (text) {
            await callbacks.onChunk(text);
          }
        }
      }
    }
  }

  static async getAllConversations(userId: string) {
    return await db
      .select()
      .from(conversations)
      .where(eq(conversations.userId, userId))
      .orderBy(desc(conversations.updatedAt));
  }

  public async getAllConversations(userId: string) {
    return AgentService.getAllConversations(userId);
  }

  static async togglePinConversation(
    conversationId: string,
    userId: string,
    isPinned?: boolean,
  ) {
    const [existing] = await db
      .select()
      .from(conversations)
      .where(
        and(
          eq(conversations.conversationId, conversationId),
          eq(conversations.userId, userId),
        ),
      );

    if (!existing) {
      throw new AppError("NOT_FOUND", "Conversation not found");
    }

    const nextIsPinned =
      typeof isPinned === "boolean" ? isPinned : !existing.isPinned;

    const [updated] = await db
      .update(conversations)
      .set({ isPinned: nextIsPinned })
      .where(
        and(
          eq(conversations.conversationId, conversationId),
          eq(conversations.userId, userId),
        ),
      )
      .returning();

    return updated;
  }

  public async togglePinConversation(
    conversationId: string,
    userId: string,
    isPinned?: boolean,
  ) {
    return AgentService.togglePinConversation(conversationId, userId, isPinned);
  }

  static async pinConversation(
    conversationId: string,
    userId: string,
    isPinned: boolean = true,
  ) {
    return AgentService.togglePinConversation(conversationId, userId, isPinned);
  }

  public async pinConversation(
    conversationId: string,
    userId: string,
    isPinned: boolean = true,
  ) {
    return AgentService.pinConversation(conversationId, userId, isPinned);
  }

  static async updateConversationTitle(
    conversationId: string,
    userId: string,
    title: string,
  ) {
    const trimmed = title.trim();
    if (!trimmed) {
      throw new AppError("BAD_REQUEST", "Title cannot be empty");
    }

    const [updated] = await db
      .update(conversations)
      .set({ title: trimmed, updatedAt: new Date() })
      .where(
        and(
          eq(conversations.conversationId, conversationId),
          eq(conversations.userId, userId),
        ),
      )
      .returning();

    if (!updated) {
      throw new AppError("NOT_FOUND", "Conversation not found");
    }

    return updated;
  }

  public async updateConversationTitle(
    conversationId: string,
    userId: string,
    title: string,
  ) {
    return AgentService.updateConversationTitle(conversationId, userId, title);
  }

  static async deleteConversation(conversationId: string, userId: string) {
    const [deleted] = await db
      .delete(conversations)
      .where(
        and(
          eq(conversations.conversationId, conversationId),
          eq(conversations.userId, userId),
        ),
      )
      .returning();

    if (!deleted) {
      throw new AppError("NOT_FOUND", "Conversation not found");
    }

    try {
      await db.execute(
        sql`DELETE FROM checkpoint_writes WHERE thread_id = ${conversationId}`,
      );
      await db.execute(
        sql`DELETE FROM checkpoint_blobs WHERE thread_id = ${conversationId}`,
      );
      await db.execute(
        sql`DELETE FROM checkpoints WHERE thread_id = ${conversationId}`,
      );
    } catch {
      // Best effort checkpoint cleanup
    }

    return deleted;
  }

  public async deleteConversation(conversationId: string, userId: string) {
    return AgentService.deleteConversation(conversationId, userId);
  }

  static async getConversationMessages(
    conversationId: string,
    userId?: string,
  ) {
    let conversationTitle = "New Chat";
    if (userId) {
      const [conversation] = await db
        .select()
        .from(conversations)
        .where(
          and(
            eq(conversations.conversationId, conversationId),
            eq(conversations.userId, userId),
          ),
        );
      if (!conversation) {
        return { conversationId, title: "New Chat", messages: [] };
      }
      conversationTitle = conversation.title;
    }

    const state = await Agent.getState({
      configurable: { thread_id: conversationId },
    });

    const rawMessages = (state?.values as any)?.messages ?? [];

    const messages = rawMessages
      .filter((m: any) => {
        const type =
          m?.type ?? (typeof m?._getType === "function" ? m._getType() : "");
        return type === "human" || type === "ai";
      })
      .map((m: any, index: number) => {
        const type =
          m?.type ?? (typeof m?._getType === "function" ? m._getType() : "");
        const rawContent = m.content;
        const content =
          typeof rawContent === "string"
            ? rawContent
            : Array.isArray(rawContent)
              ? rawContent
                  .map((c: any) =>
                    typeof c === "string" ? c : (c?.text ?? ""),
                  )
                  .join("")
              : (m?.kwargs?.content ?? textOf(rawContent));

        const fileUrls =
          Array.isArray(m.additional_kwargs?.fileUrls) &&
          m.additional_kwargs.fileUrls.length > 0
            ? (m.additional_kwargs.fileUrls as string[])
            : undefined;

        const attachments =
          Array.isArray(m.additional_kwargs?.attachments) &&
          m.additional_kwargs.attachments.length > 0
            ? (m.additional_kwargs.attachments as Array<{
                name: string;
                url: string;
                size?: number;
              }>)
            : undefined;

        return {
          id: m.id || `${conversationId}-${index}`,
          role: type === "human" ? "user" : "assistant",
          content,
          fileUrls,
          attachments,
          createdAt:
            m.additional_kwargs?.timestamp ||
            m.response_metadata?.created_at ||
            Date.now(),
        };
      });

    const resolvedTitle = (state?.values as any)?.title || conversationTitle;

    return {
      conversationId,
      title: resolvedTitle,
      messages,
    };
  }

  public async getConversationMessages(
    conversationId: string,
    userId?: string,
  ) {
    return AgentService.getConversationMessages(conversationId, userId);
  }

  static async chat(payload: chatDtoType, callbacks?: AgentChatCallbacks) {
    let {
      userId,
      userMessage,
      conversationId,
      fileUrls,
      attachments,
      isFilesInclude,
    } = await chatDto.parseAsync(payload);
    const hasFiles = Boolean(
      (fileUrls && fileUrls.length > 0) || isFilesInclude,
    );
    // for safety, conversation id created in trpc call backend
    if (!conversationId) {
      conversationId = crypto.randomUUID();
    }
    const tokenTracker = new TokenUsageCallbackHandler();
    // Config for passing conversation id and user id each turn with high recursion limit for complex multi-tool workflows
    const config = {
      configurable: { thread_id: conversationId, user_id: userId },
      recursionLimit: 150,
      callbacks: [tokenTracker],
    };

    // Store query fileUrls and attachments in HumanMessage additional_kwargs for PostgresSaver checkpoint persistence
    const userHumanMessage = new HumanMessage({
      content: userMessage,
      additional_kwargs: {
        fileUrls: fileUrls && fileUrls.length > 0 ? fileUrls : [],
        attachments: attachments && attachments.length > 0 ? attachments : [],
        timestamp: Date.now(),
      },
    });

    if (callbacks?.onChunk || callbacks?.onProgress) {
      try {
        await runWithTokenTracker(tokenTracker, () =>
          AgentService.streamAgentRun(
            {
              messages: [userHumanMessage],
              isFilesInclude: hasFiles,
            },
            config,
            callbacks,
          ),
        );
      } catch (err: any) {
        if (!isGraphInterrupt(err) && err?.name !== "GraphInterrupt") {
          throw err;
        }
      }

      const state = await Agent.getState(config);
      const interrupts =
        state.tasks?.flatMap((t: any) => t.interrupts ?? []) ?? [];
      if (interrupts.length > 0) {
        const title = (state?.values as any)?.title;
        return {
          conversationId,
          output: "",
          title,
          isInterrupted: true,
          interrupt: interrupts[0]?.value,
          tokenUsage: tokenTracker.getTotals(),
          result: { output: "", title },
        };
      }

      const messages = (state?.values as any)?.messages ?? [];
      const lastMessage = messages[messages.length - 1];
      const output =
        typeof lastMessage?.content === "string"
          ? lastMessage.content
          : Array.isArray(lastMessage?.content)
            ? lastMessage.content
                .map((c: any) => (typeof c === "string" ? c : (c?.text ?? "")))
                .join("")
            : (lastMessage?.kwargs?.content ?? "");

      const title = (state?.values as any)?.title;

      return {
        conversationId,
        output,
        title,
        isInterrupted: false,
        tokenUsage: tokenTracker.getTotals(),
        result: { output, title },
      };
    }

    let result: any = null;
    try {
      result = await runWithTokenTracker(tokenTracker, () =>
        Agent.invoke(
          {
            messages: [userHumanMessage],
            isFilesInclude: hasFiles,
          },
          config,
        ),
      );
    } catch (err: any) {
      if (!isGraphInterrupt(err) && err?.name !== "GraphInterrupt") {
        throw err;
      }
    }

    const state = await Agent.getState(config);
    const interrupts =
      state.tasks?.flatMap((t: any) => t.interrupts ?? []) ?? [];
    if (interrupts.length > 0) {
      const title = (state?.values as any)?.title || (result as any)?.title;
      return {
        conversationId,
        output: "",
        title,
        isInterrupted: true,
        interrupt: interrupts[0]?.value,
        tokenUsage: tokenTracker.getTotals(),
        result: { output: "", title },
      };
    }

    const messages = (result as any)?.messages ?? [];
    const lastMessage = messages[messages.length - 1];
    const output =
      typeof lastMessage?.content === "string"
        ? lastMessage.content
        : Array.isArray(lastMessage?.content)
          ? lastMessage.content
              .map((c: any) => (typeof c === "string" ? c : (c?.text ?? "")))
              .join("")
          : (lastMessage?.kwargs?.content ?? "");

    const title = result.title;

    return {
      conversationId,
      output,
      title,
      isInterrupted: false,
      tokenUsage: tokenTracker.getTotals(),
      result: { output, title },
    };
  }

  public async chat(payload: chatDtoType, callbacks?: AgentChatCallbacks) {
    return AgentService.chat(payload, callbacks);
  }

  static async resumeChat(
    payload: {
      userId: string;
      conversationId: string;
      resumeValue: any;
    },
    callbacks?: AgentChatCallbacks,
  ) {
    const { userId, conversationId, resumeValue } = payload;
    const tokenTracker = new TokenUsageCallbackHandler();
    const config = {
      configurable: { thread_id: conversationId, user_id: userId },
      recursionLimit: 150,
      callbacks: [tokenTracker],
    };

    const command = new Command({ resume: resumeValue });

    if (callbacks?.onChunk || callbacks?.onProgress) {
      try {
        await runWithTokenTracker(tokenTracker, () =>
          AgentService.streamAgentRun(command, config, callbacks),
        );
      } catch (err: any) {
        if (!isGraphInterrupt(err) && err?.name !== "GraphInterrupt") {
          throw err;
        }
      }

      const state = await Agent.getState(config);
      const interrupts =
        state.tasks?.flatMap((t: any) => t.interrupts ?? []) ?? [];
      if (interrupts.length > 0) {
        const title = (state?.values as any)?.title;
        return {
          conversationId,
          output: "",
          title,
          isInterrupted: true,
          interrupt: interrupts[0]?.value,
          tokenUsage: tokenTracker.getTotals(),
          result: { output: "", title },
        };
      }

      const messages = (state?.values as any)?.messages ?? [];
      const lastMessage = messages[messages.length - 1];
      const output =
        typeof lastMessage?.content === "string"
          ? lastMessage.content
          : Array.isArray(lastMessage?.content)
            ? lastMessage.content
                .map((c: any) => (typeof c === "string" ? c : (c?.text ?? "")))
                .join("")
            : (lastMessage?.kwargs?.content ?? "");

      const title = (state?.values as any)?.title;
      return {
        conversationId,
        output,
        title,
        isInterrupted: false,
        tokenUsage: tokenTracker.getTotals(),
        result: { output, title },
      };
    }

    let result: any = null;
    try {
      result = await runWithTokenTracker(tokenTracker, () =>
        Agent.invoke(command as any, config),
      );
    } catch (err: any) {
      if (!isGraphInterrupt(err) && err?.name !== "GraphInterrupt") {
        throw err;
      }
    }
    const state = await Agent.getState(config);
    const interrupts =
      state.tasks?.flatMap((t: any) => t.interrupts ?? []) ?? [];
    if (interrupts.length > 0) {
      const title = (state?.values as any)?.title || (result as any)?.title;
      return {
        conversationId,
        output: "",
        title,
        isInterrupted: true,
        interrupt: interrupts[0]?.value,
        tokenUsage: tokenTracker.getTotals(),
        result: { output: "", title },
      };
    }

    const messages = (result as any)?.messages ?? [];
    const lastMessage = messages[messages.length - 1];
    const output =
      typeof lastMessage?.content === "string"
        ? lastMessage.content
        : Array.isArray(lastMessage?.content)
          ? lastMessage.content
              .map((c: any) => (typeof c === "string" ? c : (c?.text ?? "")))
              .join("")
          : (lastMessage?.kwargs?.content ?? "");

    return {
      conversationId,
      output,
      title: result.title,
      isInterrupted: false,
      tokenUsage: tokenTracker.getTotals(),
      result: { output, title: result.title },
    };
  }

  public async resumeChat(
    payload: {
      userId: string;
      conversationId: string;
      resumeValue: any;
    },
    callbacks?: AgentChatCallbacks,
  ) {
    return AgentService.resumeChat(payload, callbacks);
  }

  static async getUserMemories(userId: string) {
    if (!userId) {
      throw new AppError("UNAUTHORIZED", "User ID is required");
    }

    const items = await store.search(["memories", userId], {
      limit: 200,
    });

    return items.map((item) => {
      const rawType = item.value?.type ?? item.namespace?.[2] ?? "semantic";
      const type: MemoryType =
        rawType === "profile" ||
        rawType === "episodic" ||
        rawType === "semantic" ||
        rawType === "procedural"
          ? rawType
          : "semantic";

      return {
        key: item.key,
        text: typeof item.value?.text === "string" ? item.value.text : "",
        type,
        namespace: item.namespace,
        createdAt: item.createdAt
          ? new Date(item.createdAt).toISOString()
          : new Date().toISOString(),
        updatedAt: item.updatedAt
          ? new Date(item.updatedAt).toISOString()
          : new Date().toISOString(),
      };
    });
  }

  public async getUserMemories(userId: string) {
    return AgentService.getUserMemories(userId);
  }

  static async createUserMemory(
    userId: string,
    payload: { text: string; type: MemoryType },
  ) {
    if (!userId) {
      throw new AppError("UNAUTHORIZED", "User ID is required");
    }

    const trimmed = payload.text.trim();
    if (!trimmed) {
      throw new AppError("BAD_REQUEST", "Memory text cannot be empty");
    }

    const key = crypto.randomUUID();
    const namespace = ["memories", userId, payload.type];

    await store.put(namespace, key, {
      text: trimmed,
      type: payload.type,
    });

    return {
      key,
      text: trimmed,
      type: payload.type,
      namespace,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  public async createUserMemory(
    userId: string,
    payload: { text: string; type: MemoryType },
  ) {
    return AgentService.createUserMemory(userId, payload);
  }

  static async updateUserMemory(
    userId: string,
    payload: {
      key: string;
      text: string;
      type: MemoryType;
      currentNamespace?: string[];
    },
  ) {
    if (!userId) {
      throw new AppError("UNAUTHORIZED", "User ID is required");
    }

    const trimmed = payload.text.trim();
    if (!trimmed) {
      throw new AppError("BAD_REQUEST", "Memory text cannot be empty");
    }

    const newNamespace = ["memories", userId, payload.type];

    // If current namespace was provided and differs, delete from old namespace
    if (
      payload.currentNamespace &&
      payload.currentNamespace.join("/") !== newNamespace.join("/")
    ) {
      try {
        await store.delete(payload.currentNamespace, payload.key);
      } catch {
        // Ignore deletion error if missing
      }
    }

    await store.put(newNamespace, payload.key, {
      text: trimmed,
      type: payload.type,
    });

    return {
      key: payload.key,
      text: trimmed,
      type: payload.type,
      namespace: newNamespace,
      updatedAt: new Date().toISOString(),
    };
  }

  public async updateUserMemory(
    userId: string,
    payload: {
      key: string;
      text: string;
      type: MemoryType;
      currentNamespace?: string[];
    },
  ) {
    return AgentService.updateUserMemory(userId, payload);
  }

  static async deleteUserMemory(
    userId: string,
    payload: {
      key: string;
      namespace?: string[];
      type?: MemoryType;
    },
  ) {
    if (!userId) {
      throw new AppError("UNAUTHORIZED", "User ID is required");
    }

    const targetNamespace = payload.namespace ?? [
      "memories",
      userId,
      payload.type ?? "semantic",
    ];

    await store.delete(targetNamespace, payload.key);

    return {
      key: payload.key,
      success: true,
    };
  }

  public async deleteUserMemory(
    userId: string,
    payload: {
      key: string;
      namespace?: string[];
      type?: MemoryType;
    },
  ) {
    return AgentService.deleteUserMemory(userId, payload);
  }

  static async ingestDocument(
    source: string,
    metadataOptions?: {
      conversationId?: string | null;
      userId?: string | null;
    },
  ) {
    let localFilePath = source;
    let isTempFile = false;

    try {
      // Download remote file if source is a Cloudinary or remote file URL
      if (isDownloadableUrl(source)) {
        localFilePath = await downloadRemoteFile(source);
        isTempFile = true;
      }

      const docs = await loadAnyDocument(localFilePath);
      const chunks = await splitter.splitDocuments(docs);

      for (const chunk of chunks) {
        if (isTempFile || !chunk.metadata.source) {
          chunk.metadata.source = source;
        }
        if (metadataOptions?.conversationId) {
          chunk.metadata.conversationId = metadataOptions.conversationId;
        }
        if (metadataOptions?.userId) {
          chunk.metadata.userId = metadataOptions.userId;
        }
      }

      if (chunks.length > 0) {
        await vectorStore.addDocuments(chunks);
        if (metadataOptions?.conversationId) {
          await redis
            .set(
              `redis:agent:conversation_has_files:${metadataOptions.conversationId}`,
              "1",
            )
            .catch(() => {});
        }
      }

      return {
        success: true,
        chunkCount: chunks.length,
      };
    } finally {
      // Clean up temporary downloaded file
      if (isTempFile && localFilePath) {
        await fs.promises.unlink(localFilePath).catch(() => {});
      }
    }
  }

  public async ingestDocument(
    source: string,
    metadataOptions?: {
      conversationId?: string | null;
      userId?: string | null;
    },
  ) {
    return AgentService.ingestDocument(source, metadataOptions);
  }

  static async getAvailableToolkits(options?: AvailableToolkitsOptions) {
    return ToolService.getAvailableToolkits(options);
  }

  public async getAvailableToolkits(options?: AvailableToolkitsOptions) {
    return ToolService.getAvailableToolkits(options);
  }

  static async getToolkitCategories() {
    return ToolService.getToolkitCategories();
  }

  public async getToolkitCategories() {
    return ToolService.getToolkitCategories();
  }

  static async getUserConnectedAccounts(userId: string) {
    return ToolService.getUserConnectedAccounts(userId);
  }

  public async getUserConnectedAccounts(userId: string) {
    return ToolService.getUserConnectedAccounts(userId);
  }

  static async initiateToolkitConnection(
    userId: string,
    toolkitSlug: string,
    callbackUrl?: string,
  ) {
    return ToolService.initiateToolkitConnection(
      userId,
      toolkitSlug,
      callbackUrl,
    );
  }

  public async initiateToolkitConnection(
    userId: string,
    toolkitSlug: string,
    callbackUrl?: string,
  ) {
    return ToolService.initiateToolkitConnection(
      userId,
      toolkitSlug,
      callbackUrl,
    );
  }

  static async disconnectToolkit(userId: string, connectionId: string) {
    return ToolService.disconnectToolkit(userId, connectionId);
  }

  public async disconnectToolkit(userId: string, connectionId: string) {
    return ToolService.disconnectToolkit(userId, connectionId);
  }

  static async checkToolkitConnectionStatus(
    userId: string,
    connectionId: string,
  ) {
    return ToolService.checkToolkitConnectionStatus(userId, connectionId);
  }

  public async checkToolkitConnectionStatus(
    userId: string,
    connectionId: string,
  ) {
    return ToolService.checkToolkitConnectionStatus(userId, connectionId);
  }

  static async refreshUserConnectedAccounts(userId: string) {
    return ToolService.refreshUserConnectedAccounts(userId);
  }

  public async refreshUserConnectedAccounts(userId: string) {
    return ToolService.refreshUserConnectedAccounts(userId);
  }

  static async syncCatalog(toolkit: string, rawTools?: any[]) {
    return ToolService.syncCatalog(toolkit, rawTools);
  }

  public async syncCatalog(toolkit: string, rawTools?: any[]) {
    return ToolService.syncCatalog(toolkit, rawTools);
  }

  static async ensureCatalog(toolkit: string) {
    return ToolService.ensureCatalog(toolkit);
  }

  public async ensureCatalog(toolkit: string) {
    return ToolService.ensureCatalog(toolkit);
  }
}
export default AgentService;
