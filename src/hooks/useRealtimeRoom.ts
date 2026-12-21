"use client";

import { useCallback, useEffect, useState } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import type { Database } from "@/types/database";

type Room = Database["public"]["Tables"]["rooms"]["Row"];
type Participant = Database["public"]["Tables"]["room_participants"]["Row"];
type Game = Database["public"]["Tables"]["games"]["Row"];

export type ConnectionStatus =
  | "connecting"
  | "connected"
  | "reconnecting"
  | "offline";

let _supabase: ReturnType<typeof createBrowserSupabaseClient> | null = null;
function getSupabase() {
  if (!_supabase) {
    _supabase = createBrowserSupabaseClient();
  }
  return _supabase;
}

function getLatestGame(games: Game[] | undefined | null): Game | null {
  if (!games || games.length === 0) return null;
  return [...games].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )[0];
}

export function useRealtimeRoom({
  initialRoom,
  roomCode,
  userId,
  username,
}: {
  initialRoom: Room;
  roomCode: string;
  userId?: string;
  username?: string | null;
}) {
  const [room, setRoom] = useState<Room>(initialRoom);
  const [participants, setParticipants] = useState<Participant[]>(
    initialRoom.room_participants ?? []
  );
  const [game, setGame] = useState<Game | null>(() =>
    getLatestGame(initialRoom.games)
  );
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>("connecting");
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());

  const refreshRoomState = useCallback(async () => {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("rooms")
      .select(
        "*, room_participants(*, profiles(id, username, avatar_url, is_guest)), games(*)"
      )
      .eq("id", initialRoom.id)
      .single();

    if (!error && data) {
      const typed = data as unknown as Room;
      setRoom(typed);
      setParticipants(typed.room_participants ?? []);
      setGame(getLatestGame(typed.games));
    }
  }, [initialRoom.id]);

  // Browser online/offline & tab visibility recovery
  useEffect(() => {
    const handleOnline = () => {
      setConnectionStatus("reconnecting");
      void refreshRoomState();
    };
    const handleOffline = () => {
      setConnectionStatus("offline");
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void refreshRoomState();
      }
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [refreshRoomState]);

  // Supabase Realtime postgres_changes + Presence
  useEffect(() => {
    const supabase = getSupabase();
    const channel = supabase.channel(`room:${roomCode}`, {
      config: {
        presence: {
          key: userId ?? `anon-${Math.random().toString(36).slice(2, 8)}`,
        },
      },
    });

    const syncPresence = () => {
      const state = channel.presenceState<{ user_id?: string }>();
      const ids = new Set<string>();
      for (const key of Object.keys(state)) {
        const entries = state[key];
        for (const entry of entries) {
          if (entry.user_id) {
            ids.add(entry.user_id);
          }
        }
      }
      setOnlineUserIds(ids);
    };

    channel
      .on("presence", { event: "sync" }, syncPresence)
      .on("presence", { event: "join" }, syncPresence)
      .on("presence", { event: "leave" }, syncPresence)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "rooms",
          filter: `room_code=eq.${roomCode}`,
        },
        (payload) => {
          setRoom((prev) => ({ ...prev, ...(payload.new as Room) }));
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "room_participants",
          filter: `room_id=eq.${initialRoom.id}`,
        },
        async (payload) => {
          const incoming = payload.new as Participant;
          // Fetch profile for the newly joined participant
          const { data: profile } = await supabase
            .from("profiles")
            .select("id, username, avatar_url, is_guest")
            .eq("id", incoming.user_id)
            .maybeSingle();

          setParticipants((prev) => {
            if (prev.some((p) => p.id === incoming.id)) return prev;
            return [...prev, { ...incoming, profiles: profile ?? null }];
          });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "games",
          filter: `room_id=eq.${initialRoom.id}`,
        },
        (payload) => {
          setGame(payload.new as Game);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "games",
          filter: `room_id=eq.${initialRoom.id}`,
        },
        (payload) => {
          setGame(payload.new as Game);
        }
      )
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          setConnectionStatus("connected");
          if (userId) {
            await channel.track({
              user_id: userId,
              username: username ?? "Player",
              online_at: new Date().toISOString(),
            });
          }
          void refreshRoomState();
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setConnectionStatus("reconnecting");
        } else if (status === "CLOSED") {
          setConnectionStatus(navigator.onLine ? "reconnecting" : "offline");
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [roomCode, initialRoom.id, userId, username, refreshRoomState]);

  return {
    room,
    participants,
    game,
    connectionStatus,
    onlineUserIds,
    refreshRoomState,
  };
}
