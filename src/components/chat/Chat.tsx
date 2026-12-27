"use client";

import { useEffect, useRef, useState } from "react";
import { format } from "date-fns";
import { Send } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { useAuth } from "@/components/auth/AuthProvider";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

interface ChatProps {
  roomId: string;
  isExpanded?: boolean;
  onUnreadCountChange?: (count: number) => void;
  className?: string;
}

interface ChatMessageItem {
  id: string;
  sender_id: string;
  message: string;
  created_at: string;
  sender_username: string;
}

let _supabase: ReturnType<typeof createBrowserSupabaseClient> | null = null;
function getSupabase() {
  if (!_supabase) {
    _supabase = createBrowserSupabaseClient();
  }
  return _supabase;
}

export function Chat({
  roomId,
  isExpanded = true,
  onUnreadCountChange,
  className,
}: ChatProps) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isExpandedRef = useRef(isExpanded);

  useEffect(() => {
    isExpandedRef.current = isExpanded;
    if (isExpanded) {
      setUnreadCount(0);
      onUnreadCountChange?.(0);
    }
  }, [isExpanded, onUnreadCountChange]);

  useEffect(() => {
    onUnreadCountChange?.(unreadCount);
  }, [unreadCount, onUnreadCountChange]);

  // Fetch persistent message history + subscribe to real-time inserts
  useEffect(() => {
    const supabase = getSupabase();
    let active = true;

    const fetchMessages = async () => {
      setLoadingHistory(true);
      const { data, error } = await supabase
        .from("messages")
        .select("id, sender_id, message, created_at, profiles(username)")
        .eq("room_id", roomId)
        .order("created_at", { ascending: true });

      if (!active) return;
      if (!error && data) {
        const mapped: ChatMessageItem[] = data.map((row) => {
          const prof = (row as unknown as { profiles?: { username?: string } | null })
            .profiles;
          return {
            id: row.id,
            sender_id: row.sender_id,
            message: row.message,
            created_at: row.created_at,
            sender_username: prof?.username ?? "Player",
          };
        });
        setMessages(mapped);
      }
      setLoadingHistory(false);
    };

    void fetchMessages();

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
        async (payload) => {
          const raw = payload.new as {
            id: string;
            sender_id: string;
            message: string;
            created_at: string;
          };

          const { data: profile } = await supabase
            .from("profiles")
            .select("username")
            .eq("id", raw.sender_id)
            .maybeSingle();

          const incoming: ChatMessageItem = {
            id: raw.id,
            sender_id: raw.sender_id,
            message: raw.message,
            created_at: raw.created_at,
            sender_username: profile?.username ?? "Player",
          };

          setMessages((prev) => {
            if (prev.some((m) => m.id === incoming.id)) return prev;
            return [...prev, incoming];
          });

          if (raw.sender_id !== user?.id && !isExpandedRef.current) {
            setUnreadCount((c) => c + 1);
          }
        }
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [roomId, user?.id]);

  // Auto-scroll when expanded and messages update
  useEffect(() => {
    if (isExpanded) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isExpanded]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || !user || sending) return;

    setSending(true);
    setSendError(null);
    try {
      const supabase = getSupabase();
      const { error } = await supabase.from("messages").insert({
        room_id: roomId,
        sender_id: user.id,
        message: trimmed,
      });

      if (error) throw new Error(error.message);
      setInput("");
    } catch (err) {
      setSendError(err instanceof Error ? err.message : "Failed to send message");
    } finally {
      setSending(false);
    }
  };

  return (
    <Card padding="md" className={`flex flex-col gap-3 ${className ?? ""}`}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground">
          Room Chat
        </h3>
        {unreadCount > 0 ? (
          <Badge variant="mint">{unreadCount} unread</Badge>
        ) : (
          <span className="text-xs text-muted">Persistent history</span>
        )}
      </div>

      <div
        className="flex-1 min-h-[220px] max-h-[340px] overflow-y-auto rounded-xl border border-border bg-background p-3 space-y-2.5"
        aria-live="polite"
      >
        {loadingHistory ? (
          <p className="py-8 text-center text-xs text-muted">
            Loading conversation...
          </p>
        ) : messages.length === 0 ? (
          <p className="py-8 text-center text-xs text-muted">
            No messages yet. Say hello to your opponent!
          </p>
        ) : (
          messages.map((msg) => {
            const isMine = msg.sender_id === user?.id;
            const time = msg.created_at
              ? format(new Date(msg.created_at), "h:mm a")
              : "";
            return (
              <div
                key={msg.id}
                className={`flex ${isMine ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-sm ${
                    isMine
                      ? "bg-gradient-warm text-white rounded-br-sm"
                      : "bg-surface border border-border text-foreground rounded-bl-sm"
                  }`}
                >
                  <div className="mb-0.5 flex items-center gap-2">
                    <span
                      className={`text-[11px] font-semibold ${
                        isMine ? "text-white/90" : "text-muted"
                      }`}
                    >
                      {isMine ? "You" : msg.sender_username}
                    </span>
                    <span
                      className={`text-[10px] ${
                        isMine ? "text-white/70" : "text-muted/80"
                      }`}
                    >
                      {time}
                    </span>
                  </div>
                  <p className="break-words whitespace-pre-wrap leading-snug">
                    {msg.message}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {sendError ? (
        <p className="text-xs text-danger" role="alert">
          {sendError}
        </p>
      ) : null}

      <form onSubmit={handleSend} className="flex items-center gap-2">
        <div className="flex-1">
          <Input
            placeholder={
              user ? "Type a message..." : "Sign in to send messages"
            }
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={!user || sending}
            maxLength={500}
            aria-label="Chat message"
          />
        </div>
        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled={!user || sending || !input.trim()}
          aria-label="Send message"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Send</span>
        </Button>
      </form>
    </Card>
  );
}
