"use client";

import { useEffect, useState, useRef } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { useAuth } from "@/components/auth/AuthProvider";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { format } from "date-fns";

interface ChatProps {
  roomId: string;
}

interface ChatMessageWithSender {
  id: string;
  sender_id: string;
  message: string;
  created_at: string;
  sender_username?: string;
}

export function Chat({ roomId }: ChatProps) {
  const { user } = useAuth();
  const supabase = createBrowserSupabaseClient();
  const [messages, setMessages] = useState<Array<{ id: string; sender_id: string; message: string; created_at: string; sender_username?: string }>>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  // Fetch initial messages
  useEffect(() => {
    const fetchMessages = async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("*, profiles(username)")
        .eq("room_id", roomId)
        .order("created_at", { ascending: true });

      if (!error && data) {
        setMessages(data as unknown as ChatMessageWithSender[]);
        setUnreadCount(0);
      }
    };

    fetchMessages();

    // Subscribe to new messages
    const channel = supabase.channel(`room:${roomId}:chat`);

    channel
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          const newMessage = payload.new as unknown as ChatMessageWithSender;
          setMessages((prev) => {
            const exists = prev.some((m) => m.id === newMessage.id);
            if (exists) return prev;
            return [...prev, newMessage];
          });
          // If the message is from another user, increment unread
          if (newMessage.sender_id !== user?.id) {
            setUnreadCount((c) => c + 1);
          }
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, roomId, user?.id]);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !user) return;

    setSending(true);
    try {
      const { error } = await supabase.from("messages").insert({
        room_id: roomId,
        sender_id: user.id,
        message: input.trim(),
      });

      if (error) throw error;
      setInput("");
    } catch (err) {
      console.error("Failed to send message:", err);
    } finally {
      setSending(false);
    }
  };

  const handleMarkRead = () => {
    setUnreadCount(0);
  };

  return (
    <Card padding="md" className="flex flex-col h-full gap-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-muted">Chat</h3>
        {unreadCount > 0 ? (
          <Badge variant="mint" onClick={handleMarkRead} className="cursor-pointer">
            {unreadCount} unread
          </Badge>
        ) : null}
      </div>

      <div className="flex-1 min-h-[200px] max-h-[400px] overflow-y-auto border border-border rounded-lg bg-surface p-3 space-y-2 scroll-smooth">
        {messages.length === 0 ? (
          <p className="text-xs text-muted text-center">No messages yet</p>
        ) : (
          messages.map((msg) => {
            const isMine = msg.sender_id === user?.id;
            const time = msg.created_at ? format(new Date(msg.created_at), "h:mm a") : "";
            return (
              <div
                key={msg.id}
                className={`flex ${
                  isMine ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[80%] rounded-lg p-2 text-sm ${
                    isMine
                      ? "bg-purple text-purple-soft self-end"
                      : "bg-subtle text-foreground self-start"
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="text-xs font-bold">
                      {isMine ? "You" : msg.sender_username ?? "Player"}
                    </span>
                    <span className="text-[10px] text-muted">{time}</span>
                  </div>
                  <div>{msg.message}</div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSend} className="flex gap-2">
        <Input
          placeholder="Type a message..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={!user}
        />
        <Button
          type="submit"
          variant="primary"
          size="sm"
          disabled={!user || sending || !input.trim()}
        >
          Send
        </Button>
      </form>
    </Card>
  );
}
