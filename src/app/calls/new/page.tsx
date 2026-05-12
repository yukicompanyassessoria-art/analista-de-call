"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function NewCallPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [leadName, setLeadName] = useState("");
  const [company, setCompany] = useState("");
  const [transcript, setTranscript] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title, leadName, company, transcript }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Erro na analise");
      router.push(`/calls/${json.callId}`);
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setTranscript(text);
  }

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold mb-1">Nova analise</h1>
      <p className="text-muted text-sm mb-6">
        Cole o transcript do tl;dv (ou outro) e gere os dois briefings.
      </p>

      <form onSubmit={submit} className="card space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="label">Titulo da call</label>
            <input
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Diagnostico - Empresa X"
            />
          </div>
          <div>
            <label className="label">Lead</label>
            <input
              className="input"
              value={leadName}
              onChange={(e) => setLeadName(e.target.value)}
              placeholder="Nome do decisor"
            />
          </div>
          <div>
            <label className="label">Empresa</label>
            <input
              className="input"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="label">Transcript</label>
            <label className="text-xs text-accent cursor-pointer hover:underline">
              + Upload arquivo .txt/.md
              <input type="file" accept=".txt,.md,text/plain" className="hidden" onChange={onFile} />
            </label>
          </div>
          <textarea
            className="textarea min-h-[400px] font-mono text-sm"
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Cole aqui o transcript completo da reuniao..."
            required
            minLength={100}
          />
          <p className="text-xs text-muted mt-1">{transcript.length.toLocaleString("pt-BR")} caracteres</p>
        </div>

        {error && <p className="text-sm text-danger">{error}</p>}

        <div className="flex items-center gap-3">
          <button type="submit" disabled={loading} className="btn-primary disabled:opacity-50">
            {loading ? "Analisando..." : "Analisar call"}
          </button>
          {loading && <span className="text-sm text-muted">Pode levar 30-90s.</span>}
        </div>
      </form>
    </div>
  );
}
