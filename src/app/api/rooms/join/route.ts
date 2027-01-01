import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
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

    const body = (await req.json().catch(() => ({}))) as { roomCode?: string };
    const code = (body.roomCode ?? "").trim().toUpperCase();

    if (!/^[A-Z0-9]{6}$/.test(code)) {
      return NextResponse.json(
        { error: "Please enter a valid 6-character room code." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase.rpc("join_room_by_code", {
      p_room_code: code,
    });

    if (error) {
      const msg = error.message;
      const status = msg.includes("not found")
        ? 404
        : msg.includes("full") || msg.includes("closed") || msg.includes("expired")
          ? 409
          : 400;
      return NextResponse.json({ error: msg }, { status });
    }

    const joinedCode = (data as { room_code?: string })?.room_code ?? code;
    return NextResponse.json({ roomCode: joinedCode, data }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to join room." },
      { status: 500 }
    );
  }
}
