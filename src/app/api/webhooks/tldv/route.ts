import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { analyzeTranscript } from "@/lib/analyzer/analyze";

export const maxDuration = 300;
export const runtime = "nodejs";

// Webhook do tl;dv. Configurar no painel do tl;dv:
//   URL: https://<seu-dominio>/api/webhooks/tldv?owner=<user-id>
//   Eventos: meeting.finished (ou similar)
//
// O ?owner=<user-id> e necessario porque o webhook nao tem sessao Supabase.
// Em producao, usar uma tabela de integrations vinculando token -> owner_id.

export async function POST(req: Request) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-tldv-signature") || req.headers.get("x-hub-signature-256");
  const secret = process.env.TLDV_WEBHOOK_SECRET;

  if (secret) {
    if (!signature) {
      return NextResponse.json({ error: "missing signature" }, { status: 401 });
    }
    const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
    const sigClean = signature.replace(/^sha256=/, "");
    const a = Buffer.from(expected);
    const b = Buffer.from(sigClean);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return NextResponse.json({ error: "invalid signature" }, { status: 401 });
    }
  }

  const url = new URL(req.url);
  const ownerId = url.searchParams.get("owner");
  if (!ownerId) {
    return NextResponse.json({ error: "missing owner param" }, { status: 400 });
  }

  let payload: any;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }

  // Normaliza payload do tl;dv. Estrutura tipica:
  //   { id, name, url, happenedAt, duration, transcript: { data: [{speaker, text}] }, participants }
  // Adaptar conforme seu plano/versao.
  const meetingId: string | undefined = payload.id || payload.meetingId;
  const title: string | undefined = payload.name || payload.title;
  const meetingUrl: string | undefined = payload.url;
  const happenedAt: string | undefined = payload.happenedAt || payload.createdAt;
  const duration: number | undefined = payload.duration;
  const participants = payload.participants;

  const transcript = extractTranscript(payload);
  if (!transcript) {
    return NextResponse.json({ error: "transcript ausente no payload" }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();

  const { data: call, error: callErr } = await supabase
    .from("calls")
    .upsert(
      {
        owner_id: ownerId,
        external_id: meetingId,
        title: title || null,
        meeting_url: meetingUrl || null,
        scheduled_at: happenedAt || null,
        duration_seconds: duration ? Math.round(duration) : null,
        participants: participants || null,
        transcript,
        source: "tldv_webhook",
        status: "analyzing",
      },
      { onConflict: "owner_id,external_id" },
    )
    .select("id")
    .single();

  if (callErr || !call) {
    return NextResponse.json({ error: callErr?.message ?? "falha ao gravar call" }, { status: 500 });
  }

  try {
    const result = await analyzeTranscript({
      transcript,
      callContext: { callTitle: title, durationSeconds: duration },
    });

    await supabase.from("analyses").insert({
      call_id: call.id,
      owner_id: ownerId,
      model: result.model,
      fit_score: result.analysis.closer_briefing.fit_score,
      payload: result.analysis,
      input_tokens: result.usage.input_tokens,
      output_tokens: result.usage.output_tokens,
      cache_read_tokens: result.usage.cache_read_input_tokens,
      cache_creation_tokens: result.usage.cache_creation_input_tokens,
    });

    await supabase.from("calls").update({ status: "done" }).eq("id", call.id);
    return NextResponse.json({ ok: true, callId: call.id });
  } catch (err) {
    const msg = (err as Error).message;
    await supabase.from("calls").update({ status: "failed", error: msg }).eq("id", call.id);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

function extractTranscript(payload: any): string | null {
  // 1) Já vem como string
  if (typeof payload.transcript === "string") return payload.transcript;
  // 2) tl;dv envia em transcript.data com {speaker, text, time?}
  const data = payload.transcript?.data ?? payload.transcript?.segments;
  if (Array.isArray(data)) {
    return data
      .map((seg: any) => {
        const speaker = seg.speaker || seg.speakerName || "";
        const text = seg.text || seg.transcript || "";
        return speaker ? `${speaker}: ${text}` : text;
      })
      .filter(Boolean)
      .join("\n");
  }
  return null;
}
