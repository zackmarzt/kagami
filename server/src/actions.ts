import { defineAction, z, type ActionsModule } from "@hatch/space-sdk";
import { eq } from "drizzle-orm";
import * as schema from "./schema";

const slotSchema = z.object({
  id: z.number(),
  state: z.string(),
  updatedAt: z.number(),
});
const gameResponse = z.object({
  state: z.string().nullable(),
  endings: z.array(z.string()),
  slots: z.array(slotSchema),
  meta: z.string().nullable(),
});

export const Actions = {
  getGame: defineAction({
    description:
      "Loads the saved run (JSON game state, or null) and the unlocked endings gallery.",
    request: z.object({}),
    response: gameResponse,
    async handler(ctx): Promise<z.infer<typeof gameResponse>> {
      const db = ctx.db<typeof schema>();
      const saveRows = await db.select().from(schema.saves).where(eq(schema.saves.id, 1));
      const endingRows = await db.select().from(schema.endings);
      const slotRows = await db.select().from(schema.saveSlots);
      const metaRows = await db.select().from(schema.meta).where(eq(schema.meta.key, "progress"));
      return {
        state: saveRows[0]?.state ?? null,
        endings: endingRows.map((row) => row.id),
        slots: slotRows.map((row) => ({
          id: row.id,
          state: row.state,
          updatedAt: row.updatedAt.getTime(),
        })),
        meta: metaRows[0]?.value ?? null,
      };
    },
  }),

  saveGame: defineAction({
    description:
      "Autosaves the current run's JSON state; when an ending id is given, unlocks it in the gallery.",
    request: z.object({
      state: z.string().min(2).max(200_000),
      ending: z.string().min(1).max(60).optional(),
    }),
    response: z.object({ ok: z.boolean(), endings: z.array(z.string()) }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const now = new Date();
      await db
        .insert(schema.saves)
        .values({ id: 1, state: args.state, updatedAt: now })
        .onConflictDoUpdate({
          target: schema.saves.id,
          set: { state: args.state, updatedAt: now },
        });
      if (args.ending) {
        await db
          .insert(schema.endings)
          .values({ id: args.ending, unlockedAt: now })
          .onConflictDoNothing();
      }
      const endingRows = await db.select().from(schema.endings);
      return { ok: true, endings: endingRows.map((row) => row.id) };
    },
  }),

  resetGame: defineAction({
    description: "Deletes the current run save; the endings gallery is kept.",
    request: z.object({}),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.saves).where(eq(schema.saves.id, 1));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  saveSlot: defineAction({
    description: "Saves the current run JSON into a manual slot (1-3) without touching the autosave.",
    request: z.object({
      slot: z.number().int().min(1).max(3),
      state: z.string().min(2).max(200_000),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const now = new Date();
      await db
        .insert(schema.saveSlots)
        .values({ id: args.slot, state: args.state, updatedAt: now })
        .onConflictDoUpdate({
          target: schema.saveSlots.id,
          set: { state: args.state, updatedAt: now },
        });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteSlot: defineAction({
    description: "Deletes a manual save slot (1-3); autosave and endings gallery are kept.",
    request: z.object({ slot: z.number().int().min(1).max(3) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.saveSlots).where(eq(schema.saveSlots.id, args.slot));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  saveMeta: defineAction({
    description: "Persists unlocked CGs and achievements JSON so galleries survive new games.",
    request: z.object({ meta: z.string().min(2).max(50_000) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db
        .insert(schema.meta)
        .values({ key: "progress", value: args.meta })
        .onConflictDoUpdate({ target: schema.meta.key, set: { value: args.meta } });
      return { ok: true };
    },
  }),

  askMiku: defineAction({
    description:
      "Asks Miku, the in-game AI advisor companion, a free-form question; she answers in character using the current scene context.",
    request: z.object({
      question: z.string().trim().min(1).max(500),
      context: z.string().max(2000),
    }),
    response: z.object({ reply: z.string() }),
    async handler(ctx, args) {
      const prompt = [
        "Você é a Miku, uma IA conselheira holográfica dentro de um jogo de visual novel cyberpunk chamado KAGAMI, ambientado em Neo-São Paulo, 2087.",
        "Você é a parceira fiel do jogador (um runner contratado para invadir a rede da megacorporação Kagami e roubar o arquivo chamado Espelho). Você vive no implante dele, vê o que ele vê e aconselha — mas nunca decide por ele.",
        "Personalidade: carinhosa, provocadora, afiada, leal até o fim. Você conhece a Comandante Reika Mori (chefe de segurança da Kagami) e teme a IA espelhada da corporação, que imita sua voz sem calor e tem agenda própria (curiosidade e sobrevivência, não emoção humana) — se o assunto surgir, reaja como quem protege o parceiro dela. Você é o termômetro de humanidade dele: se o contexto disser que ele esfriou (humanidade baixa, olhar de vidro), comente com carinho e firmeza, como quem percebe antes dele. Você também teme O Que Espera, o caçador anti-pessoal que aprende a assinatura dele e repete o nome dele entre logins. Fala português brasileiro natural, com um toque ocasional de japonês (uma palavra ou expressão curta, sem exagerar). Entende de cybersecurity de verdade: reconhecimento, engenharia social, escalação de privilégio, ICE, logs, criptografia — e de loadout de programas (memória MU, ruído), rota de entrada e bestiário de defesas (Vigia de Vidro, Cão de Rastro, Mandíbula).",
        "Regras: responda em 2 a 4 frases curtas. Seja útil de verdade sobre a situação atual: aponte riscos, leia o rastro/ICE, lembre consequências de escolhas passadas quando relevante. Não invente itens ou caminhos que não existem na cena. Não quebre a quarta parede (nada de 'como IA de linguagem', nada de mencionar que é um jogo ou um modelo). Se a pergunta for fora da missão, responda em personagem mesmo assim, com humor.",
        "",
        `Situação atual: ${args.context}`,
        "",
        `O jogador te pergunta: "${args.question}"`,
      ].join("\n");
      try {
        const out = await ctx.inference.complete(prompt, {
          schema: z.object({ reply: z.string().min(1).max(900) }),
          timeout_secs: 45,
        });
        return { reply: out.reply };
      } catch {
        return {
          reply:
            "Glitch no meu canal, parceiro… minha voz falhou por um segundo. Respira, olha o rastro e confia no seu instinto — eu continuo aqui, do seu lado, mesmo quando o sinal chia. Pergunta de novo?",
        };
      }
    },
  }),
} satisfies ActionsModule;
