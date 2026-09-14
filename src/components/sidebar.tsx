"use client";

import { Plus, MessageSquare, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getConversations } from "@/features/chat/queries";
import { deleteConversation } from "@/features/chat/mutations";

export function Sidebar() {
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
  };

  const handleSelect = (id: string) => {
    router.push(`/?conversation=${id}`);
  };

  return (
    <aside className="w-64 h-full bg-sidebar border-r border-sidebar-border flex flex-col">
      <div className="p-3">
        <Button
          onClick={handleNew}
          variant="ghost"
          className="w-full justify-start gap-2 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        >
          <Plus className="h-4 w-4" />
          New chat
        </Button>
      </div>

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
  );
}
