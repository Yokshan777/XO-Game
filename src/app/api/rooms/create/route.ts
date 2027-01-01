import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST() {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Authentication required. Please sign in first." },
        { status: 401 }
      );
    }

    const { data, error } = await supabase.rpc("create_room", {
      p_game_type: "xo_three_mark",
    });

    if (error) {
      const isMissingRpc =
        error.message.includes("schema cache") ||
        error.message.includes("create_room");
      return NextResponse.json(
        {
          error: isMissingRpc
            ? "Database room RPC is not initialized yet. Run migrations 0002 & 0003 in Supabase SQL Editor."
            : error.message,
        },
        { status: isMissingRpc ? 503 : 400 }
      );
    }

    const roomCode = (data as { room?: { room_code?: string } })?.room?.room_code;
    if (!roomCode) {
      return NextResponse.json(
        { error: "Room created but room code was missing." },
        { status: 500 }
      );
    }

    return NextResponse.json({ roomCode, data }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create room." },
      { status: 500 }
    );
  }
}
