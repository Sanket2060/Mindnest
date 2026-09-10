"use client";

import { useState, useRef, useEffect } from "react";
import { Send } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DefaultChatTransport } from "ai";
import { useChat } from "@ai-sdk/react";
import { Sidebar } from "@/components/sidebar";
import { useChatStore } from "@/lib/store";

export default function Home() {
  const [text, setText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const {
    conversations,
    activeConversationId,
    createConversation,
    addMessage,
  } = useChatStore();

  const activeConversation = conversations.find(
    (c) => c.id === activeConversationId,
  );

  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/chat",
    }),
  });

  const loading = status !== "ready";

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    let conversationId = activeConversationId;
    if (!conversationId) {
      conversationId = createConversation();
    }

    const userMessage = {
      id: crypto.randomUUID(),
      role: "user" as const,
      content: text.trim(),
    };
    addMessage(conversationId, userMessage);

    sendMessage({ text });
    setText("");
  };

  return (
    <div className="flex h-screen bg-background">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="px-6 py-4 border-b border-border">
          <span className="text-sm font-medium text-muted-foreground">
            Serenity
          </span>
        </header>

        <main className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 w-full overflow-y-auto">
            <div className="max-w-2xl mx-auto py-6 px-6 space-y-4">
              {!activeConversation || messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center min-h-[50vh]">
                  <h1 className="text-xl font-medium text-foreground mb-2">
                    Welcome to Serenity
                  </h1>
                  <p className="text-sm text-muted-foreground text-center max-w-sm">
                    A quiet space to talk things through. Type anything to begin.
                  </p>
                </div>
              ) : (
                <>
                  {messages.map((message, index) => (
                    <div
                      key={index}
                      className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[80%] px-4 py-3 text-sm leading-relaxed ${
                          message.role === "user"
                            ? "bg-primary text-primary-foreground rounded-lg rounded-br-sm"
                            : "bg-muted text-foreground rounded-lg rounded-bl-sm"
                        }`}
                      >
                        {message.parts.map((part, index) =>
                          part.type === "text" ? (
                            <span key={index}>{part.text}</span>
                          ) : null,
                        )}
                      </div>
                    </div>
                  ))}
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
          </div>

          <div className="px-6 py-4">
            <form onSubmit={handleSearch} className="relative max-w-2xl mx-auto">
              <Input
                type="text"
                placeholder="What's on your mind?"
                value={text}
                onChange={(e) => setText(e.target.value)}
                disabled={loading}
                className="pr-12 h-12 text-sm bg-card"
              />
              <Button
                type="submit"
                size="icon"
                variant="ghost"
                className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 text-muted-foreground hover:text-foreground"
                disabled={!text.trim() || loading}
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
