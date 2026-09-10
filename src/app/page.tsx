"use client";

import { useState, useRef, useEffect } from "react";
import { Send } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { readStreamableValue } from "@ai-sdk/rsc";

interface Message {
  role: "user" | "assistant";
  content: string;
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState("");
const [messages, setMessages] = useState<Message[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem("serenity-messages", JSON.stringify(messages));
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const generate = async (newMessages: Message[]) => {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: newMessages }),
    });
    const data = await res.json();
    setMessages((prev) => [
      ...prev,
      { role: "assistant", content: data.response },
    ]);
    return data.output;
  };

  const handleSearch = async (e: React.FormEvent) => {
    setLoading(true);
    e.preventDefault();
    if (!query.trim()) return;

    const userMessage = query.trim();
    setQuery("");
    const newMessages = [
      ...messages,
      { role: "user" as const, content: userMessage },
    ];
    setMessages(newMessages);

    // const res = await fetch('/api/chat', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({ messages: newMessages }),
    // });

    const { output } = await generate(newMessages);
    // const data = await res.json();
    // setMessages((prev) => [
    //   ...prev,
    //   { role: 'assistant', content: data.response },
    // ]);
    for await (const delta of readStreamableValue(output)) {
      setResponse((currentGeneration) => `${currentGeneration}${delta}`);
    }
    setLoading(false);
  };

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <header className="px-6 py-4">
        <div className="max-w-2xl mx-auto">
          <span className="text-sm font-medium text-muted-foreground">
            Serenity
          </span>
        </div>
      </header>

      <main className="flex-1 flex flex-col px-6">
        <div className="flex-1 w-full max-w-2xl mx-auto flex flex-col">
          {messages?.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center">
              <h1 className="text-xl font-medium text-foreground mb-2">
                Welcome to Serenity
              </h1>
              <p className="text-sm text-muted-foreground text-center max-w-sm">
                A quiet space to talk things through. Type anything to begin.
              </p>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto py-6 space-y-4">
              {messages?.map((message, index) => (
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
                    {message.content}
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
            </div>
          )}

          <div className="border-t border-border py-4">
            <form onSubmit={handleSearch} className="relative">
              <Input
                type="text"
                placeholder="What's on your mind?"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                disabled={loading}
                className="pr-12 h-12 text-sm bg-card"
              />
              <Button
                type="submit"
                size="icon"
                variant="ghost"
                className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 text-muted-foreground hover:text-foreground"
                disabled={!query.trim() || loading}
              >
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
