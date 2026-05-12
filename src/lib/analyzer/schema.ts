import { z } from "zod";

// Schema da analise estruturada. Cada campo e otimizado para
// (a) o closer usar antes/durante a proxima call e
// (b) o time operacional kickoffar o projeto pos-venda.

export const AnalysisSchema = z.object({
  metadata: z.object({
    lead_name: z.string().describe("Nome do principal interlocutor (decisor)"),
    company: z.string().describe("Empresa do lead"),
    decision_makers: z.array(z.string()).describe("Pessoas com poder de decisao identificadas"),
    company_size: z.string().describe("Porte: micro, pequena, media, grande - com qualquer detalhe (faturamento, n funcionarios)"),
    segment: z.string().describe("Segmento/nicho de mercado da empresa"),
    current_marketing_maturity: z.enum([
      "inexistente",
      "iniciante",
      "intermediario",
      "avancado",
    ]).describe("Maturidade de marketing atual do lead"),
    call_summary: z.string().describe("Resumo executivo da reuniao em 3-5 frases, focado no que importa para a venda"),
    next_step_agreed: z.string().describe("Proximo passo combinado na call (ex: 'envio de proposta segunda', 'segunda call com socio quinta')"),
  }),

  spin: z.object({
    situation: z.array(z.string()).describe("Fatos sobre situacao atual do lead (canais usados, time, ferramentas, faturamento)"),
    problem: z.array(z.string()).describe("Problemas/dores que o lead admitiu ter"),
    implication: z.array(z.string()).describe("Implicacoes/consequencias das dores - o que esta custando para o lead"),
    need_payoff: z.array(z.string()).describe("Beneficios que o lead admitiu querer/precisar"),
  }),

  gpct: z.object({
    goals: z.array(z.string()).describe("Objetivos quantitativos e qualitativos do lead (metas)"),
    plans: z.array(z.string()).describe("Planos que ja tentou ou pretende tentar"),
    challenges: z.array(z.string()).describe("Desafios/bloqueios atuais"),
    timeline: z.string().describe("Prazo/urgencia para resolver - quando precisa de resultado"),
  }),

  closer_briefing: z.object({
    main_pain: z.string().describe("A dor central, em uma frase - o nucleo emocional/racional da decisao"),
    emotional_triggers: z.array(z.string()).describe("Gatilhos emocionais detectados: medo, ambicao, frustracao, status, etc"),
    buying_signals: z.array(z.string()).describe("Sinais positivos de compra (perguntou preco, prazo, como funciona, etc)"),
    objections_raised: z.array(z.object({
      objection: z.string(),
      suggested_response: z.string(),
    })).describe("Objecoes que o lead levantou na call e como rebater"),
    objections_anticipated: z.array(z.object({
      objection: z.string(),
      suggested_response: z.string(),
    })).describe("Objecoes prováveis na proxima call (ainda nao verbalizadas) e preparo"),
    competitors_mentioned: z.array(z.string()).describe("Concorrentes/alternativas que o lead mencionou ou ja usa"),
    budget_signals: z.string().describe("Sinais sobre orcamento: faixa mencionada, comparacoes, sensibilidade a preco"),
    decision_process: z.string().describe("Como a decisao sera tomada: quem decide, em quanto tempo, criterios"),
    recommended_pitch_angle: z.string().describe("Angulo de pitch recomendado para a proxima call (qual dor atacar, qual case mostrar, em que ordem)"),
    fit_score: z.number().min(0).max(100).describe("Score de fit 0-100 (perfil ideal de cliente, urgencia, budget, autoridade)"),
    fit_justification: z.string().describe("Justificativa do fit score em 1-2 frases"),
    risk_flags: z.array(z.string()).describe("Bandeiras vermelhas: sinais de mau pagador, expectativa irreal, decisor ausente, etc"),
  }),

  ops_briefing: z.object({
    client_icp: z.string().describe("Perfil de cliente ideal DO CLIENTE (quem ele quer atingir)"),
    client_offer: z.string().describe("O que o cliente vende (produto/servico, ticket medio, modelo de negocio)"),
    current_channels: z.array(z.string()).describe("Canais de aquisicao que o cliente ja usa hoje"),
    current_results: z.string().describe("Resultados atuais: cac, ltv, ticket, conversao, faturamento - o que foi compartilhado"),
    tools_in_use: z.array(z.string()).describe("Stack/ferramentas em uso (CRM, anuncios, automacao, etc)"),
    kpis_promised: z.array(z.string()).describe("KPIs/resultados prometidos ou esperados pelo cliente"),
    deliverables_mentioned: z.array(z.string()).describe("Entregaveis mencionados ou esperados (sites, campanhas, conteudo, etc)"),
    deadline_expectations: z.string().describe("Expectativa de prazo para primeiros resultados"),
    client_assets: z.array(z.string()).describe("Ativos do cliente: base de leads, redes sociais, conteudo existente, marca"),
    key_contacts: z.array(z.object({
      name: z.string(),
      role: z.string(),
      notes: z.string(),
    })).describe("Contatos-chave do lado do cliente para kickoff"),
    risks: z.array(z.string()).describe("Riscos para a execucao do projeto pos-venda (expectativa irreal, falta de recurso interno, etc)"),
    onboarding_notes: z.string().describe("Notas para o onboarding: o que perguntar primeiro, o que pedir, contexto extra"),
  }),

  key_quotes: z.array(z.object({
    speaker: z.string(),
    quote: z.string(),
    why_relevant: z.string(),
  })).describe("Citacoes literais importantes da call e por que importam"),

  follow_up_questions: z.array(z.string()).describe("Perguntas que ficaram em aberto e devem ser feitas na proxima interacao"),
});

export type Analysis = z.infer<typeof AnalysisSchema>;
