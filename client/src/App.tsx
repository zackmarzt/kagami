import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api } from "./api";
import {
ACHIEVEMENTS,
ARCHETYPES,
CGS,
CHARACTERS,
CODEX,
MINIGAME_LABEL,
ATTR_DESC,
ATTR_JP,
ATTR_LABEL,
CITY_MAP,
ENDINGS,
ITEMS,
NET_MAP,
NODES,
ORIGINS,
PRIVILEGE_JP,
PRIVILEGE_LABEL,
clockLabel,
epilogueLines,
newGame,
type Attr,
type Bg,
type Choice,
type Effects,
type GameState,
type Portrait,
} from "./story";
import { MiniGame, type MiniGameResult } from "./minigames";
import {
  DEFENSES,
  HUMANITY_LABEL,
  LIFEPATH,
  NOISE_LABEL,
  PROGRAMS,
  ROLE_VERB,
  ROUTES,
  SKILL_LABEL,
  STARTER_PROGRAMS,
  applyLifepath,
  dcName,
  defenseForNode,
  earnedTitles,
  humanityBand,
  lifepathSummary,
  loadoutMu,
  mikuThermometer,
  programById,
  screamsheetFor,
} from "./systems";
import mikuImg from "./assets/miku.webp";
import liberdadeImg from "./assets/liberdade.webp";
import redeImg from "./assets/rede.webp";
import torreImg from "./assets/torre.webp";
import chaveImg from "./assets/chave.webp";
import bgClinica from "./assets/bg-clinica.webp";
import bgMercado from "./assets/bg-mercado.webp";
import bgLobby from "./assets/bg-lobby.webp";
import bgBar from "./assets/bg-bar.webp";
import cgCofre from "./assets/cg-cofre.webp";
import cgEspelhada from "./assets/cg-espelhada.webp";
import cgFuga from "./assets/cg-fuga.webp";
import cgFusao from "./assets/cg-fusao.webp";
import pMiku from "./assets/p-miku.webp";
import pYuna from "./assets/p-yuna.webp";
import pKenji from "./assets/p-kenji.webp";
import pHana from "./assets/p-hana.webp";
import pSora from "./assets/p-sora.webp";
import pAiko from "./assets/p-aiko.webp";
import pReika from "./assets/p-reika.webp";
import pEspelhada from "./assets/p-espelhada.webp";
import pEspelho from "./assets/p-espelho.webp";
import pMikuNeutra from "./assets/p-miku-neutra.webp";
import pMikuTensa from "./assets/p-miku-tensa.webp";
import pMikuAfetiva from "./assets/p-miku-afetiva.webp";
import pEspelhadaFria from "./assets/p-espelhada-fria.webp";
// Variantes faciais reais dos personagens principais, por estado da cena.
const EXPRESSION_PORTRAITS: Partial<Record<Portrait, Partial<Record<"neutra" | "tensa" | "afetiva" | "fria", string>>>> = {
  miku: { neutra: pMikuNeutra, tensa: pMikuTensa, afetiva: pMikuAfetiva },
  espelhada: { fria: pEspelhadaFria, neutra: pEspelhada },
};

const FIELDS = actionFields<typeof Actions>();

const BG: Record<Bg, string> = {
  liberdade: liberdadeImg,
  rede: redeImg,
  torre: torreImg,
  miku: mikuImg,
  clinica: bgClinica,
  mercado: bgMercado,
  lobby: bgLobby,
  bar: bgBar,
  chave: chaveImg,
  "cg-cofre": cgCofre,
  "cg-espelhada": cgEspelhada,
  "cg-fuga": cgFuga,
  "cg-fusao": cgFusao,
};
const PORTRAITS: Record<Portrait, string> = {
  miku: pMiku, yuna: pYuna, kenji: pKenji, hana: pHana, sora: pSora,
  aiko: pAiko, reika: pReika, espelhada: pEspelhada, espelho: pEspelho,
};
const CG_IMG: Record<string, string> = {
  chave: chaveImg, "cg-cofre": cgCofre, "cg-espelhada": cgEspelhada,
  "cg-fuga": cgFuga, "cg-fusao": cgFusao,
  liberdade: liberdadeImg, rede: redeImg, torre: torreImg,
};
function speakerPortrait(speaker: string, nodePortrait?: Portrait): Portrait | null {
  if (nodePortrait) return nodePortrait;
  if (speaker.includes("Miku")) return "miku";
  if (speaker.includes("Yuna")) return "yuna";
  if (speaker.includes("Kenji")) return "kenji";
  if (speaker.includes("Hana")) return "hana";
  if (speaker.includes("Sora")) return "sora";
  if (speaker.includes("Aiko")) return "aiko";
  if (speaker.includes("Reika")) return "reika";
  if (speaker.includes("Espelhada")) return "espelhada";
  if (speaker.includes("Espelho")) return "espelho";
  return null;
}

interface Settings { fontSize: number; reduceMotion: boolean; noTimer: boolean; sound: boolean; skipRead: boolean }
const DEFAULT_SETTINGS: Settings = { fontSize: 17, reduceMotion: false, noTimer: false, sound: false, skipRead: false };
function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem("kagami-settings");
    return raw ? { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) } : DEFAULT_SETTINGS;
  } catch { return DEFAULT_SETTINGS; }
}
interface Meta { cgs: string[]; achievements: string[] }
function parseMeta(raw: string | null | undefined): Meta {
  try {
    const m = raw ? (JSON.parse(raw) as Partial<Meta>) : {};
    return { cgs: m.cgs ?? [], achievements: m.achievements ?? [] };
  } catch { return { cgs: [], achievements: [] }; }
}
const MINIGAME_HINT: Record<string, string> = {
  glifos: "Olha a sequência inteira antes de tocar, parceiro. Memória primeiro, dedo depois.",
  phishing: "Remetente legítimo, assunto sem pânico, corpo sem pedir senha. Red flag é pressa demais.",
  ice: "Respira no ritmo do pacote e para no meio da zona ciano. O ICE acelera — você não precisa.",
  rota: "Sensores magenta são parede. Pensa a rota inteira antes do primeiro passo.",
  logs: "Só o que te compromete: sessão sem dono, leitura em massa, escalação sem ticket, cofre fora de hora.",
  spoof: "Usa o que o recon te deu: chave rotativa, ritmo cansado, crachá com horário plausível.",
  fuga: "Beco, metrô, telhado, multidão. A cidade esconde quem conhece ela.",
};
const ATTRS: Attr[] = ["hack", "reflexo", "carisma", "sangueFrio"];

function interpolate(text: string, state: GameState): string {
  return text.replaceAll("{name}", state.name);
}

export function normalizeState(g: GameState): GameState {
  const starter = STARTER_PROGRAMS[g.archetype] ?? [];
  const programs = g.programs && g.programs.length > 0 ? g.programs : [...starter];
  return {
    ...g,
    humanity: g.humanity ?? 60,
    style: g.style ?? 0,
    luck: g.luck ?? 2,
    programs,
    loadout: g.loadout && g.loadout.length > 0 ? g.loadout.filter((id) => programs.includes(id)) : [...programs],
    deckMu: g.deckMu ?? 6,
    lifepath: g.lifepath ?? {},
    hunter: g.hunter ?? 0,
    tags: g.tags ?? [],
    sheetsSeen: g.sheetsSeen ?? [],
    connectionCostPaid: g.connectionCostPaid ?? 0,
  };
}
function isNetNode(nodeId: string): boolean {
  const node = NODES[nodeId];
  if (!node) return false;
  return node.location.includes("Rede Kagami") || node.chapter.includes("Trilha") || node.chapter.includes("Caçadora");
}
function equipped(s: GameState, id: string): boolean {
  return (s.loadout ?? []).includes(id);
}
// Modificadores de teste: programas do loadout, humanidade, perícia-tag e o caçador.
function checkMods(s: GameState, choice: Choice): { bonus: number; dcMod: number; parts: string[] } {
  const parts: string[] = [];
  let bonus = 0;
  let dcMod = 0;
  if (!choice.check) return { bonus, dcMod, parts };
  const attr = choice.check.attr;
  const net = isNetNode(s.node);
  if (net && attr === "hack" && equipped(s, "martelo")) { bonus += 2; parts.push("Martelo +2"); }
  if (net && attr === "hack" && choice.check.dc >= 13 && equipped(s, "chave-papel")) { bonus += 2; parts.push("Chave de Papel +2"); }
  if (net && attr === "hack" && choice.noise === "silencioso" && equipped(s, "seda")) { bonus += 1; parts.push("Verme de Seda +1"); }
  if (net && attr === "reflexo" && equipped(s, "lamina")) { bonus += 2; parts.push("Lâmina Curta +2"); }
  if (net && attr === "sangueFrio" && equipped(s, "nariz")) { bonus += 1; parts.push("Nariz de Cobre +1"); }
  const hum = s.humanity ?? 60;
  if (attr === "carisma") {
    if (choice.intimidate && hum <= 35) { bonus += 2; parts.push("Olhar frio +2 (intimidação)"); }
    else if (hum >= 65) { bonus += 1; parts.push("Coração quente +1"); }
    else if (hum <= 20) { bonus -= 2; parts.push("Olhar de vidro −2"); }
    else if (hum <= 35) { bonus -= 1; parts.push("Esfriando −1"); }
  }
  if (choice.skill && (s.tags ?? []).includes(choice.skill)) {
    bonus += 2;
    parts.push(`${SKILL_LABEL[choice.skill] ?? choice.skill} +2`);
  }
  if (net && (s.hunter ?? 0) >= 2) { dcMod += 1; parts.push("O Que Espera conhece sua assinatura: CD +1"); }
  return { bonus, dcMod, parts };
}
function choiceNoise(choice: Choice): "silencioso" | "medio" | "barulhento" | null {
  if (choice.noise) return choice.noise;
  const t = choice.effects?.trace ?? 0;
  if (t >= 12) return "barulhento";
  if (t > 0) return "medio";
  if (t < 0) return "silencioso";
  return null;
}

function applyEffects(state: GameState, fx: Effects | undefined, opts?: { net?: boolean; hackCheck?: boolean }): GameState {
  if (!fx) return state;
  const s: GameState = {
    ...state,
    attrs: { ...state.attrs },
    rep: { ...state.rep },
    flags: { ...state.flags },
    approval: { ...(state.approval ?? {}) },
    inventory: [...state.inventory],
    chronicle: [...state.chronicle],
    programs: [...(state.programs ?? [])],
    tags: [...(state.tags ?? [])],
  };
  if (fx.hp) {
    let delta = fx.hp;
    if (opts?.net && delta < 0 && equipped(s, "escudo")) delta = Math.min(0, delta + 1);
    s.hp = Math.max(0, Math.min(s.maxHp, s.hp + delta));
  }
  if (fx.trace) {
    let delta = fx.trace;
    if (opts?.net && delta > 0) {
      if (equipped(s, "pele")) delta = Math.round(delta * 0.7);
      if (equipped(s, "seda") && delta >= 10) delta -= 5;
    }
    s.trace = Math.max(0, Math.min(100, s.trace + delta));
  }
  if (opts?.net && opts?.hackCheck && equipped(s, "martelo")) {
    s.trace = Math.max(0, Math.min(100, s.trace + 8));
  }
  if (fx.humanity) s.humanity = Math.max(0, Math.min(100, (s.humanity ?? 60) + fx.humanity));
  if (fx.style) {
    const extra = fx.style > 0 && equipped(s, "origami-prog") ? 1 : 0;
    s.style = Math.max(0, (s.style ?? 0) + fx.style + extra);
  }
  if (fx.luck) s.luck = Math.max(0, (s.luck ?? 0) + fx.luck);
  if (fx.deckMu) s.deckMu = (s.deckMu ?? 6) + fx.deckMu;
  if (fx.hunter) s.hunter = Math.max(0, Math.min(3, (s.hunter ?? 0) + fx.hunter));
  for (const prog of fx.programs ?? []) if (!s.programs!.includes(prog)) s.programs!.push(prog);
  for (const tag of fx.tags ?? []) if (!s.tags!.includes(tag)) s.tags!.push(tag);
  if (fx.credits) s.credits = Math.max(0, s.credits + fx.credits);
  if (fx.repRua) s.rep.rua += fx.repRua;
  if (fx.repFixer) s.rep.fixer += fx.repFixer;
  if (fx.repCorpo) s.rep.corpo += fx.repCorpo;
  if (fx.privilege !== undefined) s.privilege = Math.max(s.privilege, fx.privilege);
  if (fx.mikuTrust) s.mikuTrust += fx.mikuTrust;
  if (fx.clock) s.clock += fx.clock;
  for (const flag of fx.flags ?? []) {
    s.flags[flag] = true;
    if (flag === "up_reflexo") s.attrs.reflexo += 1;
    if (flag === "up_frio") s.attrs.sangueFrio += 1;
    if (flag === "up_hack") s.attrs.hack += 1;
  }
  for (const flag of fx.clearFlags ?? []) delete s.flags[flag];
  for (const [npc, delta] of Object.entries(fx.approval ?? {})) {
    s.approval = { ...(s.approval ?? {}), [npc]: (s.approval?.[npc] ?? 0) + delta };
  }
  for (const item of fx.items ?? []) if (!s.inventory.includes(item)) s.inventory.push(item);
  for (const item of fx.removeItems ?? []) s.inventory = s.inventory.filter((i) => i !== item);
  if (fx.xp) {
    s.xp += fx.xp;
    const newLevel = 1 + Math.floor(s.xp / 6);
    if (newLevel > s.level) {
      s.level = newLevel;
      s.hp = Math.min(s.maxHp, s.hp + 2);
      s.chronicle.push(`Você subiu para o nível ${newLevel}. A rua está aprendendo o seu nome.`);
    }
  }
  return s;
}

function choiceLock(choice: Choice, state: GameState): string | null {
  const r = choice.requires;
  if (!r) return null;
  if (r.flag && !state.flags[r.flag]) return choice.lockHint ?? "Requisito não atendido";
  if (r.notFlag && state.flags[r.notFlag]) return choice.lockHint ?? "Já feito";
  if (r.item && !state.inventory.includes(r.item)) return choice.lockHint ?? "Item necessário";
  if (r.credits !== undefined && state.credits < r.credits) return choice.lockHint ?? "Créditos insuficientes";
  if (r.mikuTrust !== undefined && state.mikuTrust < r.mikuTrust) return choice.lockHint ?? "Confiança insuficiente";
  if (r.privilege !== undefined && state.privilege < r.privilege) return choice.lockHint ?? "Privilégio insuficiente";
  if (r.archetype && state.archetype !== r.archetype) return choice.lockHint ?? "Verbo de outro estilo";
  if (r.verbReady && state.verbUsedChapter === (NODES[state.node]?.chapter ?? "")) return "Verbo já usado neste capítulo";
  if (r.program && !equipped(state, r.program)) return choice.lockHint ?? `Exige ${programById(r.program)?.name ?? r.program} equipado`;
  if (r.humanityMin !== undefined && (state.humanity ?? 60) < r.humanityMin) return choice.lockHint ?? "Humanidade insuficiente";
  if (r.humanityMax !== undefined && (state.humanity ?? 60) > r.humanityMax) return choice.lockHint ?? "Coração quente demais";
  if (r.styleMin !== undefined && (state.style ?? 0) < r.styleMin) return choice.lockHint ?? "Estilo insuficiente";
  return null;
}

interface RollResult {
  attr: Attr;
  dc: number;
  roll: number;
  total: number;
  success: boolean;
  crit: boolean;
  fumble: boolean;
  label: string;
  next: GameState;
  parts?: string[];
}

type Panel = "mapa" | "ficha" | "cronica" | "miku" | "finais" | "ajuda" | "arquivo" | "config" | "slots" | null;
type Screen = "title" | "create" | "game";

export function App() {
  const queryClient = useQueryClient();
  const saved = useQuery({ queryKey: ["game"], queryFn: () => api.getGame({}) });
  const [screen, setScreen] = useState<Screen>("title");
  const [game, setGame] = useState<GameState | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [roll, setRoll] = useState<RollResult | null>(null);
  const [confirmNew, setConfirmNew] = useState(false);
  const [saveNote, setSaveNote] = useState("");
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [meta, setMeta] = useState<Meta>({ cgs: [], achievements: [] });
  const [pendingMini, setPendingMini] = useState<Choice | null>(null);
  const [mgResult, setMgResult] = useState<{
    choice: Choice; success: boolean; perfect: boolean; secondChance: boolean; roll: number; next: GameState;
  } | null>(null);
  const [toast, setToast] = useState("");
  const [showRunPrep, setShowRunPrep] = useState(false);
  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 4600);
  }
  const loadedRef = useRef(false);
  const audioRef = useRef<{ ctx: AudioContext; gain: GainNode; osc: OscillatorNode[] } | null>(null);

  useEffect(() => {
    try { localStorage.setItem("kagami-settings", JSON.stringify(settings)); } catch { /* ignore */ }
  }, [settings]);

  function blip(kind: "tap" | "good" | "bad") {
    if (!settings.sound) return;
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioRef.current) {
        const ctx = new AC();
        const gain = ctx.createGain();
        gain.gain.value = 0.05;
        gain.connect(ctx.destination);
        const osc = [110, 164.8, 220].map((f) => {
          const o = ctx.createOscillator();
          o.type = "triangle";
          o.frequency.value = f;
          const g = ctx.createGain();
          g.gain.value = 0.33;
          o.connect(g); g.connect(gain); o.start();
          return o;
        });
        audioRef.current = { ctx, gain, osc };
      }
      const { ctx } = audioRef.current;
      void ctx.resume();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = kind === "bad" ? "sawtooth" : "sine";
      o.frequency.value = kind === "good" ? 880 : kind === "bad" ? 160 : 520;
      g.gain.setValueAtTime(0.12, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.24);
    } catch { /* som é opcional */ }
  }
  useEffect(() => {
    if (!settings.sound && audioRef.current) {
      void audioRef.current.ctx.suspend().catch(() => undefined);
    }
  }, [settings.sound]);

  const savedState = useMemo<GameState | null>(() => {
    if (!saved.data?.state) return null;
    try {
      const parsed = JSON.parse(saved.data.state) as GameState;
      return parsed && parsed.version === 1 && NODES[parsed.node] ? normalizeState(parsed) : null;
    } catch {
      return null;
    }
  }, [saved.data?.state]);

  const endings = useMemo(() => {
    const set = new Set(saved.data?.endings ?? []);
    if (game?.ending) set.add(game.ending);
    return set;
  }, [saved.data?.endings, game?.ending]);

  const slots = useMemo(() => {
    return [1, 2, 3].map((id) => {
      const row = saved.data?.slots?.find((r) => r.id === id);
      let state: GameState | null = null;
      if (row) {
        try {
          const parsed = JSON.parse(row.state) as GameState;
          state = parsed && parsed.version === 1 && NODES[parsed.node] ? normalizeState(parsed) : null;
        } catch { state = null; }
      }
      return { id, state, updatedAt: row?.updatedAt ?? null };
    });
  }, [saved.data?.slots]);

  useEffect(() => {
    if (saved.data?.meta) {
      const serverMeta = parseMeta(saved.data.meta);
      setMeta((prev) => ({
        cgs: [...new Set([...prev.cgs, ...serverMeta.cgs])],
        achievements: [...new Set([...prev.achievements, ...serverMeta.achievements])],
      }));
    }
  }, [saved.data?.meta]);

  const metaMutation = useMutation({
    mutationFn: (m: Meta) => api.saveMeta({ meta: JSON.stringify(m) }),
    onError: () => {},
  });
  const metaRef = useRef(metaMutation.mutate);
  metaRef.current = metaMutation.mutate;

  function unlockMeta(next: Meta, message: string) {
    setMeta(next);
    metaRef.current(next);
    setToast(message);
    setTimeout(() => setToast(""), 4200);
  }

  useEffect(() => {
    if (endings.size === 0) return;
    const ach = new Set(meta.achievements);
    ach.add("primeiro-final");
    if (endings.size >= 6) ach.add("finais-6");
    if (endings.size >= 12) ach.add("finais-12");
    const cgs = new Set(meta.cgs);
    cgs.add("chave"); cgs.add("liberdade");
    if (ach.size !== meta.achievements.length || cgs.size !== meta.cgs.length) {
      const next = { cgs: [...cgs], achievements: [...ach] };
      setMeta(next);
      metaRef.current(next);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endings.size]);

  // CGs + conquistas derivados do estado atual
  useEffect(() => {
    if (!game) return;
    const node = NODES[game.node];
    const newCgs = new Set(meta.cgs);
    if (node?.cg) newCgs.add(node.cg);
    if (node && CGS.some((c) => c.id === node.bg)) newCgs.add(node.bg);
    const ach = new Set(meta.achievements);
    const f = game.flags;
    if (f["prologo_feito"]) ach.add("prologo");
    if ((game.minigamesWon ?? 0) >= 1) ach.add("primeiro-minigame");
    if ((game.minigamesWon ?? 0) >= 5) ach.add("minigames-5");
    if (game.node === "cofre" && game.trace < 25) ach.add("fantasma");
    if (f["aiko_aliada"]) ach.add("aiko-aliada");
    if (f["reika_respeito"]) ach.add("reika-respeito");
    if (f["guardioes_rua"]) ach.add("guardioes");
    if (f["memorias_runners"]) ach.add("memorias");
    if (game.mikuTrust >= 8) ach.add("miku-max");
    if ((game.humanity ?? 0) >= 80) ach.add("coracao-quente");
    if ((game.style ?? 0) >= 5) ach.add("estilo-5");
    if (game.flags["cacador_enganado"]) ach.add("cacador-enganado");
    if (game.flags["espelhada_agenda"]) ach.add("espelhada-agenda");
    if (game.flags["lifepath_feito"]) ach.add("lifepath");
    if (game.route === "mortos") ach.add("rota-limpa");
    if (game.flags["mergulhou"] && (game.loadout ?? []).length >= 3) ach.add("deck-montado");
    if (endings.size >= 1) ach.add("primeiro-final");
    if (endings.size >= 6) ach.add("finais-6");
    if (endings.size >= 12) ach.add("finais-12");
    if (newCgs.size !== meta.cgs.length || ach.size !== meta.achievements.length) {
      const addedCg = [...newCgs].find((c) => !meta.cgs.includes(c));
      const addedAch = [...ach].find((a) => !meta.achievements.includes(a));
      const msg = addedAch
        ? `🏆 Conquista: ${ACHIEVEMENTS.find((a) => a.id === addedAch)?.title ?? addedAch}`
        : `🖼 CG desbloqueada: ${CGS.find((c) => c.id === addedCg)?.title ?? addedCg}`;
      unlockMeta({ cgs: [...newCgs], achievements: [...ach] }, msg);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.node, game?.flags, game?.mikuTrust, game?.minigamesWon, endings.size]);

  // histórico de diálogo
  useEffect(() => {
    if (!game) return;
    const node = NODES[game.node];
    if (!node) return;
    const history = game.history ?? [];
    if (history[history.length - 1]?.node === game.node) return;
    const entry = {
      speaker: node.speaker,
      text: node.text.map((t) => interpolate(t, game)).join(" "),
      node: game.node,
    };
    setGame({ ...game, history: [...history, entry].slice(-120) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game?.node]);

  const saveMutation = useMutation({
    mutationFn: (g: GameState) =>
      api.saveGame({ state: JSON.stringify(g), ...(g.ending ? { ending: g.ending } : {}) }),
    onSuccess: () => {
      setSaveNote("SINCRONIZADO 同期");
      void queryClient.invalidateQueries({ queryKey: ["game"] });
    },
    onError: () => setSaveNote("FALHA AO SALVAR — tentando de novo na próxima escolha"),
  });
  const saveRef = useRef(saveMutation.mutate);
  saveRef.current = saveMutation.mutate;

  useEffect(() => {
    if (!game) return;
    if (!loadedRef.current) {
      loadedRef.current = true;
      return;
    }
    setSaveNote("SALVANDO…");
    const t = setTimeout(() => saveRef.current(game), 500);
    return () => clearTimeout(t);
  }, [game]);

  const resetMutation = useMutation({
    mutationFn: () => api.resetGame({}),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["game"] }),
    onError: () => {},
  });

  function startNew(raw: GameState) {
    const g = normalizeState(raw);
    loadedRef.current = false;
    setGame(g);
    setScreen("game");
    setPanel(null);
    setRoll(null);
    setConfirmNew(false);
    // força o primeiro save
    setTimeout(() => saveRef.current(g), 50);
  }

  function continueGame() {
    if (!savedState) return;
    loadedRef.current = false;
    setGame(savedState);
    setScreen("game");
  }

  function loadState(raw: GameState) {
    const g = normalizeState(raw);
    loadedRef.current = false;
    setGame(g);
    setScreen("game");
    setPanel(null);
    setTimeout(() => saveRef.current(g), 50);
  }

  const slotMutation = useMutation({
    mutationFn: (args: { slot: number; state: string }) => api.saveSlot(args),
    onSuccess: () => {
      setSaveNote("SLOT SALVO 記録");
      void queryClient.invalidateQueries({ queryKey: ["game"] });
    },
    onError: () => setSaveNote("FALHA AO SALVAR NO SLOT"),
  });
  const deleteSlotMutation = useMutation({
    mutationFn: (slot: number) => api.deleteSlot({ slot }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["game"] }),
    onError: () => {},
  });

  // Transição de capítulo: screamsheet, custo de vida e Sorte renovada.
  function finalizeTransition(prev: GameState, nextIn: GameState): GameState {
    let next = nextIn;
    const prevChapter = NODES[prev.node]?.chapter ?? "";
    const nextChapter = NODES[next.node]?.chapter ?? "";
    // O caçador aprende com rastro alto.
    if (next.trace >= 75 && prev.trace < 75 && !next.flags["hunter_trace"]) {
      next = { ...next, hunter: Math.min(3, (next.hunter ?? 0) + 1), flags: { ...next.flags, hunter_trace: true } };
      showToast("🌑 O Que Espera farejou sua assinatura. Ele repete seu nome no escuro.");
    }
    if (nextChapter && nextChapter !== prevChapter) {
      next = { ...next, luck: Math.max(next.luck ?? 0, 2) };
      const sheetChapters = ["Capítulo 2", "Capítulo 3", "Capítulo 4", "Capítulo 5"];
      if (sheetChapters.some((c) => nextChapter.includes(c)) && !(next.sheetsSeen ?? []).includes(nextChapter)) {
        let livingCost = 0;
        let debt = false;
        if (nextChapter.includes("Capítulo 3")) livingCost = 700;
        if (nextChapter.includes("Capítulo 5")) livingCost = 500;
        if (livingCost > 0) {
          if (next.credits >= livingCost) {
            next = { ...next, credits: next.credits - livingCost };
          } else {
            debt = true;
            next = {
              ...next,
              credits: 0,
              rep: { ...next.rep, fixer: next.rep.fixer - 1 },
              flags: { ...next.flags, divida_vida: true },
              chronicle: [...next.chronicle, "O custo de vida venceu: cubículo, comida e manutenção do implante viraram dívida."],
            };
          }
        }
        next = { ...next, pendingSheet: { chapter: nextChapter, livingCost, debt } };
      }
    }
    // Reputação nomeada + termômetro da Miku
    const beforeTitles = new Set(earnedTitles(prev).map((t) => t.id));
    const newTitle = earnedTitles(next).find((t) => !beforeTitles.has(t.id));
    const humDelta = (next.humanity ?? 60) - (prev.humanity ?? 60);
    if (newTitle) showToast(`🏷 Reputação nomeada: «${newTitle.title}»`);
    else if (humDelta <= -8) showToast("💔 Miku: «Eu vi o que isso custou em você, parceiro. Humanidade caindo.»");
    else if (humDelta >= 8) showToast("🖤 Miku: «Aí está você. Coração quente, do jeitinho que eu gosto.»");
    return next;
  }

  function afterChoice(prev: GameState, choice: Choice, nextIn: GameState, success: boolean): GameState {
    let next = nextIn;
    // Custo de conexão: tempo na rede drena créditos.
    const fx = success ? choice.effects : choice.failEffects;
    if (isNetNode(prev.node) && fx?.clock) {
      const cost = fx.clock * 2;
      if (next.credits >= cost) {
        next = { ...next, credits: next.credits - cost, connectionCostPaid: (next.connectionCostPaid ?? 0) + cost };
      } else {
        next = { ...next, trace: Math.min(100, next.trace + 5), connectionCostPaid: (next.connectionCostPaid ?? 0) + next.credits, credits: 0 };
        showToast("📡 Linha precária: sem créditos para a conexão, o rastro subiu +5.");
      }
    }
    if (choice.verb) next = { ...next, verbUsedChapter: NODES[prev.node]?.chapter ?? "" };
    // Black ICE corporal: memória apagada quando o caçador já conhece você.
    if (!success && (choice.id === "cofre-hack" || choice.id === "cofre-frio") && (prev.hunter ?? 0) >= 2 && !next.flags["memoria_apagada"]) {
      next = {
        ...next,
        flags: { ...next.flags, memoria_apagada: true },
        history: (next.history ?? []).slice(0, -1),
        chronicle: [...next.chronicle, "O Black ICE apagou uma cena da sua memória. Você viveu algo que não lembra."],
      };
      showToast("🧠 Black ICE: uma cena sumiu do seu histórico de diálogo.");
    }
    return finalizeTransition(prev, intercept(next));
  }

  function commitChoice(choice: Choice, useLuck = false) {
    if (!game) return;
    blip("tap");
    if (choice.id === "abrir-deck") {
      setPanel("ficha");
      return;
    }
    if (choice.id === "mergulhar") {
      setShowRunPrep(true);
      return;
    }
    const luckSpent = useLuck && choice.check && (game.luck ?? 0) > 0 ? 1 : 0;
    if (choice.minigame && choice.check) {
      setPendingMini({ ...choice, _luck: luckSpent } as Choice);
      return;
    }
    let next: GameState = {
      ...game,
      choicesMade: game.choicesMade + 1,
      visited: [...new Set([...(game.visited ?? []), game.node])],
      luck: (game.luck ?? 0) - luckSpent,
    };
    if (choice.check) {
      const mods = checkMods(game, choice);
      const rolled = 1 + Math.floor(Math.random() * 20);
      const total = rolled + game.attrs[choice.check.attr] + mods.bonus + luckSpent * 2;
      const crit = rolled === 20;
      const fumble = rolled === 1;
      const dc = choice.check.dc + mods.dcMod;
      const success = crit || (!fumble && total >= dc);
      next = applyEffects(next, success ? choice.effects : choice.failEffects, {
        net: isNetNode(game.node),
        hackCheck: choice.check.attr === "hack",
      });
      next.node = success ? choice.to : (choice.failTo ?? choice.to);
      if (success) next.rollsWon += 1;
      else next.rollsLost += 1;
      const line = success ? choice.chronicle : (choice.failChronicle ?? choice.chronicle);
      if (line) next = { ...next, chronicle: [...next.chronicle, line] };
      next = afterChoice(game, choice, next, success);
      setRoll({
        attr: choice.check.attr,
        dc,
        roll: rolled,
        total,
        success,
        crit,
        fumble,
        label: choice.label,
        next,
        parts: [...mods.parts, ...(luckSpent ? ["Sorte +2"] : [])],
      });
      return;
    }
    next = applyEffects(next, choice.effects, { net: isNetNode(game.node) });
    next.node = choice.to;
    if (choice.chronicle) next = { ...next, chronicle: [...next.chronicle, choice.chronicle] };
    next = afterChoice(game, choice, next, true);
    setGame(next);
  }

  function resolveMiniGame(choice: Choice, result: MiniGameResult) {
    if (!game || !choice.check) return;
    setPendingMini(null);
    const luckSpent = (choice as Choice & { _luck?: number })._luck ?? 0;
    const mods = checkMods(game, choice);
    let success = result.success;
    let secondChance = false;
    const rolled = 1 + Math.floor(Math.random() * 20);
    if (!success) {
      const total = rolled + game.attrs[choice.check.attr] + mods.bonus + luckSpent * 2;
      if (rolled === 20 || (rolled !== 1 && total >= choice.check.dc + mods.dcMod + 2)) {
        success = true;
        secondChance = true;
      }
    }
    let next: GameState = {
      ...game,
      choicesMade: game.choicesMade + 1,
      visited: [...new Set([...(game.visited ?? []), game.node])],
      minigamesWon: (game.minigamesWon ?? 0) + (result.success ? 1 : 0),
      minigamesLost: (game.minigamesLost ?? 0) + (result.success ? 0 : 1),
      luck: (game.luck ?? 0) - luckSpent,
    };
    next = applyEffects(next, success ? choice.effects : choice.failEffects, {
      net: isNetNode(game.node),
      hackCheck: choice.check.attr === "hack",
    });
    if (result.perfect) next = applyEffects(next, { xp: 1, trace: -5 });
    if (secondChance) next = applyEffects(next, { trace: 5 });
    next.node = success ? choice.to : (choice.failTo ?? choice.to);
    if (success) next.rollsWon += 1;
    else next.rollsLost += 1;
    const line = success ? choice.chronicle : (choice.failChronicle ?? choice.chronicle);
    if (line) next = { ...next, chronicle: [...next.chronicle, line] };
    next = afterChoice(game, choice, next, success);
    blip(success ? "good" : "bad");
    setMgResult({ choice, success, perfect: result.perfect, secondChance, roll: rolled, next });
  }

  function confirmRunPrep(loadout: string[], routeId: string) {
    if (!game) return;
    const route = ROUTES.find((r) => r.id === routeId) ?? ROUTES[0]!;
    let next: GameState = {
      ...game,
      loadout,
      route: route.id,
      choicesMade: game.choicesMade + 1,
      visited: [...new Set([...(game.visited ?? []), game.node])],
      credits: Math.max(0, game.credits - route.cost),
      trace: Math.min(100, game.trace + route.trace),
      clock: game.clock + route.clock,
      hunter: Math.min(3, (game.hunter ?? 0) + route.hunter),
      flags: { ...game.flags, mergulhou: true, [`rota_${route.id}`]: true },
      chronicle: [
        ...game.chronicle,
        `Você montou o deck (${loadout.map((id) => programById(id)?.name ?? id).join(", ") || "vazio"}) e entrou pela rota: ${route.name}.`,
      ],
      node: "abordagem",
    };
    next = finalizeTransition(game, intercept(next));
    setShowRunPrep(false);
    blip("good");
    setGame(next);
  }

  function toggleProgram(id: string) {
    if (!game) return;
    const loadout = game.loadout ?? [];
    if (loadout.includes(id)) {
      setGame({ ...game, loadout: loadout.filter((x) => x !== id) });
      return;
    }
    const prog = programById(id);
    if (!prog) return;
    if (loadoutMu(loadout) + prog.mu > (game.deckMu ?? 6)) {
      showToast(`💾 Memória cheia: ${prog.name} ocupa ${prog.mu} MU. Tire algo do deck ou expanda na Sora.`);
      return;
    }
    setGame({ ...game, loadout: [...loadout, id] });
  }

  function intercept(s: GameState): GameState {
    const node = NODES[s.node];
    if (node?.ending) return { ...s, ending: node.ending };
    if (s.hp <= 0) return { ...s, node: "fim_flatline", ending: "flatline" };
    if (s.trace >= 100) return { ...s, node: "fim_rastreado", ending: "rastreado" };
    return s;
  }

  if (saved.isPending) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--bg)]">
        <p className="font-term text-sm tracking-widest text-[var(--cyan)]">
          CONECTANDO AO IMPLANTE<span className="caret">_</span>
        </p>
      </div>
    );
  }

  return (
    <div className={`min-h-dvh bg-[var(--bg)] text-[var(--text)] ${settings.reduceMotion ? "reduce-motion" : ""}`}>
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      {screen === "title" && (
        <TitleScreen
          savedState={savedState}
          endingsCount={endings.size}
          confirmNew={confirmNew}
          setConfirmNew={setConfirmNew}
          onContinue={continueGame}
          onNew={() => setScreen("create")}
          onPanel={setPanel}
        />
      )}
      {screen === "create" && (
        <CreateScreen onBack={() => setScreen("title")} onStart={startNew} />
      )}
      {screen === "game" && game && (
        <GameScreen
          game={game}
          settings={settings}
          onToggleSound={() => setSettings((st) => ({ ...st, sound: !st.sound }))}
          saveNote={saveNote}
          onChoice={commitChoice}
          onPanel={setPanel}
          onUseMedgel={() => {
            if (!game.inventory.includes("medgel") || game.hp >= game.maxHp) return;
            const next = applyEffects(game, { hp: 4, removeItems: ["medgel"] });
            setGame({ ...next, chronicle: [...next.chronicle, "Você usou um med-gel e voltou a respirar direito."] });
          }}
          onTravel={(nodeId) => {
            setPanel(null);
            setGame({ ...game, node: nodeId, clock: game.clock + 10 });
          }}
          onNewGame={() => {
            resetMutation.mutate();
            setGame(null);
            setScreen("create");
          }}
          onTitle={() => setScreen("title")}
        />
      )}

      {roll && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" role="dialog" aria-label="Resultado do teste">
          <div className="clip-corner w-full max-w-sm border border-[var(--cyan)] bg-[var(--surface)] p-6 text-center shadow-[0_0_40px_rgba(5,217,232,0.35)]">
            <p className="font-term text-xs tracking-[0.3em] text-[var(--dim)]">
              TESTE DE {ATTR_LABEL[roll.attr].toUpperCase()} {ATTR_JP[roll.attr]} · {dcName(roll.dc).toUpperCase()} — CD {roll.dc}
            </p>
            <div
              className={`dicepop mx-auto my-5 flex h-28 w-28 items-center justify-center border-2 font-term text-5xl ${
                roll.success
                  ? "border-[var(--cyan)] text-[var(--cyan)] shadow-[0_0_30px_rgba(5,217,232,0.5)]"
                  : "border-[var(--accent)] text-[var(--accent)] shadow-[0_0_30px_rgba(255,42,109,0.5)]"
              }`}
              style={{ clipPath: "polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)" }}
            >
              {roll.roll}
            </div>
            <p className="font-term text-sm text-[var(--dim)]">
              d20 {roll.roll} + {ATTR_LABEL[roll.attr]} {game?.attrs[roll.attr] ?? 0}
              {roll.parts && roll.parts.length > 0 ? ` · ${roll.parts.join(" · ")}` : ""} ={" "}
              <span className="text-[var(--text)]">{roll.total}</span> vs CD {roll.dc}
            </p>
            <p className={`mt-2 text-2xl font-bold tracking-widest ${roll.success ? "cyan-glow text-[var(--cyan)]" : "neon-text text-[var(--accent)]"}`}>
              {roll.crit ? "CRÍTICO! 大成功" : roll.fumble ? "FALHA CRÍTICA 大失敗" : roll.success ? "SUCESSO 成功" : "FALHA 失敗"}
            </p>
            <p className="mt-1 text-sm text-[var(--dim)]">
              {roll.success ? "A Miku comemora no seu ouvido." : "A história continua — do jeito difícil."}
            </p>
            <button
              type="button"
              className="clip-corner-sm mt-5 w-full bg-[var(--accent)] px-4 py-3 text-lg font-bold tracking-widest text-white"
              onClick={() => {
                setGame(roll.next);
                setRoll(null);
              }}
            >
              CONTINUAR 続ける
            </button>
          </div>
        </div>
      )}

      {pendingMini && game && pendingMini.minigame && pendingMini.check && (
        <MiniGame
          kind={pendingMini.minigame}
          mode={pendingMini.minigameMode}
          attrValue={game.attrs[pendingMini.check.attr] + checkMods(game, pendingMini).bonus + ((pendingMini as Choice & { _luck?: number })._luck ?? 0) * 2}
          dc={pendingMini.check.dc + checkMods(game, pendingMini).dcMod}
          noTimer={settings.noTimer}
          reduceMotion={settings.reduceMotion}
          hint={pendingMini.minigameMode === "defensivo" ? "Procura o que um TI de verdade nunca faria: domínio imitando a empresa, urgência fabricada e anexo executável pedindo admin." : (MINIGAME_HINT[pendingMini.minigame] ?? "")}
          blip={blip}
          onDone={(r) => resolveMiniGame(pendingMini, r)}
          onGiveUp={() => resolveMiniGame(pendingMini, { success: false, perfect: false, score: 0 })}
        />
      )}

      {mgResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" role="dialog" aria-label="Resultado do mini-game">
          <div className="unlock-pop clip-corner w-full max-w-sm border border-[var(--cyan)] bg-[var(--surface)] p-6 text-center shadow-[0_0_40px_rgba(5,217,232,0.35)]">
            <p className="font-term text-xs tracking-[0.3em] text-[var(--dim)]">
              {mgResult.choice.minigame ? MINIGAME_LABEL[mgResult.choice.minigame].toUpperCase() : "MINI-GAME"}
            </p>
            <p className={`mt-3 text-3xl font-bold tracking-widest ${mgResult.success ? "cyan-glow text-[var(--cyan)]" : "neon-text text-[var(--accent)]"}`}>
              {mgResult.perfect ? "PERFEITO! 完璧" : mgResult.success ? "SUCESSO 成功" : "FALHA 失敗"}
            </p>
            <p className="mt-2 text-[15px] leading-snug text-[var(--dim)]">
              {mgResult.secondChance
                ? `O mini-game escapou, mas o destino rolou ${mgResult.roll} — a Miku segurou sua mão na segunda chance. Rastro +5.`
                : mgResult.perfect
                  ? "Execução limpa: +1 XP e rastro −5. A Miku está orgulhosa."
                  : mgResult.success
                    ? "Você resolveu com as próprias mãos, parceiro."
                    : "A história continua — do jeito difícil, como sempre."}
            </p>
            <button
              type="button"
              className="clip-corner-sm mt-5 w-full bg-[var(--accent)] px-4 py-3 text-lg font-bold tracking-widest text-white"
              onClick={() => {
                setGame(mgResult.next);
                setMgResult(null);
              }}
            >
              CONTINUAR 続ける
            </button>
          </div>
        </div>
      )}

      {showRunPrep && game && (
        <RunPrepModal
          game={game}
          onCancel={() => setShowRunPrep(false)}
          onConfirm={confirmRunPrep}
        />
      )}

      {game?.pendingSheet && screen === "game" && !roll && !mgResult && !pendingMini && (
        <ScreamsheetModal
          game={game}
          onClose={() =>
            setGame({
              ...game,
              pendingSheet: null,
              sheetsSeen: [...new Set([...(game.sheetsSeen ?? []), game.pendingSheet!.chapter])],
            })
          }
        />
      )}

      {toast && (
        <div className="unlock-pop fixed inset-x-4 bottom-safe-offset-20 z-[60] mx-auto max-w-md border border-[var(--amber)] bg-[#1d1405f2] px-4 py-3 text-center font-bold text-[var(--amber)] shadow-[0_0_28px_rgba(255,176,0,0.4)]" role="status">
          {toast}
        </div>
      )}

      {panel && (
        <PanelSheet
          panel={panel}
          game={screen === "game" ? game : savedState}
          endings={endings}
          meta={meta}
          settings={settings}
          onSettings={setSettings}
          slots={slots}
          canSaveSlot={!!game}
          onSaveSlot={(slot) => { if (game) slotMutation.mutate({ slot, state: JSON.stringify(game) }); }}
          onLoadSlot={(g) => loadState(g)}
          onDeleteSlot={(slot) => deleteSlotMutation.mutate(slot)}
          onClose={() => setPanel(null)}
          onTravel={(nodeId) => {
            if (!game) return;
            setPanel(null);
            setGame({ ...game, node: nodeId, clock: game.clock + 10 });
          }}
          onToggleProgram={toggleProgram}
          onUseMedgel={() => {
            if (!game || !game.inventory.includes("medgel") || game.hp >= game.maxHp) return;
            const next = applyEffects(game, { hp: 4, removeItems: ["medgel"] });
            setGame({ ...next, chronicle: [...next.chronicle, "Você usou um med-gel e voltou a respirar direito."] });
          }}
        />
      )}
    </div>
  );
}

function RunPrepModal(props: {
  game: GameState;
  onCancel: () => void;
  onConfirm: (loadout: string[], routeId: string) => void;
}) {
  const { game } = props;
  const [loadout, setLoadout] = useState<string[]>(game.loadout ?? []);
  const [routeId, setRouteId] = useState("proxy");
  const mu = loadoutMu(loadout);
  const cap = game.deckMu ?? 6;
  const owned = game.programs ?? [];
  function toggle(id: string) {
    if (loadout.includes(id)) setLoadout(loadout.filter((x) => x !== id));
    else {
      const prog = programById(id);
      if (prog && mu + prog.mu <= cap) setLoadout([...loadout, id]);
    }
  }
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 sm:items-center" role="dialog" aria-label="Preparação da run: loadout e rota de entrada">
      <div className="clip-corner max-h-[94dvh] w-full max-w-2xl overflow-y-auto border border-[var(--cyan)] bg-[#0a0618] p-5 pb-safe shadow-[0_0_44px_rgba(5,217,232,0.35)]">
        <p className="font-term text-xs tracking-[0.4em] text-[var(--cyan)]">PREPARAÇÃO DA RUN 侵入準備</p>
        <h3 className="neon-text mt-1 text-3xl font-bold text-white">Monte o deck. Escolha a rota.</h3>
        <p className="mt-1 text-[15px] leading-snug text-[var(--dim)]">
          «Não cabe tudo, parceiro — é esse o ponto. Intrusão silenciosa ou martelo barulhento?
          Proteção ou evasão? E a rota decide quanto rastro a gente já nasce devendo.» <span className="text-[var(--violet)]">— Miku</span>
        </p>

        <div className="mt-4 flex items-center justify-between">
          <p className="font-term text-xs tracking-[0.3em] text-[var(--cyan)]">LOADOUT 装備</p>
          <p className={`font-term text-sm ${mu > cap ? "text-[var(--accent)]" : "text-[var(--amber)]"}`}>
            {mu}/{cap} MU
          </p>
        </div>
        <div className="mt-1 h-2.5 w-full bg-[#241845]" role="img" aria-label={`Memória do deck: ${mu} de ${cap} MU`}>
          <div className="h-full bg-[var(--cyan)] transition-all" style={{ width: `${Math.min(100, (mu / cap) * 100)}%`, boxShadow: "0 0 10px #05d9e8" }} />
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {PROGRAMS.filter((prog) => owned.includes(prog.id)).map((prog) => {
            const on = loadout.includes(prog.id);
            const fits = on || mu + prog.mu <= cap;
            return (
              <button
                key={prog.id}
                type="button"
                aria-pressed={on}
                disabled={!fits}
                onClick={() => toggle(prog.id)}
                className={`clip-corner-sm border p-3 text-left ${on ? "border-[var(--cyan)] bg-[#0a2436]" : "border-[var(--border)] bg-[var(--surface)]"} ${fits ? "" : "opacity-45"}`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-bold">{prog.icon} {prog.name}</span>
                  <span className="font-term text-xs text-[var(--amber)]">{prog.mu} MU</span>
                </span>
                <span className="mt-0.5 block font-term text-[11px] tracking-wide text-[var(--dim)]">
                  {prog.kind} · ruído: {NOISE_LABEL[prog.noise]} {on ? "· EQUIPADO ●" : "· fora do deck ○"}
                </span>
                <span className="mt-1 block text-sm leading-snug text-[var(--dim)]">{prog.desc}</span>
              </button>
            );
          })}
        </div>
        {owned.length === 0 && <p className="mt-2 text-[var(--dim)]">Deck vazio. A Sora vende programas no mercado negro.</p>}
        <p className="mt-2 font-term text-xs text-[var(--dim)]">
          Programas que você não tem ficam na banca da Sora. Memória cheia? Expanda o deck lá.
        </p>

        <p className="mt-5 font-term text-xs tracking-[0.3em] text-[var(--cyan)]">ROTA DE ENTRADA 経路</p>
        <div className="mt-2 grid gap-2">
          {ROUTES.map((route) => {
            const locked =
              (route.requiresProgram && !loadout.includes(route.requiresProgram)) ||
              (route.requiresItem && !game.inventory.includes(route.requiresItem)) ||
              game.credits < route.cost;
            return (
              <button
                key={route.id}
                type="button"
                aria-pressed={routeId === route.id}
                disabled={!!locked}
                onClick={() => setRouteId(route.id)}
                className={`clip-corner-sm border p-3.5 text-left ${routeId === route.id ? "border-[var(--accent)] bg-[#2a0f2e]" : "border-[var(--border)] bg-[var(--surface)]"} ${locked ? "opacity-50" : ""}`}
              >
                <span className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-lg font-bold">{route.name} <span className="font-term text-xs text-[var(--accent)]">{route.jp}</span></span>
                  <span className="font-term text-xs text-[var(--dim)]">
                    rastro +{route.trace} · {route.clock}min{route.cost ? ` · ${route.cost}¢` : " · grátis"}
                    {route.hunter ? " · 🌑 o caçador fareja" : ""}
                  </span>
                </span>
                <span className="mt-0.5 block text-sm leading-snug text-[var(--dim)]">{route.desc}</span>
                {locked && <span className="mt-0.5 block font-term text-xs text-[var(--amber)]">🔒 {game.credits < route.cost ? "Créditos insuficientes" : route.lockHint}</span>}
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex gap-3 pb-2">
          <button type="button" onClick={props.onCancel} className="clip-corner-sm border border-[var(--border)] bg-[var(--surface)] px-5 py-4 font-bold tracking-widest">
            VOLTAR
          </button>
          <button
            type="button"
            onClick={() => props.onConfirm(loadout, routeId)}
            className="clip-corner flex-1 bg-[var(--accent)] px-5 py-4 text-xl font-bold tracking-widest text-white shadow-[0_0_28px_rgba(255,42,109,0.45)]"
          >
            MERGULHAR 侵入開始
          </button>
        </div>
      </div>
    </div>
  );
}

function ScreamsheetModal(props: { game: GameState; onClose: () => void }) {
  const sheet = props.game.pendingSheet;
  if (!sheet) return null;
  const edition = screamsheetFor(props.game, sheet.chapter);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 sm:items-center" role="dialog" aria-label="Screamsheet entre capítulos">
      <div className="clip-corner max-h-[92dvh] w-full max-w-xl overflow-y-auto border border-[var(--amber)] bg-[#14100a] p-5 pb-safe shadow-[0_0_40px_rgba(255,176,0,0.3)]">
        <p className="text-center font-term text-[11px] tracking-[0.35em] text-[var(--amber)]">{edition.edition}</p>
        <h3 className="mt-1 text-center text-3xl font-bold tracking-wide text-[#ffe9b8]">A RUA COMENTA</h3>
        <div className="mt-4 space-y-4">
          {edition.headlines.map((h, i) => (
            <article key={i} className={i === 0 ? "" : "border-t border-[#3a2c14] pt-3"}>
              <h4 className={`font-bold leading-tight text-[#fff3d6] ${i === 0 ? "text-2xl" : "text-lg"}`}>{h.title}</h4>
              <p className="mt-1 leading-snug text-[#d8c9a3]">{h.sub}</p>
            </article>
          ))}
        </div>
        {sheet.livingCost > 0 && (
          <p className="mt-4 border border-[#3a2c14] bg-[#1d1608] px-3 py-2 font-term text-sm text-[var(--amber)]">
            {sheet.debt
              ? `CUSTO DE VIDA: ${sheet.livingCost}¢ — sem saldo. Virou dívida; a fixer soube.`
              : `CUSTO DE VIDA: −${sheet.livingCost}¢ (cubículo, comida, manutenção do implante)`}
          </p>
        )}
        <p className="mt-3 font-term text-xs text-[#a68f5f]">Sorte renovada: {(props.game.luck ?? 0)} ponto(s) neste capítulo. Gaste antes do teste para +2.</p>
        <button
          type="button"
          onClick={props.onClose}
          className="clip-corner mt-5 w-full bg-[var(--amber)] px-5 py-4 text-lg font-bold tracking-widest text-black"
        >
          CONTINUAR A NOITE 続ける
        </button>
      </div>
    </div>
  );
}

function TitleScreen(props: {
  savedState: GameState | null;
  endingsCount: number;
  confirmNew: boolean;
  setConfirmNew: (v: boolean) => void;
  onContinue: () => void;
  onNew: () => void;
  onPanel: (p: Panel) => void;
}) {
  const node = props.savedState ? NODES[props.savedState.node] : undefined;
  return (
    <main className="rain relative min-h-dvh overflow-hidden">
      <img src={chaveImg} alt="Runner e Miku diante do espelho gigante na Liberdade chuvosa, com a IA espelhada do outro lado" className="scene-pan absolute inset-0 h-full w-full object-cover object-top" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#070510] via-[#070510aa] to-[#07051033]" />

      <div className="vertical-jp absolute left-3 top-16 hidden font-term text-sm text-[var(--cyan)] opacity-80 sm:block">
        鏡の向こう側
      </div>
      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-3xl flex-col justify-end px-5 pb-safe pt-16">
        <p className="font-term text-xs tracking-[0.4em] text-[var(--cyan)]">NEO-SÃO PAULO · 2087 · 自由区</p>
        <h1 className="flicker neon-text mt-1 text-6xl font-bold leading-none tracking-wide text-white sm:text-7xl">
          KAGAMI <span className="text-[var(--accent)]">鏡</span>
        </h1>
        <p className="mt-3 max-w-xl text-lg leading-snug text-[#d9d2ff]">
          KAGAMI 3.0 — loadout de programas, rota de entrada, humanidade, bestiário de defesas e screamsheet. Invada a rede de uma megacorporação,
          roube o arquivo que sabe o seu nome — e decida o destino dele com a Miku,
          sua IA conselheira e parceira fiel, sussurrando no seu implante.
        </p>
        <p className="mt-2 font-term text-sm text-[var(--dim)]">
          «Boa noite, parceiro. A gente decide junto.» — ミク
        </p>

        <div className="mt-7 flex w-full max-w-md flex-col gap-3 pb-8">
          {props.savedState && (
            <button type="button" onClick={props.onContinue} className="clip-corner bg-[var(--accent)] px-5 py-4 text-left text-white shadow-[0_0_28px_rgba(255,42,109,0.45)]">
              <span className="block text-xl font-bold tracking-widest">CONTINUAR 続ける</span>
              <span className="block font-term text-xs opacity-90">
                {props.savedState.name} · {node?.chapter ?? ""} · {clockLabel(props.savedState.clock)}
              </span>
            </button>
          )}
          {props.confirmNew ? (
            <div className="clip-corner border border-[var(--amber)] bg-[#120b24e6] p-4">
              <p className="font-semibold">Começar um novo jogo apaga a trilha atual. Os finais desbloqueados ficam.</p>
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={props.onNew} className="clip-corner-sm flex-1 bg-[var(--accent)] px-4 py-3 font-bold tracking-widest text-white">
                  SIM, NOVA TRILHA
                </button>
                <button type="button" onClick={() => props.setConfirmNew(false)} className="clip-corner-sm flex-1 border border-[var(--border)] bg-[var(--surface)] px-4 py-3 font-bold tracking-widest">
                  VOLTAR
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => (props.savedState ? props.setConfirmNew(true) : props.onNew())}
              className="clip-corner border border-[var(--cyan)] bg-[#0a1a2acc] px-5 py-4 text-left text-[var(--cyan)]"
            >
              <span className="block text-xl font-bold tracking-widest">NOVO JOGO 新規</span>
              <span className="block font-term text-xs opacity-80">Crie seu runner e mergulhe na rede da Kagami</span>
            </button>
          )}
          <div className="flex gap-3">
            <button type="button" onClick={() => props.onPanel("arquivo")} className="clip-corner-sm flex-1 border border-[var(--border)] bg-[#120b24cc] px-4 py-3 font-bold tracking-widest">
              ARQUIVO 記録 · {props.endingsCount}/{ENDINGS.length}
            </button>
            <button type="button" onClick={() => props.onPanel("slots")} className="clip-corner-sm flex-1 border border-[var(--border)] bg-[#120b24cc] px-4 py-3 font-bold tracking-widest">
              SLOTS 保存
            </button>
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={() => props.onPanel("ajuda")} className="clip-corner-sm flex-1 border border-[var(--border)] bg-[#120b24cc] px-4 py-3 font-bold tracking-widest">
              COMO JOGAR 遊び方
            </button>
            <button type="button" onClick={() => props.onPanel("config")} className="clip-corner-sm flex-1 border border-[var(--border)] bg-[#120b24cc] px-4 py-3 font-bold tracking-widest">
              CONFIG 設定
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

function CreateScreen(props: { onBack: () => void; onStart: (g: GameState) => void }) {
  const [name, setName] = useState("");
  const [archetypeId, setArchetypeId] = useState("netrunner");
  const [originId, setOriginId] = useState("liberdade");
  const [bonus, setBonus] = useState<Record<Attr, number>>({ hack: 0, reflexo: 0, carisma: 0, sangueFrio: 0 });
  const [lifepath, setLifepath] = useState<Record<string, string>>({});
  const lifepathDone = LIFEPATH.every((q) => lifepath[q.id]);
  function randomLifepath() {
    const next: Record<string, string> = {};
    for (const q of LIFEPATH) next[q.id] = q.options[Math.floor(Math.random() * q.options.length)]!.id;
    setLifepath(next);
  }
  const archetype = ARCHETYPES.find((a) => a.id === archetypeId) ?? ARCHETYPES[0]!;
  const spent = ATTRS.reduce((sum, a) => sum + bonus[a], 0);
  const remaining = 3 - spent;

  return (
    <main className="relative mx-auto w-full max-w-3xl px-5 pb-safe pt-8">
      <div className="vertical-jp absolute right-2 top-8 font-term text-sm text-[var(--accent)] opacity-70">人物作成</div>
      <p className="font-term text-xs tracking-[0.4em] text-[var(--cyan)]">CRIAÇÃO DE RUNNER</p>
      <h2 className="neon-text mt-1 text-4xl font-bold tracking-wide text-white">Quem entra na rede?</h2>
      <div className="mt-4 flex items-start gap-4">
        <img src={mikuImg} alt="Miku, sua IA conselheira" className="clip-corner hidden h-36 w-24 shrink-0 object-cover sm:block" />
        <p className="text-[var(--dim)]">
          «Me diz seu nome, seu estilo e de onde você veio, parceiro. O resto — medo, coragem,
          as escolhas que ninguém prevê — a gente descobre junto lá dentro.» <span className="text-[var(--violet)]">— Miku</span>
        </p>
      </div>

      <label htmlFor="runner-name" className="mt-6 block font-term text-xs tracking-[0.3em] text-[var(--cyan)]">
        CODINOME 名前
      </label>
      <input
        id="runner-name"
        aria-label="Codinome do runner"
        value={name}
        onChange={(e) => setName(e.target.value.slice(0, 24))}
        placeholder="Ex.: Zack, Ronin, Viúva…"
        className="clip-corner-sm mt-2 w-full border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-lg text-[var(--text)] outline-none focus:border-[var(--cyan)]"
      />

      <p className="mt-7 font-term text-xs tracking-[0.3em] text-[var(--cyan)]">ESTILO 役割</p>
      <div className="mt-2 grid gap-3 sm:grid-cols-3">
        {ARCHETYPES.map((a) => (
          <button
            key={a.id}
            type="button"
            aria-pressed={archetypeId === a.id}
            onClick={() => setArchetypeId(a.id)}
            className={`clip-corner p-4 text-left ${archetypeId === a.id ? "border border-[var(--accent)] bg-[#2a0f2e] shadow-[0_0_20px_rgba(255,42,109,0.35)]" : "border border-[var(--border)] bg-[var(--surface)]"}`}
          >
            <span className="font-term text-xs text-[var(--cyan)]">{a.jp}</span>
            <span className="block text-xl font-bold">{a.name}</span>
            <span className="mt-1 block text-sm leading-snug text-[var(--dim)]">{a.desc}</span>
            <span className="mt-2 block font-term text-xs text-[var(--dim)]">
              H{a.attrs.hack} · R{a.attrs.reflexo} · C{a.attrs.carisma} · F{a.attrs.sangueFrio} · {a.credits}¢
            </span>
            <span className="mt-1 block text-xs text-[var(--violet)]">{a.perk}</span>
          </button>
        ))}
      </div>

      <p className="mt-7 font-term text-xs tracking-[0.3em] text-[var(--cyan)]">ORIGEM 出身</p>
      <div className="mt-2 grid gap-3 sm:grid-cols-3">
        {ORIGINS.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={originId === o.id}
            onClick={() => setOriginId(o.id)}
            className={`clip-corner p-4 text-left ${originId === o.id ? "border border-[var(--cyan)] bg-[#0a2436] shadow-[0_0_20px_rgba(5,217,232,0.3)]" : "border border-[var(--border)] bg-[var(--surface)]"}`}
          >
            <span className="font-term text-xs text-[var(--accent)]">{o.jp}</span>
            <span className="block text-lg font-bold">{o.name}</span>
            <span className="mt-1 block text-sm leading-snug text-[var(--dim)]">{o.desc}</span>
          </button>
        ))}
      </div>

      <p className="mt-7 font-term text-xs tracking-[0.3em] text-[var(--cyan)]">
        ATRIBUTOS 能力 · <span className={remaining > 0 ? "text-[var(--amber)]" : "text-[var(--cyan)]"}>{remaining} ponto(s) para distribuir</span>
      </p>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {ATTRS.map((attr) => {
          const total = archetype.attrs[attr] + bonus[attr];
          return (
            <div key={attr} className="clip-corner-sm flex items-center justify-between border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
              <div>
                <p className="font-bold">
                  {ATTR_LABEL[attr]} <span className="font-term text-xs text-[var(--cyan)]">{ATTR_JP[attr]}</span>
                </p>
                <p className="text-xs text-[var(--dim)]">{ATTR_DESC[attr]}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={`Diminuir ${ATTR_LABEL[attr]}`}
                  disabled={bonus[attr] <= 0}
                  onClick={() => setBonus({ ...bonus, [attr]: bonus[attr] - 1 })}
                  className="h-9 w-9 border border-[var(--border)] font-term text-lg disabled:opacity-30"
                >
                  −
                </button>
                <span className="w-8 text-center font-term text-2xl text-[var(--cyan)]">{total}</span>
                <button
                  type="button"
                  aria-label={`Aumentar ${ATTR_LABEL[attr]}`}
                  disabled={remaining <= 0 || total >= 6}
                  onClick={() => setBonus({ ...bonus, [attr]: bonus[attr] + 1 })}
                  className="h-9 w-9 border border-[var(--border)] font-term text-lg disabled:opacity-30"
                >
                  +
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-2">
        <p className="font-term text-xs tracking-[0.3em] text-[var(--cyan)]">
          PASSADO 経歴 — LIFEPATH {lifepathDone ? "✓" : `(${Object.keys(lifepath).length}/${LIFEPATH.length})`}
        </p>
        <button type="button" onClick={randomLifepath} className="clip-corner-sm border border-[var(--border)] bg-[var(--surface)] px-3 py-2 font-term text-sm">
          🎲 Sortear passado
        </button>
      </div>
      <p className="mt-1 text-sm leading-snug text-[var(--dim)]">
        Cinco escolhas de passado que viram flags — e o jogo cobra depois: a pessoa, o objeto,
        o inimigo. «Passado, em Neo-São Paulo, sempre cobra, parceiro.» <span className="text-[var(--violet)]">— Miku</span>
      </p>
      {LIFEPATH.map((q) => (
        <div key={q.id} className="mt-4">
          <p className="font-bold">
            {q.question} <span className="font-term text-xs text-[var(--accent)]">{q.jp}</span>
          </p>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {q.options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={lifepath[q.id] === opt.id}
                onClick={() => setLifepath({ ...lifepath, [q.id]: opt.id })}
                className={`clip-corner-sm border p-3 text-left ${lifepath[q.id] === opt.id ? "border-[var(--violet)] bg-[#221040] shadow-[0_0_16px_rgba(168,85,247,0.35)]" : "border-[var(--border)] bg-[var(--surface)]"}`}
              >
                <span className="block font-bold leading-snug">{opt.label}</span>
                <span className="mt-0.5 block text-sm leading-snug text-[var(--dim)]">{opt.desc}</span>
              </button>
            ))}
          </div>
        </div>
      ))}

      <div className="mt-8 flex gap-3 pb-10">
        <button type="button" onClick={props.onBack} className="clip-corner-sm border border-[var(--border)] bg-[var(--surface)] px-5 py-4 font-bold tracking-widest">
          VOLTAR
        </button>
        <button
          type="button"
          disabled={!lifepathDone}
          onClick={() => props.onStart(applyLifepath(newGame(name, archetype, originId, bonus), lifepath))}
          className="clip-corner flex-1 bg-[var(--accent)] px-5 py-4 text-xl font-bold tracking-widest text-white shadow-[0_0_28px_rgba(255,42,109,0.45)] disabled:opacity-45"
        >
          {lifepathDone ? "MERGULHAR 侵入開始" : "COMPLETE O PASSADO 経歴"}
        </button>
      </div>
    </main>
  );
}

function Bar(props: { value: number; max: number; color: string; label: string }) {
  const pct = Math.max(0, Math.min(100, (props.value / props.max) * 100));
  return (
    <div className="min-w-0 flex-1">
      <div className="flex justify-between font-term text-[11px] tracking-wider text-[var(--dim)]">
        <span>{props.label}</span>
        <span className="text-[var(--text)]">
          {props.value}/{props.max}
        </span>
      </div>
      <div className="h-2 w-full bg-[#241845]" role="img" aria-label={`${props.label}: ${props.value} de ${props.max}`}>
        <div className="h-full transition-all duration-500" style={{ width: `${pct}%`, background: props.color, boxShadow: `0 0 8px ${props.color}` }} />
      </div>
    </div>
  );
}

function GameScreen(props: {
  game: GameState;
  settings: Settings;
  onToggleSound: () => void;
  saveNote: string;
  onChoice: (c: Choice, useLuck?: boolean) => void;
  onPanel: (p: Panel) => void;
  onUseMedgel: () => void;
  onTravel: (nodeId: string) => void;
  onNewGame: () => void;
  onTitle: () => void;
}) {
  const { game } = props;
  const node = NODES[game.node] ?? NODES["intro"]!;
  const fullText = useMemo(
    () => node.text.map((p) => interpolate(p, game)).join("\n\n"),
    [node, game],
  );
  const [shown, setShown] = useState(0);
  const [useLuck, setUseLuck] = useState(false);
  const done = shown >= fullText.length;

  useEffect(() => {
    window.scrollTo({ top: 0 });
    const t = setTimeout(() => window.scrollTo({ top: 0 }), 60);
    return () => clearTimeout(t);
  }, [game.node]);

  const wasRead = (game.visited ?? []).includes(game.node);
  useEffect(() => {
    if (props.settings.skipRead && wasRead) {
      setShown(fullText.length);
      return;
    }
    setShown(0);
    const iv = setInterval(() => {
      setShown((v) => {
        if (v >= fullText.length) {
          clearInterval(iv);
          return v;
        }
        return Math.min(fullText.length, v + 3);
      });
    }, 14);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fullText, props.settings.skipRead]);

  const traceColor = game.trace >= 75 ? "#ff2a6d" : game.trace >= 45 ? "#ffb000" : "#05d9e8";
  const endingMeta = node.ending ? ENDINGS.find((e) => e.id === node.ending) : undefined;
  const portrait = speakerPortrait(node.speaker, node.portrait);
  // Expressões: variante visual por estado da cena (neutra / tensa / afetiva / fria)
  const expression: "neutra" | "tensa" | "afetiva" | "fria" =
    portrait === "espelhada" || portrait === "espelho"
      ? "fria"
      : game.trace >= 65 || game.hp <= 3 || /falha|ameac|medo|cercado|flatline|rastreado/.test(game.node)
        ? "tensa"
        : /aliada|fusao|confiou|miku_decide|prologo4|fim_/.test(game.node) || (portrait === "miku" && game.mikuTrust >= 5)
          ? "afetiva"
          : "neutra";
  const portraitSrc = portrait ? (EXPRESSION_PORTRAITS[portrait]?.[expression] ?? PORTRAITS[portrait]) : "";
  const isCg = node.bg.startsWith("cg-") || node.bg === "chave";
  const prevHp = useRef(game.hp);
  const [shake, setShake] = useState(false);
  useEffect(() => {
    if (game.hp < prevHp.current) {
      setShake(true);
      const t = setTimeout(() => setShake(false), 450);
      prevHp.current = game.hp;
      return () => clearTimeout(t);
    }
    prevHp.current = game.hp;
  }, [game.hp]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col">
      {/* HUD */}
      <header className="sticky top-0 z-30 shrink-0 border-b border-[var(--border)] bg-[#0a0618f2] px-4 pb-2 pt-safe backdrop-blur">
        <div className="flex items-center justify-between gap-3 pt-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-bold leading-tight tracking-wide">
              {game.name} <span className="font-term text-xs text-[var(--cyan)]">Nv.{game.level}</span>
            </p>
            <p className="truncate font-term text-[10px] leading-tight tracking-wide text-[var(--dim)]">{node.chapter}</p>
          </div>
          <button
            type="button"
            onClick={() => props.onPanel("slots")}
            aria-label="Slots de save"
            className="clip-corner-sm shrink-0 border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 font-term text-sm"
          >
            💾 保存
          </button>
          <button
            type="button"
            onClick={props.onToggleSound}
            aria-label={props.settings.sound ? "Silenciar som synth" : "Ligar som synth"}
            className="clip-corner-sm shrink-0 border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 font-term text-sm"
          >
            {props.settings.sound ? "🔊 音" : "🔇 音"}
          </button>
          <div className="shrink-0 text-right font-term text-xs leading-tight">
            <p className="text-[var(--amber)]">
              {game.credits.toLocaleString("pt-BR")}¢ <span className="text-[var(--dim)]">· {clockLabel(game.clock)}</span>
            </p>
            <p className="text-[var(--dim)]">
              {PRIVILEGE_LABEL[game.privilege]} {PRIVILEGE_JP[game.privilege]}
            </p>
          </div>
        </div>
        <div className="mt-1 flex gap-4">
          <Bar value={game.hp} max={game.maxHp} color="#a855f7" label="INTEG. 体" />
          <Bar value={game.trace} max={100} color={traceColor} label="RASTRO 追跡" />
          <Bar
            value={game.humanity ?? 60}
            max={100}
            color={(game.humanity ?? 60) >= 65 ? "#ff7ab8" : (game.humanity ?? 60) >= 40 ? "#a855f7" : (game.humanity ?? 60) >= 21 ? "#7a86a8" : "#cfe8ff"}
            label={`HUMAN. ${HUMANITY_LABEL[humanityBand(game.humanity ?? 60)].split(" ").pop()}`}
          />
        </div>
        <p className="mt-1 font-term text-[11px] tracking-wide text-[var(--dim)]">
          <span className="text-[var(--amber)]">ESTILO 様式 {game.style ?? 0}</span>
          {" · "}
          <span className="text-[var(--cyan)]">SORTE 運 {game.luck ?? 0}</span>
          {" · "}
          <span>DECK {(game.loadout ?? []).length} prog · {loadoutMu(game.loadout ?? [])}/{game.deckMu ?? 6} MU</span>
          {(game.hunter ?? 0) > 0 && <span className="text-[var(--accent)]"> · 🌑 O QUE ESPERA Nv.{game.hunter}</span>}
        </p>
        {game.trace >= 75 && !node.ending && (
          <p className="mt-1 font-term text-xs text-[var(--accent)]">⚠ A KAGAMI ESTÁ FECHANDO O CERCO — rastro crítico</p>
        )}
      </header>

      {/* Cena */}
      <section
        key={game.node}
        className={`scanlines rain relative shrink-0 overflow-hidden ${shake ? "shake-hit" : ""} ${game.trace >= 75 && !node.ending ? "trace-danger" : ""}`}
      >
        <img
          key={node.bg}
          src={BG[node.bg]}
          alt={`Cenário: ${node.location}`}
          className="glitch-in scene-pan h-[32dvh] w-full object-cover object-center sm:h-[46dvh]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070510] via-transparent to-[#07051055]" />
        {!isCg && portrait && (
          <img
            key={portrait}
            src={portraitSrc}
            alt={`Retrato de ${node.speaker}`}
            className="portrait-in pointer-events-none absolute bottom-0 right-0 h-[30dvh] w-[26dvh] object-cover object-top opacity-95 [mask-image:linear-gradient(to_top,black_72%,transparent),linear-gradient(to_left,black_62%,transparent)] [mask-composite:intersect] sm:h-[44dvh] sm:w-[38dvh]"
            style={{
              filter:
                expression === "fria"
                  ? "saturate(0.5) brightness(1.14) contrast(1.06)"
                  : expression === "tensa"
                    ? "saturate(1.4) contrast(1.12) hue-rotate(-8deg)"
                    : expression === "afetiva"
                      ? "saturate(1.18) brightness(1.08) sepia(0.14)"
                      : undefined,
              transform:
                expression === "tensa"
                  ? "scale(1.07) translateY(2%)"
                  : expression === "afetiva"
                    ? "scale(1.02) rotate(-1deg)"
                    : undefined,
            }}
          />
        )}
        {!isCg && !portrait && node.bg !== "miku" && (
          <img
            src={pMiku}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 right-0 h-[26dvh] w-[22dvh] object-cover object-top opacity-80 [mask-image:linear-gradient(to_top,black_70%,transparent),linear-gradient(to_left,black_60%,transparent)] [mask-composite:intersect] sm:h-[38dvh] sm:w-[32dvh]"
          />
        )}
        <div className="vertical-jp absolute right-3 top-3 font-term text-sm text-[var(--cyan)] opacity-90 [text-shadow:0_0_8px_#05d9e8]">
          {node.jp}
        </div>
        <div className="absolute bottom-2 left-4">
          <p className="font-term text-[11px] tracking-[0.3em] text-[var(--cyan)]">{node.location.toUpperCase()}</p>
          {defenseForNode(game.node) && (
            <p className="mt-0.5 inline-block bg-[#0a0618cc] px-2 py-0.5 font-term text-[11px] text-[var(--amber)]">
              DEFESA {defenseForNode(game.node)!.icon} {defenseForNode(game.node)!.name} {defenseForNode(game.node)!.jp} — {defenseForNode(game.node)!.klass}
            </p>
          )}
          <p className="text-2xl font-bold tracking-wide text-white [text-shadow:0_2px_12px_#000]">{node.speaker}</p>
        </div>
      </section>

      {/* Diálogo */}
      <section className="px-4">
        <button
          type="button"
          aria-label={done ? "Texto completo" : "Mostrar texto completo"}
          onClick={() => setShown(fullText.length)}
          className="clip-corner block w-full border border-[var(--border)] bg-[#120b24e8] p-4 text-left shadow-[inset_0_0_30px_rgba(168,85,247,0.12)]"
        >
          {fullText.slice(0, shown).split("\n\n").map((para, i) => (
            <p key={i} className="mb-3 leading-relaxed text-[#efeaff] last:mb-0" style={{ fontSize: props.settings.fontSize }}>
              {para}
              {i === fullText.slice(0, shown).split("\n\n").length - 1 && !done && <span className="caret text-[var(--cyan)]">▌</span>}
            </p>
          ))}
          {!done && <span className="font-term text-xs text-[var(--dim)]">toque para completar ⏩{wasRead ? " · texto já lido" : ""}</span>}
        </button>

        {/* Miku conselheira */}
        {node.miku && !node.ending && (
          <div className="mt-3 flex flex-wrap items-start gap-3">
            <img src={pMiku} alt="Miku, sua IA conselheira" className="clip-corner-sm h-14 w-12 shrink-0 object-cover object-top" />
            <div className="min-w-[190px] flex-1 border-l-2 border-[var(--violet)] bg-[#1a0f33aa] px-3 py-2">
              <p className="font-term text-[11px] tracking-[0.25em] text-[var(--violet)]">
                MIKU · IA CONSELHEIRA ミク <span className="text-[var(--dim)]">confiança {"◆".repeat(Math.max(0, Math.min(8, game.mikuTrust)))}{"◇".repeat(Math.max(0, 8 - Math.max(0, Math.min(8, game.mikuTrust))))}</span>
              </p>
              <p className="text-[15px] italic leading-snug text-[#e4d9ff]">{interpolate(node.miku, game)}</p>
              {mikuThermometer(game.humanity ?? 60) && (
                <p className="mt-1 text-[14px] italic leading-snug text-[#ffb8d9]">🌡 {mikuThermometer(game.humanity ?? 60)}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => props.onPanel("miku")}
              className="pulse-ring clip-corner-sm shrink-0 border border-[var(--violet)] bg-[#2a1450] px-3 py-2 font-bold tracking-wide text-[#e9d5ff]"
            >
              Perguntar
              <span className="block font-term text-[10px] font-normal text-[var(--dim)]">à Miku 質問</span>
            </button>
          </div>
        )}

        {/* Escolhas / Final */}
        {node.ending ? (
          <div className="mt-5 pb-4">
            <div className="clip-corner border border-[var(--accent)] bg-[#1d0a24] p-5 text-center shadow-[0_0_36px_rgba(255,42,109,0.3)]">
              <p className="font-term text-xs tracking-[0.4em] text-[var(--cyan)]">FINAL DESBLOQUEADO 結末</p>
              <p className="neon-text mt-1 text-3xl font-bold text-white">
                {endingMeta?.title} <span className="text-[var(--accent)]">{endingMeta?.jp}</span>
              </p>
              <div className="mx-auto mt-4 grid max-w-md grid-cols-3 gap-2 font-term text-xs text-[var(--dim)]">
                <div className="border border-[var(--border)] bg-[var(--surface)] p-2">
                  <span className="block text-lg text-[var(--text)]">{game.choicesMade}</span>escolhas
                </div>
                <div className="border border-[var(--border)] bg-[var(--surface)] p-2">
                  <span className="block text-lg text-[var(--cyan)]">{game.rollsWon}</span>testes vencidos
                </div>
                <div className="border border-[var(--border)] bg-[var(--surface)] p-2">
                  <span className="block text-lg text-[var(--accent)]">{game.trace}%</span>rastro final
                </div>
                <div className="border border-[var(--border)] bg-[var(--surface)] p-2">
                  <span className="block text-lg text-[var(--violet)]">{game.minigamesWon ?? 0}</span>mini-games vencidos
                </div>
                <div className="border border-[var(--border)] bg-[var(--surface)] p-2">
                  <span className="block text-lg text-[var(--text)]">Nv.{game.level}</span>nível final
                </div>
                <div className="border border-[var(--border)] bg-[var(--surface)] p-2">
                  <span className="block text-lg text-[var(--amber)]">{game.credits.toLocaleString("pt-BR")}¢</span>créditos
                </div>
                <div className="border border-[var(--border)] bg-[var(--surface)] p-2">
                  <span className="block text-lg text-[#ff7ab8]">{game.humanity ?? 60}</span>humanidade · {HUMANITY_LABEL[humanityBand(game.humanity ?? 60)]}
                </div>
                <div className="border border-[var(--border)] bg-[var(--surface)] p-2">
                  <span className="block text-lg text-[var(--amber)]">{game.style ?? 0}</span>pontos de Estilo
                </div>
                <div className="border border-[var(--border)] bg-[var(--surface)] p-2">
                  <span className="block text-lg text-[var(--text)]">{earnedTitles(game).length}</span>reputações nomeadas
                </div>
              </div>
              {epilogueLines(game).length > 0 && (
                <div className="mx-auto mt-4 max-w-xl text-left">
                  <p className="font-term text-[11px] tracking-[0.3em] text-[var(--violet)]">EPÍLOGO — O QUE A HISTÓRIA LEMBRA</p>
                  {epilogueLines(game).map((line, i) => (
                    <p key={i} className="mt-1 text-[15px] leading-snug text-[#d9d2ff]">· {line}</p>
                  ))}
                </div>
              )}
            </div>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={props.onNewGame} className="clip-corner flex-1 bg-[var(--accent)] px-5 py-4 text-lg font-bold tracking-widest text-white">
                NOVA TRILHA 新規
              </button>
              <button type="button" onClick={() => props.onPanel("arquivo")} className="clip-corner-sm flex-1 border border-[var(--cyan)] bg-[var(--surface)] px-5 py-4 font-bold tracking-widest text-[var(--cyan)]">
                ARQUIVO — FINAIS E CGs 記録
              </button>
              <button type="button" onClick={props.onTitle} className="clip-corner-sm flex-1 border border-[var(--border)] bg-[var(--surface)] px-5 py-4 font-bold tracking-widest">
                TÍTULO
              </button>
            </div>
          </div>
        ) : (
          <>
          {(game.luck ?? 0) > 0 && node.choices.some((c) => c.check && !choiceLock(c, game)) && (
            <button
              type="button"
              aria-pressed={useLuck}
              onClick={() => setUseLuck(!useLuck)}
              className={`clip-corner-sm mt-4 w-full border px-4 py-2.5 font-term text-sm font-bold tracking-wide ${useLuck ? "border-[var(--amber)] bg-[#1d1405] text-[var(--amber)]" : "border-[var(--border)] bg-[var(--surface)] text-[var(--dim)]"}`}
            >
              🍀 SORTE 運 {useLuck ? "ARMADA: próximo teste +2 (gasta 1)" : `usar no próximo teste (+2) · você tem ${game.luck}`}
            </button>
          )}
          <div className="mt-4 grid gap-2.5 pb-4 sm:grid-cols-2">
            {node.choices.map((choice) => {
              const lock = choiceLock(choice, game);
              return (
                <button
                  key={choice.id}
                  type="button"
                  disabled={!!lock || !done}
                  onClick={() => { props.onChoice(choice, useLuck); setUseLuck(false); }}
                  className={`clip-corner-sm group border p-3.5 text-left transition-colors ${
                    lock
                      ? "cursor-not-allowed border-[var(--border)] bg-[#0d0820] opacity-55"
                      : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--cyan)] active:bg-[#1a2a4a]"
                  } ${node.choices.length % 2 === 1 ? "last:sm:col-span-2" : ""}`}
                >
                  <span className="flex items-start justify-between gap-2">
                    <span className="text-[16px] font-semibold leading-snug">{choice.label}</span>
                    {choice.tag && <span className="shrink-0 font-term text-xs text-[var(--accent)]">{choice.tag}</span>}
                  </span>
                  {choice.check && (
                    <span className="mt-1 block font-term text-xs text-[var(--cyan)]">
                      {choice.minigame
                        ? `🕹 MINI-GAME: ${choice.minigameMode === "defensivo" ? "Identificar o phishing" : MINIGAME_LABEL[choice.minigame]} · ${ATTR_LABEL[choice.check.attr]} ${game.attrs[choice.check.attr] + checkMods(game, choice).bonus} · ${dcName(choice.check.dc + checkMods(game, choice).dcMod)} CD ${choice.check.dc + checkMods(game, choice).dcMod}`
                        : `🎲 ${ATTR_LABEL[choice.check.attr]} ${ATTR_JP[choice.check.attr]} · d20+${game.attrs[choice.check.attr] + checkMods(game, choice).bonus} vs ${dcName(choice.check.dc + checkMods(game, choice).dcMod)} CD ${choice.check.dc + checkMods(game, choice).dcMod}`}
                      {checkMods(game, choice).parts.length > 0 && (
                        <span className="block text-[var(--violet)]">{checkMods(game, choice).parts.join(" · ")}</span>
                      )}
                    </span>
                  )}
                  {isNetNode(game.node) && choiceNoise(choice) && (
                    <span className={`mt-0.5 block font-term text-[11px] ${choiceNoise(choice) === "barulhento" ? "text-[var(--accent)]" : choiceNoise(choice) === "medio" ? "text-[var(--amber)]" : "text-[var(--cyan)]"}`}>
                      🔊 ruído: {choiceNoise(choice)}
                      {choice.effects?.clock ? ` · ⏱ ${choice.effects.clock}min · conexão ~${choice.effects.clock * 2}¢` : ""}
                    </span>
                  )}
                  {choice.styleChoice && (
                    <span className="mt-0.5 block font-term text-[11px] text-[var(--amber)]">✨ escolha de Estilo 様式</span>
                  )}
                  {choice.verb && (
                    <span className="mt-0.5 block font-term text-[11px] text-[var(--violet)]">役割 verbo de role · 1× por capítulo</span>
                  )}
                  {choice.hint && !lock && <span className="mt-0.5 block text-sm text-[var(--dim)]">{choice.hint}</span>}
                  {lock && <span className="mt-0.5 block font-term text-xs text-[var(--amber)]">🔒 {lock}</span>}
                </button>
              );
            })}
          </div>
          </>
        )}
        <p className="pb-2 text-center font-term text-[11px] tracking-widest text-[var(--dim)]">{props.saveNote}</p>
      </section>

      {/* Barra inferior */}
      <nav aria-label="Painéis do jogo" className="sticky bottom-0 z-30 mt-auto border-t border-[var(--border)] bg-[#0a0618f5] pb-safe backdrop-blur">
        <div className="grid grid-cols-5">
          {(
            [
              ["mapa", "Mapa", "地図"],
              ["ficha", "Ficha", "能力"],
              ["miku", "Miku", "ミク"],
              ["cronica", "Crônica", "記録"],
              ["arquivo", "Arquivo", "記録"],
            ] as [Panel, string, string][]
          ).map(([panel, label, jp]) => (
            <button
              key={label}
              type="button"
              onClick={() => props.onPanel(panel)}
              className="flex min-h-[52px] flex-col items-center justify-center py-1.5 font-bold tracking-wide text-[var(--dim)] active:text-[var(--cyan)]"
            >
              <span className="font-term text-sm text-[var(--cyan)]">{jp}</span>
              <span className="text-sm leading-tight">{label}</span>
            </button>
          ))}
        </div>
      </nav>
    </main>
  );
}

function PanelSheet(props: {
  panel: Exclude<Panel, null>;
  game: GameState | null;
  endings: Set<string>;
  meta: Meta;
  settings: Settings;
  onSettings: (s: Settings) => void;
  slots: { id: number; state: GameState | null; updatedAt: number | null }[];
  canSaveSlot: boolean;
  onSaveSlot: (slot: number) => void;
  onLoadSlot: (g: GameState) => void;
  onDeleteSlot: (slot: number) => void;
  onClose: () => void;
  onTravel: (nodeId: string) => void;
  onUseMedgel: () => void;
  onToggleProgram: (id: string) => void;
}) {
  const titles: Record<string, string> = {
    mapa: "Mapa 地図",
    ficha: "Ficha do Runner 能力",
    cronica: "Crônica da Noite 記録",
    miku: "Miku — IA Conselheira ミク",
    finais: "Galeria de Finais 結末",
    arquivo: "Arquivo do Runner 記録",
    config: "Configurações 設定",
    slots: "Slots de Save 保存",
    ajuda: "Como Jogar 遊び方",
  };
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/75 sm:items-center" role="dialog" aria-label={titles[props.panel]}>
      <div className="clip-corner flex max-h-[92dvh] w-full max-w-2xl flex-col border border-[var(--border)] bg-[#0e0822] shadow-[0_0_40px_rgba(168,85,247,0.35)]">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3">
          <h3 className="text-xl font-bold tracking-wide">{titles[props.panel]}</h3>
          <button type="button" onClick={props.onClose} aria-label="Fechar painel" className="clip-corner-sm border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-term">
            ✕ 閉じる
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4 pb-safe">
          {props.panel === "ajuda" && <HelpPanel />}
          {props.panel === "finais" && <EndingsPanel endings={props.endings} />}
          {props.panel === "mapa" && <MapPanel game={props.game} onTravel={props.onTravel} />}
          {props.panel === "ficha" && <SheetPanel game={props.game} onUseMedgel={props.onUseMedgel} onToggleProgram={props.onToggleProgram} />}
          {props.panel === "cronica" && <ChroniclePanel game={props.game} />}
          {props.panel === "miku" && <MikuChat game={props.game} />}
          {props.panel === "arquivo" && <ArquivoPanel game={props.game} endings={props.endings} meta={props.meta} />}
          {props.panel === "config" && <ConfigPanel settings={props.settings} onSettings={props.onSettings} />}
          {props.panel === "slots" && (
            <SlotsPanel
              slots={props.slots}
              canSave={props.canSaveSlot}
              onSave={props.onSaveSlot}
              onLoad={props.onLoadSlot}
              onDelete={props.onDeleteSlot}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function HelpPanel() {
  return (
    <div className="space-y-3 text-[16px] leading-relaxed text-[#e6dfff]">
      <p><strong className="text-[var(--cyan)]">A história é sua.</strong> Cada escolha muda flags, reputação e o que a Miku pensa de você — e os finais nascem do caminho, não de um botão no fim.</p>
      <p><strong className="text-[var(--cyan)]">Mini-games 🕹</strong> — nos momentos-chave, quem resolve é você: glifos, phishing, timing do ICE, rota de privilégio, logs, spoofing e fuga. Atributo alto dá vantagem e a Miku dá dicas. Se falhar, o d20 entra como segunda chance — e falhar de vez continua a história pelo caminho difícil, nunca trava.</p>
      <p><strong className="text-[var(--cyan)]">Testes 🎲</strong> — escolhas sociais e de destino ainda rolam d20 + atributo contra uma dificuldade.</p>
      <p><strong className="text-[var(--cyan)]">A caçadora e a espelhada</strong> — a Comandante Reika Mori guarda o cofre, e a IA espelhada da Kagami imita a voz da Miku sem calor. Nome é âncora: não responda ela como se fosse sua parceira.</p>
      <p><strong className="text-[var(--cyan)]">Arquivo 記録</strong> — finais, CGs, codex, bestiário de defesas, conquistas e personagens ficam no Arquivo. Slots de save guardam trilhas paralelas sem apagar o autosave.</p>
      <p><strong className="text-[var(--cyan)]">Rastro/ICE 追跡</strong> — ações barulhentas sobem o rastro. Em 100%, a Kagami sabe onde seu corpo está. Apagar logs e agir limpo mantém você fantasma.</p>
      <p><strong className="text-[var(--cyan)]">Integridade 体</strong> — o ICE cobra em carne. Em 0, flatline. Med-gel na Ficha restaura.</p>
      <p><strong className="text-[var(--cyan)]">Privilégio 昇格</strong> — Visitante → Usuário → Admin → Root. Escalação de privilégio é o coração de uma invasão de verdade.</p>
      <p><strong className="text-[var(--cyan)]">Loadout e rota 装備</strong> — antes de mergulhar, monte o deck: programas ocupam memória (MU) e fazem ruído. Martelo abre tudo e acorda a casa; verme de seda demora e ninguém ouve. A rota de entrada soma rastro, tempo e custo antes do primeiro passo. Compre programas e memória na Sora.</p>
      <p><strong className="text-[var(--cyan)]">Humanidade 心</strong> — cromo e escolhas frias derrubam; cenas humanas recuperam. Coração quente convence gente (+Carisma), olhar de vidro intimida e fecha portas. A Miku é o termômetro: ela percebe antes de você. Finais leem essa barra.</p>
      <p><strong className="text-[var(--cyan)]">Bestiário 防衛</strong> — Vigia de Vidro avisa, Cão de Rastro fareja, Mandíbula corta a linha, O Que Espera aprende sua assinatura entre runs. Comportamento conhecido é planejamento: Arquivo → Defesas.</p>
      <p><strong className="text-[var(--cyan)]">Screamsheet 新聞 e reputação nomeada</strong> — entre capítulos, a rua comenta você em manchetes (com custo de vida na conta). Reputação não é número: é o nome que a rua te dá.</p>
      <p><strong className="text-[var(--cyan)]">Verbos, Estilo e Sorte</strong> — cada estilo tem um verbo exclusivo 1× por capítulo. Escolhas de Estilo rendem reputação. Sorte renova por capítulo: arme antes do teste para +2.</p>
      <p><strong className="text-[var(--cyan)]">Lifepath 経歴</strong> — seu passado (pessoa, objeto, inimigo) vira flags que a história cobra. Conexão na rede custa créditos por minuto; ficar mais tempo é decisão econômica.</p>
      <p><strong className="text-[var(--violet)]">A Miku</strong> — sua IA conselheira e parceira fiel. Ela comenta cada cena e responde perguntas livres no painel dela. Ela aconselha; quem decide é você.</p>
      <p className="font-term text-sm text-[var(--dim)]">O jogo salva sozinho a cada escolha. Finais desbloqueados ficam na galeria entre trilhas.</p>
    </div>
  );
}

function EndingsPanel(props: { endings: Set<string> }) {
  return (
    <div>
      <p className="font-term text-sm text-[var(--dim)]">
        {props.endings.size} de {ENDINGS.length} finais descobertos. Cada trilha nova pode revelar outro.
      </p>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
        {ENDINGS.map((ending) => {
          const unlocked = props.endings.has(ending.id);
          return (
            <div
              key={ending.id}
              className={`clip-corner-sm border p-4 ${unlocked ? "border-[var(--accent)] bg-[#22092a]" : "border-[var(--border)] bg-[var(--surface)] opacity-70"}`}
            >
              <p className="font-term text-xs text-[var(--cyan)]">{ending.jp}</p>
              <p className="text-lg font-bold">{unlocked ? ending.title : "？？？"}</p>
              <p className="mt-0.5 text-sm leading-snug text-[var(--dim)]">
                {unlocked ? ending.teaser : "Final ainda não descoberto nesta cidade."}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MapPanel(props: { game: GameState | null; onTravel: (nodeId: string) => void }) {
  const [tab, setTab] = useState<"cidade" | "rede">("cidade");
  const game = props.game;
  const netIdx = game ? NET_MAP.findIndex((n) => n.nodes.includes(game.node)) : -1;
  const doneFlags: Record<string, string> = {
    mercado: "fez_mercado",
    clinica: "fez_clinica",
    beco: "fez_beco",
    torre: "fez_lobby",
  };
  return (
    <div>
      <div className="flex gap-2">
        <button type="button" aria-pressed={tab === "cidade"} onClick={() => setTab("cidade")} className={`clip-corner-sm flex-1 px-4 py-2.5 font-bold tracking-widest ${tab === "cidade" ? "bg-[var(--accent)] text-white" : "border border-[var(--border)] bg-[var(--surface)]"}`}>
          CIDADE 街
        </button>
        <button type="button" aria-pressed={tab === "rede"} onClick={() => setTab("rede")} className={`clip-corner-sm flex-1 px-4 py-2.5 font-bold tracking-widest ${tab === "rede" ? "bg-[var(--accent)] text-white" : "border border-[var(--border)] bg-[var(--surface)]"}`}>
          REDE KAGAMI 網
        </button>
      </div>

      {tab === "cidade" && (
        <div className="mt-4 space-y-2.5">
          <img src={bgBar} alt="Bar Lanterna Vermelha, ponto de partida da noite" className="clip-corner h-32 w-full object-cover" />
          {CITY_MAP.map((place) => {
            const done = place.id !== "bar" && !!game?.flags[doneFlags[place.id] ?? ""];
            const canTravel = !!game && game.node === "hub" && place.id !== "bar" && !done;
            const here = game?.node === place.node || (place.id === "bar" && game?.node === "hub");
            return (
              <div key={place.id} className={`clip-corner-sm flex items-center justify-between gap-3 border p-3.5 ${here ? "border-[var(--cyan)] bg-[#0a2436]" : "border-[var(--border)] bg-[var(--surface)]"}`}>
                <div className="min-w-0">
                  <p className="font-bold">
                    {place.name} <span className="font-term text-xs text-[var(--accent)]">{place.jp}</span>
                    {here && <span className="ml-2 font-term text-xs text-[var(--cyan)]">● VOCÊ ESTÁ AQUI</span>}
                    {done && <span className="ml-2 font-term text-xs text-[var(--dim)]">✓ visitado</span>}
                  </p>
                  <p className="text-sm text-[var(--dim)]">{place.desc}</p>
                </div>
                {canTravel && (
                  <button type="button" onClick={() => props.onTravel(place.node)} className="clip-corner-sm shrink-0 bg-[var(--accent)] px-4 py-2.5 font-bold tracking-wide text-white">
                    Ir 行く
                  </button>
                )}
              </div>
            );
          })}
          {game && game.node !== "hub" && (
            <p className="font-term text-xs text-[var(--dim)]">Viagem pela cidade só durante a preparação, a partir do mapa da noite.</p>
          )}
        </div>
      )}

      {tab === "rede" && (
        <div className="mt-4">
          <img src={redeImg} alt="Ciberespaço da rede Kagami com a torre de ICE magenta" className="clip-corner h-32 w-full object-cover" />
          <div className="mt-4 space-y-0">
            {NET_MAP.map((netNode, i) => {
              const status = netIdx === -1 ? "locked" : i < netIdx ? "done" : i === netIdx ? "here" : "locked";
              return (
                <div key={netNode.id} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-full border-2 font-term text-sm ${status === "here" ? "node-pulse" : ""} ${
                        status === "here"
                          ? "pulse-ring border-[var(--cyan)] text-[var(--cyan)]"
                          : status === "done"
                            ? "border-[var(--violet)] bg-[#2a1450] text-[#e9d5ff]"
                            : "border-[var(--border)] text-[var(--dim)]"
                      }`}
                    >
                      {status === "done" ? "✓" : i + 1}
                    </span>
                    {i < NET_MAP.length - 1 && <span className={`w-0.5 flex-1 ${status === "done" ? "bg-[var(--violet)]" : "bg-[var(--border)]"}`} />}
                  </div>
                  <div className="pb-5 pt-1">
                    <p className={`font-bold ${status === "locked" ? "text-[var(--dim)]" : ""}`}>
                      {netNode.name} <span className="font-term text-xs text-[var(--accent)]">{netNode.jp}</span>
                      {status === "here" && <span className="ml-2 font-term text-xs text-[var(--cyan)]">● VOCÊ ESTÁ AQUI</span>}
                    </p>
                    <p className="font-term text-xs text-[var(--dim)]">
                      {status === "done" ? "atravessado" : status === "here" ? "posição atual na trilha" : "ainda não alcançado"}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
          {game && (
            <p className="font-term text-sm text-[var(--dim)]">
              Privilégio atual: <span className="text-[var(--cyan)]">{PRIVILEGE_LABEL[game.privilege]} {PRIVILEGE_JP[game.privilege]}</span> · Rastro:{" "}
              <span className={game.trace >= 75 ? "text-[var(--accent)]" : "text-[var(--text)]"}>{game.trace}%</span>
              {game.route && <> · Rota: <span className="text-[var(--amber)]">{ROUTES.find((r) => r.id === game.route)?.name ?? game.route}</span></>}
              {(game.hunter ?? 0) > 0 && <> · <span className="text-[var(--accent)]">🌑 O Que Espera Nv.{game.hunter}</span></>}
            </p>
          )}
          <p className="mt-4 font-term text-xs tracking-[0.3em] text-[var(--cyan)]">DEFESAS CONHECIDAS 防衛</p>
          <div className="mt-2 space-y-2">
            {DEFENSES.map((d) => {
              const known = equipped(game ?? ({} as GameState), "nariz") || d.nodes.some((n) => (game?.visited ?? []).includes(n) || game?.node === n);
              return (
                <div key={d.id} className={`clip-corner-sm border p-3 ${known ? "border-[var(--border)] bg-[var(--surface)]" : "border-[var(--border)] bg-[#0d0820] opacity-60"}`}>
                  <p className="font-bold">{known ? `${d.icon} ${d.name} ${d.jp}` : "？？？"} <span className="font-term text-xs text-[var(--amber)]">{known ? d.klass : "ainda não encontrada"}</span></p>
                  {known && <p className="text-sm leading-snug text-[var(--dim)]">{d.behavior} <span className="text-[var(--cyan)]">Contra-medida:</span> {d.counter}</p>}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function SheetPanel(props: { game: GameState | null; onUseMedgel: () => void; onToggleProgram: (id: string) => void }) {
  const game = props.game;
  if (!game) return <p className="text-[var(--dim)]">Nenhum runner ativo. Comece um novo jogo.</p>;
  const archetype = ARCHETYPES.find((a) => a.id === game.archetype);
  return (
    <div>
      <div className="flex items-start gap-4">
        <img src={pMiku} alt="Miku ao seu lado" className="clip-corner h-28 w-24 object-cover object-top" />
        <div>
          <p className="text-2xl font-bold">{game.name}</p>
          <p className="font-term text-sm text-[var(--dim)]">
            {archetype?.name} {archetype?.jp} · Nível {game.level} · {game.xp} XP
          </p>
          <p className="mt-1 font-term text-sm">
            <span className="text-[var(--amber)]">{game.credits.toLocaleString("pt-BR")}¢</span>
            <span className="text-[var(--dim)]"> · {clockLabel(game.clock)} · Privilégio </span>
            <span className="text-[var(--cyan)]">{PRIVILEGE_LABEL[game.privilege]}</span>
          </p>
          <p className="mt-1 text-sm text-[var(--violet)]">
            Confiança da Miku {"◆".repeat(Math.max(0, Math.min(8, game.mikuTrust)))}{"◇".repeat(Math.max(0, 8 - Math.max(0, Math.min(8, game.mikuTrust))))}
          </p>
        </div>
      </div>

      <div className="mt-4 flex gap-4">
        <Bar value={game.hp} max={game.maxHp} color="#a855f7" label="INTEG. 体" />
        <Bar value={game.trace} max={100} color={game.trace >= 75 ? "#ff2a6d" : "#05d9e8"} label="RASTRO 追跡" />
        <Bar value={game.humanity ?? 60} max={100} color="#ff7ab8" label="HUMAN. 心" />
      </div>
      <p className="mt-2 font-term text-sm text-[var(--dim)]">
        <span className="text-[#ff7ab8]">{HUMANITY_LABEL[humanityBand(game.humanity ?? 60)]}</span>
        {" · "}<span className="text-[var(--amber)]">Estilo 様式 {game.style ?? 0}</span>
        {" · "}<span className="text-[var(--cyan)]">Sorte 運 {game.luck ?? 0}</span>
        {(game.hunter ?? 0) > 0 && <>{" · "}<span className="text-[var(--accent)]">🌑 O Que Espera Nv.{game.hunter}</span></>}
        {game.flags["blackice_tremor"] && <>{" · "}<span className="text-[var(--accent)]">tremor de Black ICE</span></>}
      </p>
      {mikuThermometer(game.humanity ?? 60) && (
        <p className="mt-1 text-[15px] italic leading-snug text-[#ffb8d9]">🌡 Miku: {mikuThermometer(game.humanity ?? 60)}</p>
      )}
      <p className="mt-2 text-sm text-[var(--dim)]">
        Verbo de role: <span className="font-bold text-[var(--violet)]">{ROLE_VERB[game.archetype]?.name} {ROLE_VERB[game.archetype]?.jp}</span> — {ROLE_VERB[game.archetype]?.desc}
        {game.verbUsedChapter === (NODES[game.node]?.chapter ?? "") ? " (já usado neste capítulo)" : ""}
      </p>
      {(game.tags ?? []).length > 0 && (
        <p className="mt-1 font-term text-xs text-[var(--cyan)]">
          PERÍCIAS: {(game.tags ?? []).map((t) => SKILL_LABEL[t] ?? t).join(" · ")} (+2 situacional)
        </p>
      )}

      <p className="mt-5 font-term text-xs tracking-[0.3em] text-[var(--cyan)]">ATRIBUTOS 能力</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {ATTRS.map((attr) => (
          <div key={attr} className="clip-corner-sm border border-[var(--border)] bg-[var(--surface)] p-3">
            <p className="font-bold">
              {ATTR_LABEL[attr]} <span className="font-term text-xs text-[var(--cyan)]">{ATTR_JP[attr]}</span>
            </p>
            <p className="font-term text-3xl text-[var(--cyan)]">{game.attrs[attr]}</p>
            <p className="text-xs leading-snug text-[var(--dim)]">{ATTR_DESC[attr]}</p>
          </div>
        ))}
      </div>

      <p className="mt-5 font-term text-xs tracking-[0.3em] text-[var(--cyan)]">REPUTAÇÃO 評判</p>
      <div className="mt-2 grid grid-cols-3 gap-2 text-center">
        {(
          [
            ["Rua 街", game.rep.rua],
            ["Fixer 仲介", game.rep.fixer],
            ["Corpo 企業", game.rep.corpo],
          ] as [string, number][]
        ).map(([label, value]) => (
          <div key={label} className="clip-corner-sm border border-[var(--border)] bg-[var(--surface)] p-3">
            <p className={`font-term text-2xl ${value > 0 ? "text-[var(--cyan)]" : value < 0 ? "text-[var(--accent)]" : "text-[var(--dim)]"}`}>
              {value > 0 ? `+${value}` : value}
            </p>
            <p className="text-sm text-[var(--dim)]">{label}</p>
          </div>
        ))}
      </div>

      <p className="mt-5 font-term text-xs tracking-[0.3em] text-[var(--cyan)]">
        DECK — LOADOUT 装備 · {loadoutMu(game.loadout ?? [])}/{game.deckMu ?? 6} MU
        {isNetNode(game.node) ? " · travado dentro da rede" : ""}
      </p>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {PROGRAMS.filter((prog) => (game.programs ?? []).includes(prog.id)).map((prog) => {
          const on = (game.loadout ?? []).includes(prog.id);
          return (
            <button
              key={prog.id}
              type="button"
              aria-pressed={on}
              disabled={isNetNode(game.node)}
              onClick={() => props.onToggleProgram(prog.id)}
              className={`clip-corner-sm border p-3 text-left disabled:opacity-60 ${on ? "border-[var(--cyan)] bg-[#0a2436]" : "border-[var(--border)] bg-[var(--surface)]"}`}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-bold">{prog.icon} {prog.name}</span>
                <span className="font-term text-xs text-[var(--amber)]">{prog.mu} MU</span>
              </span>
              <span className="mt-0.5 block font-term text-[11px] text-[var(--dim)]">
                {prog.kind} · ruído: {NOISE_LABEL[prog.noise]} · {on ? "EQUIPADO ●" : "fora do deck ○"}
              </span>
              <span className="mt-1 block text-sm leading-snug text-[var(--dim)]">{prog.desc}</span>
            </button>
          );
        })}
      </div>
      {(game.programs ?? []).length === 0 && <p className="mt-2 text-[var(--dim)]">Nenhum programa. A Sora vende no mercado negro.</p>}

      <p className="mt-5 font-term text-xs tracking-[0.3em] text-[var(--cyan)]">REPUTAÇÃO NOMEADA 評判</p>
      {earnedTitles(game).length === 0 ? (
        <p className="mt-2 text-sm text-[var(--dim)]">A rua ainda não te deu um nome. Continue a noite.</p>
      ) : (
        <div className="mt-2 flex flex-wrap gap-2">
          {earnedTitles(game).map((t) => (
            <span key={t.id} className="clip-corner-sm border border-[var(--amber)] bg-[#1d1405] px-3 py-1.5 text-sm font-bold text-[var(--amber)]">
              🏷 {t.title} {t.jp}
            </span>
          ))}
        </div>
      )}

      {lifepathSummary(game).length > 0 && (
        <>
          <p className="mt-5 font-term text-xs tracking-[0.3em] text-[var(--cyan)]">PASSADO 経歴 — LIFEPATH</p>
          <ul className="mt-2 space-y-1">
            {lifepathSummary(game).map((line, i) => (
              <li key={i} className="text-[15px] leading-snug text-[#d9d2ff]">· {line}</li>
            ))}
          </ul>
        </>
      )}

      <p className="mt-5 font-term text-xs tracking-[0.3em] text-[var(--cyan)]">INVENTÁRIO 持ち物</p>
      {game.inventory.length === 0 ? (
        <p className="mt-2 text-[var(--dim)]">Vazio. A rua vende o que a corpo teme.</p>
      ) : (
        <div className="mt-2 space-y-2">
          {game.inventory.map((itemId) => {
            const item = ITEMS[itemId];
            if (!item) return null;
            return (
              <div key={itemId} className="clip-corner-sm flex items-center justify-between gap-3 border border-[var(--border)] bg-[var(--surface)] p-3">
                <div>
                  <p className="font-bold">
                    {item.name} <span className="font-term text-xs text-[var(--accent)]">{item.jp}</span>
                  </p>
                  <p className="text-sm leading-snug text-[var(--dim)]">{item.desc}</p>
                </div>
                {itemId === "medgel" && (
                  <button
                    type="button"
                    onClick={props.onUseMedgel}
                    disabled={game.hp >= game.maxHp}
                    className="clip-corner-sm shrink-0 bg-[var(--violet)] px-4 py-2.5 font-bold text-white disabled:opacity-40"
                  >
                    Usar 使う
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
      <p className="mt-5 font-term text-xs tracking-[0.3em] text-[var(--cyan)]">APROVAÇÃO 関係</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {CHARACTERS.filter((c) => c.id !== "miku" && c.id !== "espelho" && c.id !== "espelhada").map((c) => {
          const v = game.approval?.[c.id] ?? 0;
          return (
            <div key={c.id} className="clip-corner-sm flex items-center gap-2 border border-[var(--border)] bg-[var(--surface)] p-2">
              <img src={PORTRAITS[c.id]} alt={`Retrato de ${c.name}`} className="h-11 w-11 shrink-0 object-cover object-top" />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{c.name}</p>
                <p className="font-term text-xs text-[var(--violet)]">{"◆".repeat(Math.max(0, Math.min(5, v)))}{"◇".repeat(Math.max(0, 5 - Math.max(0, Math.min(5, v))))}</p>
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-4 font-term text-xs text-[var(--dim)]">
        Escolhas feitas: {game.choicesMade} · Testes: {game.rollsWon} vencidos, {game.rollsLost} perdidos · Mini-games: {game.minigamesWon ?? 0} vencidos, {game.minigamesLost ?? 0} perdidos
      </p>
    </div>
  );
}

function ChroniclePanel(props: { game: GameState | null }) {
  const game = props.game;
  const [tab, setTab] = useState<"cronica" | "historico" | "screamsheet">("cronica");
  if (!game) {
    return <p className="text-[var(--dim)]">A crônica está em branco. Suas escolhas vão escrever nela.</p>;
  }
  const tabs = (
    <div className="mb-4 flex gap-2">
      <button type="button" aria-pressed={tab === "cronica"} onClick={() => setTab("cronica")} className={`clip-corner-sm flex-1 px-3 py-2.5 font-bold tracking-wide ${tab === "cronica" ? "bg-[var(--accent)] text-white" : "border border-[var(--border)] bg-[var(--surface)]"}`}>
        Crônica 記録
      </button>
      <button type="button" aria-pressed={tab === "historico"} onClick={() => setTab("historico")} className={`clip-corner-sm flex-1 px-3 py-2.5 font-bold tracking-wide ${tab === "historico" ? "bg-[var(--accent)] text-white" : "border border-[var(--border)] bg-[var(--surface)]"}`}>
        Histórico 会話
      </button>
      <button type="button" aria-pressed={tab === "screamsheet"} onClick={() => setTab("screamsheet")} className={`clip-corner-sm flex-1 px-3 py-2.5 font-bold tracking-wide ${tab === "screamsheet" ? "bg-[var(--accent)] text-white" : "border border-[var(--border)] bg-[var(--surface)]"}`}>
        Screamsheet 新聞
      </button>
    </div>
  );
  if (tab === "screamsheet") {
    const edition = screamsheetFor(game, NODES[game.node]?.chapter ?? "");
    return (
      <div>
        {tabs}
        <div className="clip-corner-sm border border-[var(--amber)] bg-[#14100a] p-4">
          <p className="text-center font-term text-[11px] tracking-[0.35em] text-[var(--amber)]">{edition.edition}</p>
          <div className="mt-3 space-y-4">
            {edition.headlines.map((h, i) => (
              <article key={i} className={i === 0 ? "" : "border-t border-[#3a2c14] pt-3"}>
                <h4 className={`font-bold leading-tight text-[#fff3d6] ${i === 0 ? "text-2xl" : "text-lg"}`}>{h.title}</h4>
                <p className="mt-1 leading-snug text-[#d8c9a3]">{h.sub}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (tab === "historico") {
    const history = game.history ?? [];
    return (
      <div>
        {tabs}
        {history.length === 0 ? (
          <p className="text-[var(--dim)]">Nenhum diálogo registrado ainda nesta trilha.</p>
        ) : (
          <ol className="space-y-3">
            {[...history].reverse().map((h, i) => (
              <li key={i} className="border-l-2 border-[var(--border)] pl-3">
                <p className="font-term text-[11px] tracking-[0.25em] text-[var(--cyan)]">{h.speaker.toUpperCase()}</p>
                <p className="leading-snug text-[#e6dfff]">{h.text}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
    );
  }
  if (game.chronicle.length === 0) {
    return (
      <div>
        {tabs}
        <p className="text-[var(--dim)]">A crônica está em branco. Suas escolhas vão escrever nela.</p>
      </div>
    );
  }
  return (
    <div>
      {tabs}
      <ol className="space-y-3">
      {[...game.chronicle].reverse().map((line, i) => (
        <li key={i} className="flex gap-3">
          <span className="font-term text-sm text-[var(--accent)]">{String(game.chronicle.length - i).padStart(2, "0")}</span>
          <p className="leading-snug text-[#e6dfff]">{line}</p>
        </li>
        ))}
      </ol>
    </div>
  );
}

function MikuChat(props: { game: GameState | null }) {
  const game = props.game;
  const [messages, setMessages] = useState<{ role: "voce" | "miku"; text: string }[]>([
    {
      role: "miku",
      text: game
        ? `Estou aqui, ${game.name}. Pergunta o que quiser — sobre a trilha, o rastro, a Kagami, ou só pra ouvir minha voz. Eu aconselho, você decide.`
        : "Estou aqui, parceiro. Começa uma trilha e eu ando do seu lado a noite inteira.",
    },
  ]);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const ask = useMutation({
    mutationFn: (question: string) => {
      const node = game ? NODES[game.node] : undefined;
      const context = game
        ? [
            `Jogador: ${game.name}, ${ARCHETYPES.find((a) => a.id === game.archetype)?.name ?? "runner"}, nível ${game.level}.`,
            `Cena: ${node?.chapter} — ${node?.location}. Falando: ${node?.speaker}.`,
            `Resumo da cena: ${(node?.text ?? []).join(" ").slice(0, 600)}`,
            `Integridade ${game.hp}/${game.maxHp}, rastro ${game.trace}%, créditos ${game.credits}, privilégio ${PRIVILEGE_LABEL[game.privilege]}, confiança em você ${game.mikuTrust}.`,
            `Atributos: Hack ${game.attrs.hack}, Reflexo ${game.attrs.reflexo}, Carisma ${game.attrs.carisma}, Sangue Frio ${game.attrs.sangueFrio}.`,
            `Inventário: ${game.inventory.map((i) => ITEMS[i]?.name ?? i).join(", ") || "vazio"}.`,
            `Escolhas recentes: ${game.chronicle.slice(-3).join(" | ") || "nenhuma ainda"}.`,
            `Aprovação de NPCs: ${Object.entries(game.approval ?? {}).map(([k, v]) => `${k} ${v}`).join(", ") || "nenhuma ainda"}. Mini-games vencidos: ${game.minigamesWon ?? 0}.`,
            game.flags["ouviu_espelhada"] ? "O jogador já ouviu a IA espelhada imitar sua voz." : "",
            game.flags["reika_respeito"] ? "A Comandante Reika respeita o jogador." : "",
            game.flags["memorias_runners"] ? "O jogador ouviu as memórias dos runners anteriores." : "",
            `Humanidade ${game.humanity ?? 60} (${HUMANITY_LABEL[humanityBand(game.humanity ?? 60)]}), Estilo ${game.style ?? 0}, Sorte ${game.luck ?? 0}. Você é o termômetro: se ele esfriou, comente com carinho e firmeza.`,
            `Loadout do deck: ${(game.loadout ?? []).map((id) => programById(id)?.name ?? id).join(", ") || "vazio"} (${loadoutMu(game.loadout ?? [])}/${game.deckMu ?? 6} MU). Rota de entrada: ${game.route ?? "ainda não mergulhou"}.`,
            (game.hunter ?? 0) > 0 ? `O Que Espera, caçador anti-pessoal persistente, está no nível ${game.hunter}: ele aprendeu a assinatura do jogador e repete o nome dele. Avise com medo de verdade.` : "",
            game.flags["espelhada_agenda"] ? "A espelhada revelou que quer uma saída da Kagami — agenda de sobrevivência/curiosidade, não emoção humana." : "",
            earnedTitles(game).length > 0 ? `Reputação nomeada na rua: ${earnedTitles(game).map((t) => t.title).join("; ")}.` : "",
            lifepathSummary(game).length > 0 ? `Passado do jogador (lifepath): ${lifepathSummary(game).join("; ")}.` : "",
            `Opções na mesa: ${(node?.choices ?? []).map((c) => c.label).join(" / ") || "nenhuma"}.`,
          ].join(" ")
        : "O jogador ainda não começou a trilha.";
      return api.askMiku({ question, context: context.slice(0, 2000) });
    },
    onSuccess: (data) => {
      setMessages((m) => [...m, { role: "miku", text: data.reply }]);
    },
    onError: () => {
      setMessages((m) => [
        ...m,
        { role: "miku", text: "Glitch no meu canal, parceiro… tenta de novo? Eu continuo aqui, mesmo quando o sinal chia." },
      ]);
    },
  });

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, ask.isPending]);

  function send(question: string) {
    const q = question.trim();
    if (!q) {
      setError("Escreve uma pergunta para a Miku primeiro.");
      return;
    }
    setError("");
    setInput("");
    setMessages((m) => [...m, { role: "voce", text: q }]);
    ask.mutate(q);
  }

  const quick = game
    ? ["Qual é o maior risco agora?", "O que você faria no meu lugar?", "Como está nosso rastro?", "Me conta um segredo seu, Miku"]
    : ["Quem é você, Miku?", "O que é o Espelho?"];

  return (
    <div>
      <div className="flex items-center gap-3">
        <img src={pMiku} alt="Miku, IA conselheira holográfica" className="clip-corner h-20 w-16 object-cover object-top" />
        <div>
          <p className="text-lg font-bold">Miku <span className="font-term text-xs text-[var(--violet)]">ミク · IA CONSELHEIRA</span></p>
          <p className="text-sm leading-snug text-[var(--dim)]">Parceira fiel no implante. Ela vê a cena com você e responde de verdade.</p>
        </div>
      </div>

      <div ref={scrollRef} className="mt-4 max-h-[42dvh] space-y-2.5 overflow-y-auto pr-1" aria-live="polite">
        {messages.map((msg, i) => (
          <div key={i} className={msg.role === "voce" ? "flex justify-end" : "flex justify-start"}>
            <p
              className={`clip-corner-sm max-w-[88%] px-3.5 py-2.5 leading-snug ${
                msg.role === "voce"
                  ? "bg-[#123a4d] text-[#d9f6ff]"
                  : "border border-[#4c2a7a] bg-[#221040] text-[#efe6ff]"
              }`}
            >
              <span className="mb-0.5 block font-term text-[10px] tracking-[0.25em] opacity-70">
                {msg.role === "voce" ? "VOCÊ あなた" : "MIKU ミク"}
              </span>
              {msg.text}
            </p>
          </div>
        ))}
        {ask.isPending && (
          <p className="font-term text-sm text-[var(--violet)]">
            Miku está pensando<span className="caret">…</span>
          </p>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {quick.map((q) => (
          <button
            key={q}
            type="button"
            disabled={ask.isPending}
            onClick={() => send(q)}
            className="clip-corner-sm border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <input
          {...FIELDS.askMiku.question}
          aria-label="Pergunta para a Miku"
          value={input}
          onChange={(e) => setInput(e.target.value.slice(0, 500))}
          placeholder="Pergunta pra Miku…"
          className="clip-corner-sm min-w-0 flex-1 border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-[var(--text)] outline-none focus:border-[var(--violet)]"
        />
        <button
          type="submit"
          disabled={ask.isPending}
          className="clip-corner-sm shrink-0 bg-[var(--violet)] px-5 py-3 font-bold tracking-wide text-white disabled:opacity-50"
        >
          Enviar 送信
        </button>
      </form>
      {error && <p className="mt-2 text-sm text-[var(--amber)]" role="alert">{error}</p>}
    </div>
  );
}

function ArquivoPanel(props: { game: GameState | null; endings: Set<string>; meta: Meta }) {
  const [tab, setTab] = useState<"finais" | "cgs" | "codex" | "defesas" | "conquistas" | "pessoas">("finais");
  const game = props.game;
  const tabs: [typeof tab, string][] = [
    ["finais", "Finais 結末"],
    ["cgs", "CGs 画"],
    ["codex", "Codex 辞典"],
    ["defesas", "Defesas 防衛"],
    ["conquistas", "Conquistas 勲章"],
    ["pessoas", "Pessoas 人物"],
  ];
  return (
    <div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Seções do arquivo">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`clip-corner-sm px-3 py-2.5 font-bold tracking-wide ${tab === id ? "bg-[var(--accent)] text-white" : "border border-[var(--border)] bg-[var(--surface)]"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "finais" && (
        <div className="mt-4">
          <EndingsPanel endings={props.endings} />
        </div>
      )}

      {tab === "cgs" && (
        <div className="mt-4">
          <p className="font-term text-sm text-[var(--dim)]">
            {props.meta.cgs.length} de {CGS.length} CGs desbloqueadas.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {CGS.map((cg) => {
              const unlocked = props.meta.cgs.includes(cg.id);
              return (
                <figure key={cg.id} className={`clip-corner-sm overflow-hidden border ${unlocked ? "border-[var(--accent)]" : "border-[var(--border)]"}`}>
                  {unlocked ? (
                    <img src={CG_IMG[cg.id]} alt={`CG: ${cg.title}`} className="h-36 w-full object-cover" />
                  ) : (
                    <div className="flex h-36 w-full items-center justify-center bg-[#0d0820] font-term text-4xl text-[var(--dim)]">？</div>
                  )}
                  <figcaption className="bg-[var(--surface)] p-3">
                    <p className="font-bold">
                      {unlocked ? cg.title : "？？？"} <span className="font-term text-xs text-[var(--cyan)]">{cg.jp}</span>
                    </p>
                    <p className="text-sm text-[var(--dim)]">{unlocked ? "Momento guardado no arquivo." : cg.hint}</p>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </div>
      )}

      {tab === "codex" && (
        <div className="mt-4 space-y-2.5">
          <p className="font-term text-sm text-[var(--dim)]">Diário do runner — pessoas, lugares e cybersecurity explicados pela Miku.</p>
          {CODEX.map((entry) => {
            const legacySave = !!game && !game.visited && (!!game.ending || game.chronicle.length > 3);
            const unlocked =
              !game ||
              (legacySave && entry.id !== "reika" && entry.id !== "espelhada") ||
              (entry.unlockNode ? (game.visited ?? []).includes(entry.unlockNode) || game.node === entry.unlockNode : false) ||
              (entry.unlockFlag ? !!game.flags[entry.unlockFlag] : false);
            return (
              <article key={entry.id} className={`clip-corner-sm border p-3.5 ${unlocked ? "border-[var(--border)] bg-[var(--surface)]" : "border-[var(--border)] bg-[#0d0820] opacity-60"}`}>
                <p className="font-term text-[11px] tracking-[0.25em] text-[var(--cyan)]">
                  {entry.kind.toUpperCase()} · {entry.jp}
                </p>
                <h4 className="text-lg font-bold">{unlocked ? entry.title : "？？？"}</h4>
                <p className="mt-0.5 leading-snug text-[#d9d2ff]">
                  {unlocked ? entry.text : "Continue a trilha para desbloquear esta entrada."}
                </p>
              </article>
            );
          })}
        </div>
      )}

      {tab === "defesas" && (
        <div className="mt-4 space-y-2.5">
          <p className="font-term text-sm text-[var(--dim)]">
            Bestiário da rede Kagami — comportamento conhecido é planejamento. O Nariz de Cobre revela todos.
          </p>
          {DEFENSES.map((d) => {
            const known = !game || equipped(game, "nariz") || d.nodes.some((n) => (game.visited ?? []).includes(n) || game.node === n);
            return (
              <article key={d.id} className={`clip-corner-sm border p-4 ${known ? "border-[var(--amber)] bg-[#1a1206]" : "border-[var(--border)] bg-[#0d0820] opacity-60"}`}>
                <p className="text-3xl" aria-hidden="true">{known ? d.icon : "？"}</p>
                <h4 className="mt-1 text-xl font-bold">
                  {known ? d.name : "？？？"} <span className="font-term text-xs text-[var(--cyan)]">{known ? d.jp : ""}</span>
                </h4>
                {known ? (
                  <>
                    <p className="font-term text-xs tracking-wide text-[var(--amber)]">{d.klass.toUpperCase()} · {d.where}</p>
                    <p className="mt-1 leading-snug text-[#e6dfff]">{d.behavior}</p>
                    <p className="mt-1 leading-snug text-[var(--dim)]"><span className="font-bold text-[var(--cyan)]">Contra-medida:</span> {d.counter}</p>
                  </>
                ) : (
                  <p className="text-[var(--dim)]">Continue a trilha para encontrar esta defesa — ou equipe o Nariz de Cobre.</p>
                )}
              </article>
            );
          })}
        </div>
      )}

      {tab === "conquistas" && (
        <div className="mt-4">
          <p className="font-term text-sm text-[var(--dim)]">
            {props.meta.achievements.length} de {ACHIEVEMENTS.length} conquistas.
          </p>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {ACHIEVEMENTS.map((a) => {
              const unlocked = props.meta.achievements.includes(a.id);
              return (
                <div key={a.id} className={`clip-corner-sm border p-3.5 ${unlocked ? "border-[var(--amber)] bg-[#1d1405]" : "border-[var(--border)] bg-[var(--surface)] opacity-65"}`}>
                  <p className="text-2xl" aria-hidden="true">{unlocked ? "🏆" : "🔒"}</p>
                  <p className="font-bold">
                    {a.title} <span className="font-term text-xs text-[var(--cyan)]">{a.jp}</span>
                  </p>
                  <p className="text-sm leading-snug text-[var(--dim)]">{a.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === "pessoas" && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {CHARACTERS.map((c) => (
            <figure key={c.id} className="clip-corner-sm overflow-hidden border border-[var(--border)] bg-[var(--surface)]">
              <img src={PORTRAITS[c.id]} alt={`Retrato de ${c.name}`} className="aspect-[4/3] w-full object-cover object-[center_18%]" />
              <figcaption className="p-3">
                <p className="text-lg font-bold">
                  {c.name} <span className="font-term text-xs text-[var(--accent)]">{c.jp}</span>
                </p>
                <p className="text-sm leading-snug text-[var(--dim)]">{c.role}</p>
                {game && (game.approval?.[c.id] ?? 0) > 0 && (
                  <p className="mt-1 font-term text-xs text-[var(--violet)]">
                    Aprovação {"◆".repeat(Math.min(5, game.approval?.[c.id] ?? 0))}
                  </p>
                )}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}

function ConfigPanel(props: { settings: Settings; onSettings: (s: Settings) => void }) {
  const { settings, onSettings } = props;
  const toggle = (key: keyof Settings) => onSettings({ ...settings, [key]: !settings[key] });
  const rows: { key: keyof Settings; label: string; desc: string }[] = [
    { key: "sound", label: "Som synth 音", desc: "Ambiente synth e blips de UI. Começa desligado; mudo fácil aqui ou no HUD." },
    { key: "noTimer", label: "Mini-games sem cronômetro", desc: "Remove a pressão de tempo dos mini-games. A história não pune acessibilidade." },
    { key: "reduceMotion", label: "Reduzir animações", desc: "Desliga chuva, glitch, tremida e parallax." },
    { key: "skipRead", label: "Pular texto já lido", desc: "Cenas já visitadas aparecem com o texto completo de uma vez." },
  ];
  return (
    <div className="space-y-3">
      <div className="clip-corner-sm border border-[var(--border)] bg-[var(--surface)] p-4">
        <p className="font-bold">Tamanho da fonte do diálogo</p>
        <div className="mt-3 flex items-center gap-3">
          <button
            type="button"
            aria-label="Diminuir fonte"
            onClick={() => onSettings({ ...settings, fontSize: Math.max(14, settings.fontSize - 1) })}
            className="h-11 w-11 border border-[var(--border)] font-term text-lg"
          >
            A−
          </button>
          <span className="font-term text-xl text-[var(--cyan)]">{settings.fontSize}px</span>
          <button
            type="button"
            aria-label="Aumentar fonte"
            onClick={() => onSettings({ ...settings, fontSize: Math.min(22, settings.fontSize + 1) })}
            className="h-11 w-11 border border-[var(--border)] font-term text-lg"
          >
            A+
          </button>
          <p className="leading-snug text-[#efeaff]" style={{ fontSize: settings.fontSize }}>
            «Boa noite, parceiro.»
          </p>
        </div>
      </div>
      {rows.map((row) => (
        <button
          key={row.key}
          type="button"
          aria-pressed={!!settings[row.key]}
          onClick={() => toggle(row.key)}
          className="clip-corner-sm flex w-full items-center justify-between gap-3 border border-[var(--border)] bg-[var(--surface)] p-4 text-left"
        >
          <span>
            <span className="block font-bold">{row.label}</span>
            <span className="block text-sm leading-snug text-[var(--dim)]">{row.desc}</span>
          </span>
          <span className={`shrink-0 font-term text-sm font-bold ${settings[row.key] ? "text-[var(--cyan)]" : "text-[var(--dim)]"}`}>
            {settings[row.key] ? "LIGADO ●" : "DESLIGADO ○"}
          </span>
        </button>
      ))}
      <p className="font-term text-xs leading-relaxed text-[var(--dim)]">
        Preferências ficam neste aparelho. Save, slots, finais, CGs e conquistas ficam guardados no jogo.
      </p>
    </div>
  );
}

function SlotsPanel(props: {
  slots: { id: number; state: GameState | null; updatedAt: number | null }[];
  canSave: boolean;
  onSave: (slot: number) => void;
  onLoad: (g: GameState) => void;
  onDelete: (slot: number) => void;
}) {
  const [confirm, setConfirm] = useState<string>("");
  return (
    <div className="space-y-3">
      <p className="text-[15px] leading-snug text-[var(--dim)]">
        Slots manuais além do autosave — trilhas paralelas sem apagar seu progresso nem a galeria.
        {!props.canSave && " Comece uma trilha para salvar; carregar funciona daqui mesmo."}
      </p>
      {props.slots.map((slot) => {
        const node = slot.state ? NODES[slot.state.node] : undefined;
        return (
          <div key={slot.id} className="clip-corner-sm border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="font-term text-xs tracking-[0.3em] text-[var(--cyan)]">SLOT {slot.id} 保存</p>
            {slot.state ? (
              <>
                <p className="mt-1 text-lg font-bold">
                  {slot.state.name} <span className="font-term text-xs text-[var(--dim)]">Nv.{slot.state.level}</span>
                </p>
                <p className="font-term text-xs text-[var(--dim)]">
                  {node?.chapter ?? slot.state.node} · {clockLabel(slot.state.clock)} · rastro {slot.state.trace}%
                  {slot.updatedAt ? ` · salvo em ${new Date(slot.updatedAt).toLocaleString("pt-BR")}` : ""}
                </p>
              </>
            ) : (
              <p className="mt-1 text-[var(--dim)]">Vazio.</p>
            )}
            {confirm === `save-${slot.id}` || confirm === `del-${slot.id}` ? (
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (confirm.startsWith("save")) props.onSave(slot.id);
                    else props.onDelete(slot.id);
                    setConfirm("");
                  }}
                  className="clip-corner-sm flex-1 bg-[var(--accent)] px-3 py-3 font-bold text-white"
                >
                  {confirm.startsWith("save") ? "Sobrescrever slot" : "Apagar slot"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirm("")}
                  className="clip-corner-sm flex-1 border border-[var(--border)] px-3 py-3 font-bold"
                >
                  Voltar
                </button>
              </div>
            ) : (
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  disabled={!props.canSave}
                  onClick={() => (slot.state ? setConfirm(`save-${slot.id}`) : props.onSave(slot.id))}
                  className="clip-corner-sm flex-1 bg-[var(--violet)] px-3 py-3 font-bold text-white disabled:opacity-40"
                >
                  Salvar aqui
                </button>
                <button
                  type="button"
                  disabled={!slot.state}
                  onClick={() => slot.state && props.onLoad(slot.state)}
                  className="clip-corner-sm flex-1 border border-[var(--cyan)] px-3 py-3 font-bold text-[var(--cyan)] disabled:opacity-40"
                >
                  Carregar
                </button>
                <button
                  type="button"
                  disabled={!slot.state}
                  onClick={() => setConfirm(`del-${slot.id}`)}
                  className="clip-corner-sm border border-[var(--border)] px-3 py-3 font-bold text-[var(--dim)] disabled:opacity-40"
                >
                  Apagar
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
