import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params;
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const { data: room } = await supabase
      .from("rooms")
      .select("id")
      .eq("room_code", code.toUpperCase())
      .maybeSingle();

    if (!room) {
      return NextResponse.json({ error: "Room not found." }, { status: 404 });
    }

    const { data, error } = await supabase.rpc("leave_room", {
      p_room_id: room.id,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ data }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to leave room." },
      { status: 500 }
    );
  }
}
