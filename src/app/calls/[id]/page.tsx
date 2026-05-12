import Link from "next/link";
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { BriefingView } from "@/components/BriefingView";
import { AnalysisSchema } from "@/lib/analyzer/schema";

export const dynamic = "force-dynamic";

export default async function CallDetailPage({ params }: { params: { id: string } }) {
  const supabase = createSupabaseServerClient();

  const { data: call, error } = await supabase
    .from("calls")
    .select(
      "id, title, status, error, source, transcript, duration_seconds, created_at, lead:leads(name, company)",
    )
    .eq("id", params.id)
    .single();

  if (error || !call) notFound();

  const { data: analysis } = await supabase
    .from("analyses")
    .select("*")
    .eq("call_id", params.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const lead = (call as any).lead as { name: string | null; company: string | null } | null;

  return (
    <div>
      <Link href="/" className="text-sm text-muted hover:text-ink">
        ← Voltar
      </Link>
      <div className="flex items-start justify-between mt-2 mb-6">
        <div>
          <h1 className="text-2xl font-semibold">
            {call.title || lead?.company || "Call"}
          </h1>
          <div className="text-sm text-muted mt-1">
            {new Date(call.created_at).toLocaleString("pt-BR")}
            {call.duration_seconds && ` • ${Math.round(call.duration_seconds / 60)} min`}
            {` • ${call.source}`}
          </div>
        </div>
        <span
          className={`badge ${
            call.status === "done"
              ? "bg-success/20 text-success"
              : call.status === "failed"
              ? "bg-danger/20 text-danger"
              : "bg-warn/20 text-warn"
          }`}
        >
          {call.status}
        </span>
      </div>

      {call.status === "failed" && (
        <div className="card mb-6 border-danger/40">
          <h3 className="section-title text-danger">Erro na analise</h3>
          <p className="text-sm">{call.error}</p>
        </div>
      )}

      {analysis ? (
        (() => {
          const parsed = AnalysisSchema.safeParse(analysis.payload);
          if (!parsed.success) {
            return (
              <div className="card text-danger">
                Analise armazenada nao bate com o schema atual. Re-analise a call.
              </div>
            );
          }
          return <BriefingView analysis={parsed.data} />;
        })()
      ) : call.status === "analyzing" ? (
        <div className="card text-center py-10 text-muted">Analise em andamento...</div>
      ) : null}

      <details className="card mt-8">
        <summary className="cursor-pointer text-sm text-muted">Ver transcript original</summary>
        <pre className="mt-4 text-xs whitespace-pre-wrap text-ink/80">{call.transcript}</pre>
      </details>
    </div>
  );
}
