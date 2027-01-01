import { createServerSupabaseClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { RoomClient } from "./RoomClient";

export const metadata = {
  title: "Room — If u can",
  description: "Play three-mark Tic-Tac-Toe in this room.",
};

export default async function RoomPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const supabase = await createServerSupabaseClient();

  const { data: room, error } = await supabase
    .from("rooms")
    .select(
      "*, room_participants(*, profiles(id, username, avatar_url, is_guest)), games(*)"
    )
    .eq("room_code", code.toUpperCase())
    .single();

  if (error || !room) {
    notFound();
  }

  return <RoomClient initialRoom={room} roomCode={code.toUpperCase()} />;
}
