import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type CallRow = {
  id: string;
  title: string | null;
  status: string;
  created_at: string;
  source: string;
  duration_seconds: number | null;
  lead: { name: string | null; company: string | null } | null;
  analyses: { fit_score: number | null }[];
};

export default async function DashboardPage() {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from("calls")
    .select(
      "id, title, status, created_at, source, duration_seconds, lead:leads(name, company), analyses(fit_score)",
    )
    .order("created_at", { ascending: false })
    .limit(50);

  const calls = (data ?? []) as unknown as CallRow[];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold">Calls analisadas</h1>
          <p className="text-muted text-sm">Historico de reunioes e briefings gerados.</p>
        </div>
        <Link href="/calls/new" className="btn-primary">
          + Nova analise
        </Link>
      </div>

      {error && <p className="text-danger text-sm mb-4">{error.message}</p>}

      {calls.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-muted mb-4">Nenhuma call analisada ainda.</p>
          <Link href="/calls/new" className="btn-primary">
            Analisar primeira call
          </Link>
        </div>
      ) : (
        <div className="card divide-y divide-border p-0 overflow-hidden">
          {calls.map((c) => {
            const fit = c.analyses?.[0]?.fit_score;
            return (
              <Link
                key={c.id}
                href={`/calls/${c.id}`}
                className="flex items-center justify-between px-5 py-3 hover:bg-bg/50"
              >
                <div className="min-w-0">
                  <div className="font-medium truncate">
                    {c.title || c.lead?.company || c.lead?.name || "Call sem titulo"}
                  </div>
                  <div className="text-xs text-muted mt-0.5 flex gap-2">
                    <span>{new Date(c.created_at).toLocaleString("pt-BR")}</span>
                    {c.duration_seconds && (
                      <span>• {Math.round(c.duration_seconds / 60)} min</span>
                    )}
                    <span>• {c.source}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  {fit !== null && fit !== undefined && (
                    <span className={`badge ${fitColor(fit)}`}>fit {fit}</span>
                  )}
                  <span className={`badge ${statusColor(c.status)}`}>{c.status}</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

function statusColor(status: string) {
  if (status === "done") return "bg-success/20 text-success";
  if (status === "analyzing") return "bg-warn/20 text-warn";
  if (status === "failed") return "bg-danger/20 text-danger";
  return "bg-border text-muted";
}

function fitColor(fit: number) {
  if (fit >= 75) return "bg-success/20 text-success";
  if (fit >= 50) return "bg-warn/20 text-warn";
  return "bg-danger/20 text-danger";
}
