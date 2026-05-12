import type { Analysis } from "@/lib/analyzer/schema";

export function BriefingView({ analysis }: { analysis: Analysis }) {
  return (
    <div className="space-y-6">
      <SectionMetadata m={analysis.metadata} fitScore={analysis.closer_briefing.fit_score} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CloserBriefing b={analysis.closer_briefing} />
        <OpsBriefing b={analysis.ops_briefing} />
      </div>

      <Framework spin={analysis.spin} gpct={analysis.gpct} />

      <KeyQuotes quotes={analysis.key_quotes} />

      {analysis.follow_up_questions.length > 0 && (
        <div className="card">
          <h3 className="section-title">Perguntas em aberto</h3>
          <ul className="space-y-2 text-sm">
            {analysis.follow_up_questions.map((q, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-accent">?</span>
                <span>{q}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function SectionMetadata({
  m,
  fitScore,
}: {
  m: Analysis["metadata"];
  fitScore: number;
}) {
  return (
    <div className="card">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h2 className="text-xl font-semibold">
            {m.lead_name || "Lead"} <span className="text-muted">@</span> {m.company || "Empresa"}
          </h2>
          <p className="text-sm text-muted mt-1">
            {m.segment} • {m.company_size} • maturidade {m.current_marketing_maturity}
          </p>
        </div>
        <FitBadge score={fitScore} />
      </div>
      <p className="text-sm text-ink leading-relaxed mb-3">{m.call_summary}</p>
      <div className="text-sm">
        <span className="text-muted">Proximo passo: </span>
        <span className="text-ink">{m.next_step_agreed}</span>
      </div>
      {m.decision_makers.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className="text-xs text-muted mr-1">Decisores:</span>
          {m.decision_makers.map((d, i) => (
            <span key={i} className="chip">
              {d}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function FitBadge({ score }: { score: number }) {
  const color = score >= 75 ? "bg-success/20 text-success" : score >= 50 ? "bg-warn/20 text-warn" : "bg-danger/20 text-danger";
  return (
    <div className={`rounded-md px-3 py-2 ${color} text-center min-w-[80px]`}>
      <div className="text-2xl font-semibold leading-none">{score}</div>
      <div className="text-xs mt-1">fit</div>
    </div>
  );
}

function CloserBriefing({ b }: { b: Analysis["closer_briefing"] }) {
  return (
    <div className="card space-y-4">
      <div>
        <h3 className="section-title">🎯 Briefing do Closer</h3>
        <p className="text-sm leading-relaxed">{b.fit_justification}</p>
      </div>

      <Block label="Dor central">{b.main_pain}</Block>

      {b.emotional_triggers.length > 0 && (
        <BlockList label="Gatilhos emocionais" items={b.emotional_triggers} />
      )}

      {b.buying_signals.length > 0 && (
        <BlockList label="Sinais de compra" items={b.buying_signals} tone="success" />
      )}

      {b.objections_raised.length > 0 && (
        <ObjectionList label="Objecoes levantadas" items={b.objections_raised} />
      )}

      {b.objections_anticipated.length > 0 && (
        <ObjectionList label="Objecoes antecipadas (preparar)" items={b.objections_anticipated} />
      )}

      <Block label="Budget">{b.budget_signals}</Block>
      <Block label="Processo de decisao">{b.decision_process}</Block>
      <Block label="Angulo de pitch recomendado">{b.recommended_pitch_angle}</Block>

      {b.competitors_mentioned.length > 0 && (
        <BlockList label="Concorrentes mencionados" items={b.competitors_mentioned} />
      )}

      {b.risk_flags.length > 0 && (
        <BlockList label="🚩 Bandeiras vermelhas" items={b.risk_flags} tone="danger" />
      )}
    </div>
  );
}

function OpsBriefing({ b }: { b: Analysis["ops_briefing"] }) {
  return (
    <div className="card space-y-4">
      <h3 className="section-title">🛠 Briefing Operacional (pos-venda)</h3>

      <Block label="O que o cliente vende">{b.client_offer}</Block>
      <Block label="ICP do cliente">{b.client_icp}</Block>
      <Block label="Resultados atuais">{b.current_results}</Block>

      {b.current_channels.length > 0 && (
        <BlockList label="Canais atuais" items={b.current_channels} />
      )}
      {b.tools_in_use.length > 0 && (
        <BlockList label="Stack/ferramentas" items={b.tools_in_use} />
      )}
      {b.kpis_promised.length > 0 && (
        <BlockList label="KPIs prometidos/esperados" items={b.kpis_promised} tone="warn" />
      )}
      {b.deliverables_mentioned.length > 0 && (
        <BlockList label="Entregaveis mencionados" items={b.deliverables_mentioned} />
      )}

      <Block label="Expectativa de prazo">{b.deadline_expectations}</Block>

      {b.client_assets.length > 0 && (
        <BlockList label="Ativos do cliente" items={b.client_assets} />
      )}

      {b.key_contacts.length > 0 && (
        <div>
          <div className="section-title">Contatos-chave</div>
          <ul className="space-y-1.5 text-sm">
            {b.key_contacts.map((c, i) => (
              <li key={i}>
                <span className="font-medium">{c.name}</span>
                <span className="text-muted"> — {c.role}</span>
                {c.notes && <div className="text-xs text-muted">{c.notes}</div>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {b.risks.length > 0 && <BlockList label="Riscos de execucao" items={b.risks} tone="danger" />}

      <Block label="Notas de onboarding">{b.onboarding_notes}</Block>
    </div>
  );
}

function Framework({ spin, gpct }: { spin: Analysis["spin"]; gpct: Analysis["gpct"] }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="card">
        <h3 className="section-title">SPIN</h3>
        <div className="space-y-3">
          <BlockList label="Situation" items={spin.situation} />
          <BlockList label="Problem" items={spin.problem} />
          <BlockList label="Implication" items={spin.implication} />
          <BlockList label="Need-payoff" items={spin.need_payoff} />
        </div>
      </div>
      <div className="card">
        <h3 className="section-title">GPCT</h3>
        <div className="space-y-3">
          <BlockList label="Goals" items={gpct.goals} />
          <BlockList label="Plans" items={gpct.plans} />
          <BlockList label="Challenges" items={gpct.challenges} />
          <Block label="Timeline">{gpct.timeline}</Block>
        </div>
      </div>
    </div>
  );
}

function KeyQuotes({ quotes }: { quotes: Analysis["key_quotes"] }) {
  if (!quotes.length) return null;
  return (
    <div className="card">
      <h3 className="section-title">Citacoes literais</h3>
      <ul className="space-y-3">
        {quotes.map((q, i) => (
          <li key={i} className="border-l-2 border-accent pl-3">
            <div className="text-sm italic">"{q.quote}"</div>
            <div className="text-xs text-muted mt-1">
              <span className="font-medium">{q.speaker}</span> — {q.why_relevant}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Block({ label, children }: { label: string; children: React.ReactNode }) {
  if (!children || (typeof children === "string" && !children.trim())) return null;
  return (
    <div>
      <div className="section-title">{label}</div>
      <p className="text-sm leading-relaxed">{children}</p>
    </div>
  );
}

function BlockList({
  label,
  items,
  tone,
}: {
  label: string;
  items: string[];
  tone?: "success" | "danger" | "warn";
}) {
  if (!items?.length) return null;
  const toneCls =
    tone === "success"
      ? "text-success"
      : tone === "danger"
      ? "text-danger"
      : tone === "warn"
      ? "text-warn"
      : "text-accent";
  return (
    <div>
      <div className="section-title">{label}</div>
      <ul className="space-y-1.5 text-sm">
        {items.map((it, i) => (
          <li key={i} className="flex gap-2">
            <span className={toneCls}>•</span>
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ObjectionList({
  label,
  items,
}: {
  label: string;
  items: { objection: string; suggested_response: string }[];
}) {
  if (!items?.length) return null;
  return (
    <div>
      <div className="section-title">{label}</div>
      <ul className="space-y-2 text-sm">
        {items.map((it, i) => (
          <li key={i} className="border border-border rounded-md p-2.5">
            <div className="font-medium mb-1">{it.objection}</div>
            <div className="text-xs text-muted">→ {it.suggested_response}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}
