"use client";

import { Suspense, useState, useRef, useEffect, useMemo } from "react";
import { Send, Menu } from "lucide-react";
import Markdown from "react-markdown";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DefaultChatTransport } from "ai";
import { useChat } from "@ai-sdk/react";
import { Sidebar } from "@/components/sidebar";
import { EmergencyAlert } from "@/components/emergency-alert";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getConversation } from "@/features/chat/queries";
import { createConversation } from "@/features/chat/mutations";
import { useRouter, useSearchParams } from "next/navigation";

function Chat() {
  const [text, setText] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [errorBlocked, setErrorBlocked] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const conversationId = searchParams.get("conversation");
  console.log("conversation id", conversationId);
  const queryClient = useQueryClient();

  const { data: conversation } = useQuery({
    ...getConversation(conversationId),
  });

  const isBlocked = errorBlocked || conversation?.status === "critical";

  const createMutation = useMutation({
    ...createConversation(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });

  const { messages, sendMessage, status, setMessages } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/chat",
    }),
    onError: (error) => {
      console.log("[Chat] Error received:", error.message);
      if (error.message.includes("403") || error.message.includes("blocked")) {
        console.log("[Chat] Conversation blocked - showing emergency UI");
        setErrorBlocked(true);
      }
    },
  });

  const prevConversationId = useRef(conversationId);
  useEffect(() => {
    const prev = prevConversationId.current;
    if (prev !== conversationId && prev && conversationId) {
      setMessages([]);
    }
    prevConversationId.current = conversationId;
  }, [conversationId, setMessages]);

  const prevStatus = useRef(status);
  useEffect(() => {
    if (
      prevStatus.current === "streaming" &&
      status === "ready" &&
      conversationId
    ) {
      queryClient.invalidateQueries({
        queryKey: ["conversations", conversationId],
      });
      setMessages([]);
    }
    prevStatus.current = status;
  }, [status, conversationId, queryClient, setMessages]);

  const loading = status !== "ready";
  const showWelcome = !conversationId || !conversation;
  const isStreaming = status === "streaming" || status === "submitted";

  const displayMessages = useMemo(() => {
    if (!conversationId) return messages;
    const dbMessages = conversation?.messages ?? [];
    if (!isStreaming) return dbMessages;
    const lastUser = messages.filter((m) => m.role === "user").slice(-1); //extracting and appending frontend message state until db updates with this message response
    const lastAssistant = messages
      .filter((m) => m.role === "assistant")
      .slice(-1); //extracting and appending frontend message state until db updates with this message response
    return [...dbMessages, ...lastUser, ...lastAssistant]; //IMPORTANT
  }, [conversationId, conversation?.messages, messages, isStreaming]); //IMPORTANT

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    requestAnimationFrame(() => {
      scrollToBottom();
    });
  }, [displayMessages]);

  //handle new prompt from user
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    if (!conversationId) {
      const newConversation = await createMutation.mutateAsync(
        text.trim().slice(0, 40),
      );
      router.push(`/chat?conversation=${newConversation.id}`);
      sendMessage({ text }, { body: { conversationId: newConversation.id } });
    } else {
      sendMessage({ text }, { body: { conversationId } });
    }

    setText("");
  };

  return (
    <div className="flex h-screen bg-background">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="px-4 py-3 border-b border-border sm:px-6 sm:py-4">
          <div className="flex items-center gap-3">
            <Button
              onClick={() => setSidebarOpen(true)}
              variant="ghost"
              size="icon"
              className="h-8 w-8 md:hidden"
            >
              <Menu className="h-4 w-4" />
            </Button>
            <span className="text-sm font-medium text-muted-foreground">
              Mindnest
            </span>
          </div>
        </header>

        <main className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 w-full overflow-y-auto">
            {isBlocked ? (
              <EmergencyAlert />
            ) : (
              <div className="max-w-2xl mx-auto py-4 px-4 space-y-3 sm:py-6 sm:px-6 sm:space-y-4">
                {showWelcome && displayMessages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center min-h-[50vh]">
                    <h1 className="text-xl font-medium text-foreground mb-2">
                      Welcome to Mindnest
                    </h1>
                    <p className="text-sm text-muted-foreground text-center max-w-sm">
                      A quiet space to talk things through. Type anything to
                      begin.
                    </p>
                  </div>
                ) : (
                  <>
                    {displayMessages.map((message, index) => {
                      const rawText =
                        "content" in message
                          ? message.content
                          : "parts" in message
                            ? message.parts
                                .filter((p) => p.type === "text")
                                .map((p) => p.text)
                                .join("")
                            : "";
                      return (
                        <div
                          key={message.id || index}
                          className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
                        >
                          <div
                            className={`max-w-[85%] sm:max-w-[80%] px-3 py-2.5 text-sm leading-relaxed sm:px-4 sm:py-3 ${
                              message.role === "user"
                                ? "bg-primary text-primary-foreground rounded-lg rounded-br-sm"
                                : "bg-muted text-foreground rounded-lg rounded-bl-sm"
                            }`}
                          >
                            <Markdown
                              components={{
                                p: ({ children }) => (
                                  <p className="mb-2 last:mb-0">{children}</p>
                                ),
                                ul: ({ children }) => (
                                  <ul className="list-disc pl-4 mb-2">
                                    {children}
                                  </ul>
                                ),
                                ol: ({ children }) => (
                                  <ol className="list-decimal pl-4 mb-2">
                                    {children}
                                  </ol>
                                ),
                                li: ({ children }) => (
                                  <li className="mb-1">{children}</li>
                                ),
                                strong: ({ children }) => (
                                  <strong className="font-semibold">
                                    {children}
                                  </strong>
                                ),
                                em: ({ children }) => (
                                  <em className="italic">{children}</em>
                                ),
                                code: ({ children, className }) => {
                                  const isBlock =
                                    className?.includes("language-");
                                  if (isBlock) {
                                    return (
                                      <code className="block bg-background/50 rounded p-2 my-2 text-xs overflow-x-auto">
                                        {children}
                                      </code>
                                    );
                                  }
                                  return (
                                    <code className="bg-background/50 rounded px-1.5 py-0.5 text-xs">
                                      {children}
                                    </code>
                                  );
                                },
                                blockquote: ({ children }) => (
                                  <blockquote className="border-l-2 border-muted-foreground/30 pl-3 italic my-2">
                                    {children}
                                  </blockquote>
                                ),
                                h1: ({ children }) => (
                                  <h1 className="text-lg font-bold mb-2">
                                    {children}
                                  </h1>
                                ),
                                h2: ({ children }) => (
                                  <h2 className="text-base font-bold mb-2">
                                    {children}
                                  </h2>
                                ),
                                h3: ({ children }) => (
                                  <h3 className="text-sm font-bold mb-1">
                                    {children}
                                  </h3>
                                ),
                                a: ({ children, href }) => (
                                  <a
                                    href={href}
                                    className="underline underline-offset-2"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                  >
                                    {children}
                                  </a>
                                ),
                              }}
                            >
                              {rawText}
                            </Markdown>
                          </div>
                        </div>
                      );
                    })}
                    {loading && (
                      <div className="flex justify-start">
                        <div className="bg-muted rounded-lg rounded-bl-sm px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground/40 animate-pulse" />
                            <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground/40 animate-pulse [animation-delay:150ms]" />
                            <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground/40 animate-pulse [animation-delay:300ms]" />
                          </div>
                        </div>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </>
                )}
              </div>
            )}
          </div>

          <div className="px-4 py-3 sm:px-6 sm:py-4">
            <form
              onSubmit={handleSearch}
              className="relative max-w-2xl mx-auto"
            >
              <Input
                type="text"
                placeholder={
                  isBlocked
                    ? "This conversation has been paused"
                    : "What's on your mind?"
                }
                value={text}
                onChange={(e) => setText(e.target.value)}
                disabled={loading || isBlocked}
                className="pr-12 h-12 text-sm bg-card"
              />
              <Button
                type="submit"
                size="icon"
                variant="ghost"
                className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 text-muted-foreground hover:text-foreground"
                disabled={!text.trim() || loading || isBlocked}
              >
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense>
      <Chat />
    </Suspense>
  );
}
