"use client";

import { BookOpen, Plus, MessageSquare, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getConversations } from "@/features/chat/queries";
import { deleteConversation } from "@/features/chat/mutations";
import { ConversationAccountPrompt } from "@/features/chat/components/conversation-account-prompt";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: conversations = [] } = useQuery({ ...getConversations() });
  const deleteMutation = useMutation({
    ...deleteConversation(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });

  const handleNew = () => {
    router.push("/");
    onClose();
  };

  const handleSelect = (id: string) => {
    router.push(`/?conversation=${id}`);
    onClose();
  };

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`
          fixed inset-y-0 left-0 z-50 w-64 bg-sidebar border-r border-sidebar-border flex flex-col transition-transform duration-200 ease-in-out
          md:static md:translate-x-0
          ${open ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        <div className="flex items-center justify-between p-3 md:block">
          <Button
            onClick={handleNew}
            variant="ghost"
            className="w-full justify-start gap-2 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          >
            <Plus className="h-4 w-4" />
            New chat
          </Button>
          <Button
            onClick={onClose}
            variant="ghost"
            size="icon"
            className="absolute right-2 top-3 h-8 w-8 md:hidden"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="px-3 pb-3">
          <Button
            onClick={() => {
              router.push("/journal");
              onClose();
            }}
            variant="ghost"
            className="w-full justify-start gap-2 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          >
            <BookOpen className="h-4 w-4" />
            Journal
          </Button>
        </div>

        <ConversationAccountPrompt
          hasConversations={conversations.length > 0}
        />

        <div className="flex-1 overflow-y-auto px-2 pb-4">
          {conversations.length === 0 ? (
            <p className="px-3 py-8 text-xs text-muted-foreground text-center">
              No conversations yet
            </p>
          ) : (
            <div className="space-y-0.5">
              {conversations.map((conversation) => (
                <div
                  key={conversation.id}
                  className="group flex items-center gap-2 px-3 py-2 rounded-md cursor-pointer text-sm transition-colors text-sidebar-foreground hover:bg-sidebar-accent/50"
                  onClick={() => handleSelect(conversation.id)}
                >
                  <MessageSquare className="h-4 w-4 shrink-0 opacity-60" />
                  <span className="truncate flex-1">{conversation.title}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteMutation.mutate(conversation.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-destructive/10 hover:text-destructive transition-opacity"
                  >
                    <Trash2 className="h-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
