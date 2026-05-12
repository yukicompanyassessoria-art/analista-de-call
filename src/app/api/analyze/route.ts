import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { analyzeTranscript } from "@/lib/analyzer/analyze";

export const maxDuration = 300;
export const runtime = "nodejs";

export async function POST(req: Request) {
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body.transcript !== "string") {
    return NextResponse.json({ error: "transcript obrigatorio" }, { status: 400 });
  }

  const { title, leadName, company, transcript } = body as {
    title?: string;
    leadName?: string;
    company?: string;
    transcript: string;
  };

  // Upsert do lead se nome ou empresa veio
  let leadId: string | null = null;
  if (leadName || company) {
    const { data: existing } = await supabase
      .from("leads")
      .select("id")
      .eq("owner_id", user.id)
      .eq("name", leadName ?? "")
      .eq("company", company ?? "")
      .maybeSingle();
    if (existing) {
      leadId = existing.id;
    } else {
      const { data: created, error: leadErr } = await supabase
        .from("leads")
        .insert({ owner_id: user.id, name: leadName, company })
        .select("id")
        .single();
      if (leadErr) {
        return NextResponse.json({ error: leadErr.message }, { status: 500 });
      }
      leadId = created.id;
    }
  }

  // Cria a call em status analyzing
  const { data: call, error: callErr } = await supabase
    .from("calls")
    .insert({
      owner_id: user.id,
      lead_id: leadId,
      title: title || null,
      transcript,
      status: "analyzing",
      source: "manual",
    })
    .select("id")
    .single();

  if (callErr || !call) {
    return NextResponse.json({ error: callErr?.message ?? "falha ao criar call" }, { status: 500 });
  }

  try {
    const result = await analyzeTranscript({
      transcript,
      callContext: { leadName, company, callTitle: title },
    });

    await supabase.from("analyses").insert({
      call_id: call.id,
      owner_id: user.id,
      model: result.model,
      fit_score: result.analysis.closer_briefing.fit_score,
      payload: result.analysis,
      input_tokens: result.usage.input_tokens,
      output_tokens: result.usage.output_tokens,
      cache_read_tokens: result.usage.cache_read_input_tokens,
      cache_creation_tokens: result.usage.cache_creation_input_tokens,
    });

    await supabase.from("calls").update({ status: "done" }).eq("id", call.id);

    return NextResponse.json({ callId: call.id });
  } catch (err) {
    const msg = (err as Error).message;
    await supabase.from("calls").update({ status: "failed", error: msg }).eq("id", call.id);
    return NextResponse.json({ error: msg, callId: call.id }, { status: 500 });
  }
}
