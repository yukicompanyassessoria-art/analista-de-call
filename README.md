# Analista de Call

Analisador de reunioes de vendas para assessoria de marketing inside sales.
Recebe o transcript da call (tl;dv ou outro) e gera dois briefings prontos:

1. **Briefing do Closer** — dor central, gatilhos, objecoes (levantadas + antecipadas com respostas), sinais de compra, budget, processo de decisao, angulo de pitch e fit score 0-100.
2. **Briefing Operacional (pos-venda)** — ICP do cliente, oferta, canais e resultados atuais, stack, KPIs prometidos, entregaveis, prazos, contatos-chave, riscos e notas de onboarding.

Tudo seguindo SPIN + GPCT, com citacoes literais e perguntas em aberto.

## Stack

- Next.js 14 (App Router) + TypeScript + Tailwind
- Supabase (Postgres + Auth + RLS)
- Anthropic Claude Opus 4.7 (adaptive thinking + structured outputs + prompt caching)

## Setup

### 1. Dependencias

```bash
npm install
```

### 2. Supabase

1. Crie um projeto em [supabase.com](https://supabase.com).
2. No painel SQL Editor, rode `supabase/migrations/0001_init.sql`.
3. Em **Authentication > Providers**, habilite Email (com ou sem confirmacao).
4. Copie URL, anon key e service role key para `.env.local`.

### 3. Anthropic

1. Crie chave em [console.anthropic.com](https://console.anthropic.com).
2. Coloque em `ANTHROPIC_API_KEY` no `.env.local`.

### 4. Variaveis de ambiente

```bash
cp .env.example .env.local
# edite .env.local
```

### 5. Rodar

```bash
npm run dev
```

Abra http://localhost:3000, crie conta, cole um transcript em **Nova analise**.

## Integracao com tl;dv

Tres formas:

**a) Manual (sempre funciona)** — exporta o transcript do tl;dv, cola na pagina "Nova analise". Zero config.

**b) Webhook automatico (recomendado)** — no painel tl;dv (plano Business+), configure webhook apontando para:

```
POST https://seu-dominio.com/api/webhooks/tldv?owner=<seu-user-id-no-supabase>
```

Eventos: `meeting.finished` (ou equivalente). Toda reuniao gravada vira analise automaticamente.
Se quiser assinatura HMAC, configure `TLDV_WEBHOOK_SECRET` e o mesmo secret no painel do tl;dv.

**c) API do tl;dv** — para um sync periodico, adapte o codigo do webhook em `src/app/api/webhooks/tldv/route.ts` para puxar via API com `TLDV_API_KEY`.

## Estrutura

```
src/
├── app/
│   ├── api/
│   │   ├── analyze/route.ts        # POST: cria call + dispara analise
│   │   └── webhooks/tldv/route.ts  # webhook do tl;dv
│   ├── calls/
│   │   ├── new/page.tsx            # form de nova analise
│   │   └── [id]/page.tsx           # briefing renderizado
│   ├── login/page.tsx
│   ├── layout.tsx
│   └── page.tsx                    # dashboard
├── components/
│   ├── BriefingView.tsx            # renderiza closer + ops briefing
│   └── LogoutButton.tsx
├── lib/
│   ├── analyzer/
│   │   ├── prompt.ts               # system prompt (estavel = bom cache)
│   │   ├── schema.ts               # zod schema da analise
│   │   ├── analyze.ts              # chamada Claude com adaptive thinking
│   │   └── zod-to-json-schema.ts
│   ├── supabase/
│   │   ├── server.ts
│   │   └── client.ts
│   └── anthropic.ts
├── middleware.ts                   # protege rotas com Supabase Auth
supabase/
└── migrations/
    └── 0001_init.sql               # leads, calls, analyses + RLS
```

## Modelo

Usa `claude-opus-4-7` com:
- `thinking: { type: "adaptive" }` — Claude decide quanto pensar por call.
- `output_config.effort: "high"` — analise profunda.
- `output_config.format` JSON Schema — saida estruturada validada por Zod.
- Prompt caching no system prompt + schema (cache hit ~90% nas analises 2+).

Para reduzir custo (Sonnet 4.6 e ~40% mais barato), troque `ANALYZER_MODEL` em `src/lib/anthropic.ts`.

## Customizacao

- **Mudar framework comercial**: edite `src/lib/analyzer/schema.ts` e `prompt.ts`.
- **Adicionar campos no briefing**: idem.
- **Outras integracoes** (Zoom, Google Meet, Read.ai): crie novo route em `src/app/api/webhooks/<provider>/route.ts` espelhando `tldv/route.ts`.
- **Export PDF/Notion**: adicionar action na pagina de detalhe que renderiza markdown e usa API do destino.

## Custos estimados

Por call analisada (Opus 4.7, transcript ~30 min ~= 8K tokens):
- Input: ~9K tokens (transcript + system + schema). Com cache hit: ~3K tokens cobrados.
- Output: ~3K tokens.
- **Cache hit (2a call em diante)**: ~US$ 0,09 por analise.
- **Cache miss (1a call do dia)**: ~US$ 0,15 por analise.

Para reduzir: use Sonnet 4.6 (~US$ 0,04/call em cache hit).
