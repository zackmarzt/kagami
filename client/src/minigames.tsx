// KAGAMI 2.0 — mini-games touch. Quem resolve a cena é o jogador, com as
// mãos; o d20 entra depois como segunda chance. Falha nunca trava a história.
import { useEffect, useMemo, useRef, useState } from "react";
import { MINIGAME_LABEL, type MiniGameKind } from "./story";

export interface MiniGameResult {
  success: boolean;
  perfect: boolean;
  score: number; // 0..1
}

interface Props {
  kind: MiniGameKind;
  mode?: "defensivo";
  attrValue: number;
  dc: number;
  noTimer: boolean;
  reduceMotion: boolean;
  hint: string;
  onDone: (r: MiniGameResult) => void;
  onGiveUp: () => void;
  blip: (kind: "tap" | "good" | "bad") => void;
}

const JP: Record<MiniGameKind, string> = {
  glifos: "紋様",
  phishing: "詐欺",
  ice: "氷",
  rota: "昇格",
  logs: "記録",
  spoof: "偽装",
  fuga: "逃亡",
};

export function MiniGame(props: Props) {
  const [showHint, setShowHint] = useState(false);
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-label={`Mini-game: ${props.kind === "phishing" && props.mode === "defensivo" ? "Identificar o phishing" : MINIGAME_LABEL[props.kind]}`}
    >
      <div className="clip-corner flex max-h-[96dvh] w-full max-w-lg flex-col overflow-y-auto border border-[var(--cyan)] bg-[#0c0722] p-5 pb-safe shadow-[0_0_44px_rgba(5,217,232,0.35)]">
        <p className="font-term text-[11px] tracking-[0.35em] text-[var(--cyan)]">
          MINI-GAME {JP[props.kind]} · ATRIBUTO {props.attrValue} · DIFICULDADE {props.dc}
          {props.noTimer ? " · SEM CRONÔMETRO" : ""}
        </p>
        <h3 className="neon-text mt-1 text-3xl font-bold tracking-wide text-white">
          {props.kind === "phishing" && props.mode === "defensivo" ? "Identificar o phishing" : MINIGAME_LABEL[props.kind]}
        </h3>
        {props.attrValue >= 4 && (
          <p className="mt-1 font-term text-xs text-[var(--violet)]">
            ◆ Atributo alto: vantagem ativa (margem maior / dica extra)
          </p>
        )}
        <div className="mt-4">
          {props.kind === "glifos" && <Glifos {...props} />}
          {props.kind === "phishing" && <Phishing {...props} />}
          {props.kind === "ice" && <IceTiming {...props} />}
          {props.kind === "rota" && <Rota {...props} />}
          {props.kind === "logs" && <Logs {...props} />}
          {props.kind === "spoof" && <Spoof {...props} />}
          {props.kind === "fuga" && <Fuga {...props} />}
        </div>
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={() => {
              props.blip("tap");
              setShowHint((v) => !v);
            }}
            className="clip-corner-sm flex-1 border border-[var(--violet)] bg-[#221040] px-3 py-3 font-bold text-[#e9d5ff]"
          >
            Dica da Miku ミク
          </button>
          <button
            type="button"
            onClick={props.onGiveUp}
            className="clip-corner-sm flex-1 border border-[var(--border)] bg-[var(--surface)] px-3 py-3 font-bold text-[var(--dim)]"
          >
            Desistir (caminho difícil)
          </button>
        </div>
        {showHint && (
          <p className="mt-3 border-l-2 border-[var(--violet)] bg-[#1a0f33] px-3 py-2 text-[15px] italic leading-snug text-[#e4d9ff]">
            «{props.hint}» — Miku
          </p>
        )}
      </div>
    </div>
  );
}

function Progress({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <div className="mb-3">
      <div className="flex justify-between font-term text-[11px] tracking-wider text-[var(--dim)]">
        <span>{label}</span>
        <span>
          {value}/{max}
        </span>
      </div>
      <div className="h-2 w-full bg-[#241845]">
        <div
          className="h-full bg-[var(--cyan)] transition-all duration-300"
          style={{ width: `${Math.min(100, (value / max) * 100)}%`, boxShadow: "0 0 8px #05d9e8" }}
        />
      </div>
    </div>
  );
}

function TimerBar({ seconds, running, onTimeout }: { seconds: number; running: boolean; onTimeout: () => void }) {
  const [left, setLeft] = useState(seconds);
  const fired = useRef(false);
  useEffect(() => {
    if (!running) return;
    setLeft(seconds);
    fired.current = false;
    const t0 = Date.now();
    const iv = setInterval(() => {
      const remain = seconds - (Date.now() - t0) / 1000;
      setLeft(Math.max(0, remain));
      if (remain <= 0 && !fired.current) {
        fired.current = true;
        clearInterval(iv);
        onTimeout();
      }
    }, 100);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, seconds]);
  return (
    <div className="mb-3 h-2 w-full bg-[#2a1030]" aria-label={`Tempo restante ${Math.ceil(left)} segundos`}>
      <div
        className="h-full bg-[var(--accent)] transition-[width] duration-100"
        style={{ width: `${(left / seconds) * 100}%`, boxShadow: "0 0 8px #ff2a6d" }}
      />
    </div>
  );
}

/* 1 — Quebra de padrão de glifos: memorize a sequência e repita. */
const GLYPHS = ["鏡", "氷", "鍵", "影", "雷", "月", "龍", "心"];
function Glifos(props: Props) {
  const len = props.dc >= 14 ? 6 : props.dc >= 12 ? 5 : 4;
  const seq = useMemo(
    () => Array.from({ length: len }, () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)] ?? "鏡"),
    [len],
  );
  const [phase, setPhase] = useState<"show" | "input">("show");
  const [flash, setFlash] = useState(-1);
  const [input, setInput] = useState<string[]>([]);
  const [errors, setErrors] = useState(0);
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (phase !== "show") return;
    setFlash(-1);
    let i = 0;
    const iv = setInterval(() => {
      setFlash(i);
      i += 1;
      if (i > seq.length) {
        clearInterval(iv);
        setFlash(-1);
        setPhase("input");
      }
    }, props.reduceMotion ? 900 : 650);
    return () => clearInterval(iv);
  }, [phase, seq, round, props.reduceMotion]);

  function tap(g: string) {
    if (phase !== "input") return;
    const expected = seq[input.length];
    if (g === expected) {
      props.blip("good");
      const next = [...input, g];
      setInput(next);
      if (next.length === seq.length) {
        props.onDone({ success: true, perfect: errors === 0, score: errors === 0 ? 1 : 0.8 });
      }
    } else {
      props.blip("bad");
      const e = errors + 1;
      setErrors(e);
      setInput([]);
      if (e >= 3) props.onDone({ success: false, perfect: false, score: 0.3 });
    }
  }

  return (
    <div>
      <p className="text-[15px] leading-snug text-[var(--dim)]">
        {phase === "show"
          ? "Memorize a sequência de glifos do perímetro…"
          : `Repita a sequência (${input.length}/${seq.length}). Erros: ${errors}/3.`}
      </p>
      <div className="my-4 flex min-h-[64px] items-center justify-center gap-2" aria-live="polite">
        {seq.map((g, i) => (
          <span
            key={i}
            className={`flex h-14 w-12 items-center justify-center border-2 font-term text-3xl transition-all ${
              phase === "show" && flash === i
                ? "border-[var(--accent)] bg-[#2a0f2e] text-white shadow-[0_0_18px_rgba(255,42,109,0.7)]"
                : phase === "input" && i < input.length
                  ? "border-[var(--cyan)] bg-[#0a2436] text-[var(--cyan)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--dim)]"
            }`}
          >
            {phase === "show" && flash === i ? g : phase === "input" && i < input.length ? input[i] : "？"}
          </span>
        ))}
      </div>
      {phase === "input" && (
        <>
          <div className="grid grid-cols-4 gap-2">
            {GLYPHS.map((g) => (
              <button
                key={g}
                type="button"
                aria-label={`Glifo ${g}`}
                onClick={() => tap(g)}
                className="clip-corner-sm min-h-[60px] border border-[var(--border)] bg-[var(--surface)] font-term text-3xl text-[var(--cyan)] active:bg-[#1a2a4a]"
              >
                {g}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setInput([]);
              setRound((r) => r + 1);
              setPhase("show");
            }}
            className="clip-corner-sm mt-3 w-full border border-[var(--border)] bg-[var(--surface)] px-3 py-3 font-bold"
          >
            Ver a sequência de novo{props.attrValue >= 4 ? " (vantagem: sem custo)" : " (+1 erro)"}
          </button>
        </>
      )}
      {!props.noTimer && phase === "input" && (
        <div className="mt-3">
          <TimerBar
            seconds={20 + props.attrValue * 3}
            running
            onTimeout={() => props.onDone({ success: false, perfect: false, score: input.length / seq.length / 2 })}
          />
        </div>
      )}
    </div>
  );
}

/* 2 — Montar o phishing: 3 escolhas, red flags custam. */
const PHISH_STEPS: { title: string; options: { text: string; good: boolean; why: string }[] }[] = [
  {
    title: "1. Remetente da mensagem",
    options: [
      { text: "ti@kagami-corp.com.br — domínio interno real", good: true, why: "Domínio legítimo não levanta red flag." },
      { text: "ti@kagami-seguranca-urgente.xyz", good: false, why: "Domínio estranho + urgência = red flag clássica." },
      { text: "suporte.kagami@gmail.com", good: false, why: "Corporação não usa Gmail para TI. Red flag." },
    ],
  },
  {
    title: "2. Assunto",
    options: [
      { text: "Atualização programada do portal — janela de manutenção", good: true, why: "Tom rotineiro, sem pânico. Convincente." },
      { text: "URGENTE!!! SUA CONTA SERÁ APAGADA EM 10 MINUTOS", good: false, why: "Urgência fabricada é a red flag mais conhecida." },
      { text: "Você ganhou um prêmio, clique já", good: false, why: "Prêmio do nada: golpe óbvio." },
    ],
  },
  {
    title: "3. Corpo da mensagem",
    options: [
      { text: "Olá, [nome]. Na janela de sábado, valide seu acesso pelo portal interno que você já usa. Dúvidas: ramal 4021.", good: true, why: "Personalizado, sem link estranho, canal verificável." },
      { text: "Clique no link e digite sua senha agora para não perder o emprego.", good: false, why: "Pedir senha por link: red flag máxima." },
      { text: "Baixe o anexo .exe e execute como administrador.", good: false, why: "Anexo executável: o antivírus grita." },
    ],
  },
];

const PHISH_DEFENSIVE: typeof PHISH_STEPS = [
  {
    title: "1. Qual remetente é o golpe? Olhe o domínio.",
    options: [
      { text: "ti@kagami-corp.com.br — domínio interno real", good: false, why: "Domínio interno de verdade. Esse é legítimo — o golpe está em outro." },
      { text: "ti@kagami-seguranca-urgente.xyz", good: true, why: "Isso! Domínio .xyz imitando a empresa: red flag clássica de spoofing." },
      { text: "boletim@kagami-corp.com.br — circular mensal", good: false, why: "Circular interna normal, sem domínio estranho." },
    ],
  },
  {
    title: "2. Qual assunto entrega a pressa fabricada?",
    options: [
      { text: "Relatório mensal disponível no portal", good: false, why: "Assunto chato e verificável. Golpe não é chato — golpe é urgente." },
      { text: "URGENTE: conta bloqueada em 10 minutos!!!", good: true, why: "Urgência + ameaça + prazo curto: engenharia social para desligar o cérebro." },
      { text: "Convite: festa de fim de ano da firma", good: false, why: "Convite comum, sem pedido de credencial." },
    ],
  },
  {
    title: "3. Qual pedido nenhum TI de verdade faria?",
    options: [
      { text: "Acesse pelo portal interno que você já conhece", good: false, why: "É o que TI legítimo pede: canal conhecido, sem link novo." },
      { text: "Baixe o anexo .exe e rode como administrador", good: true, why: "Anexo executável + admin: payload na certa. Você achou o golpe inteiro." },
      { text: "Dúvidas, responda este e-mail para o RH", good: false, why: "Canal de resposta normal, sem download nem senha." },
    ],
  },
];
function Phishing(props: Props) {
  const steps = props.mode === "defensivo" ? PHISH_DEFENSIVE : PHISH_STEPS;
  const [step, setStep] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState("");
  const current = steps[step];
  function pick(good: boolean, why: string) {
    props.blip(good ? "good" : "bad");
    const nextScore = score + (good ? 1 : 0);
    setScore(nextScore);
    setFeedback(why);
    if (step >= steps.length - 1) {
      setTimeout(
        () => props.onDone({ success: nextScore >= 2, perfect: nextScore === 3, score: nextScore / 3 }),
        900,
      );
    } else {
      setTimeout(() => {
        setStep(step + 1);
        setFeedback("");
      }, 900);
    }
  }
  if (!current) return null;
  return (
    <div>
      <Progress value={step} max={3} label={props.mode === "defensivo" ? "ANALISANDO A CAIXA DO KENJI" : "MONTANDO A MENSAGEM"} />
      <p className="font-bold">{current.title}</p>
      <div className="mt-3 grid gap-2">
        {current.options.map((o) => (
          <button
            key={o.text}
            type="button"
            disabled={!!feedback}
            onClick={() => pick(o.good, o.why)}
            className="clip-corner-sm min-h-[56px] border border-[var(--border)] bg-[var(--surface)] p-3 text-left text-[15px] leading-snug active:border-[var(--cyan)] disabled:opacity-60"
          >
            {o.text}
          </button>
        ))}
      </div>
      {feedback && (
        <p className="mt-3 border-l-2 border-[var(--cyan)] bg-[#0a2436] px-3 py-2 text-[15px] leading-snug" aria-live="polite">
          {feedback}
        </p>
      )}
      <p className="mt-3 font-term text-xs text-[var(--dim)]">
        {props.mode === "defensivo" ? `Red flags achadas: ${score} · 2 de 3 para desarmar o golpe` : `Escolhas convincentes: ${score} · 2 de 3 para passar sem red flag grave`}
      </p>
    </div>
  );
}

/* 3 — Fugir do ICE: barra de timing, pare na zona segura 3 vezes. */
function IceTiming(props: Props) {
  const [pos, setPos] = useState(0);
  const [round, setRound] = useState(0);
  const [hits, setHits] = useState(0);
  const [msg, setMsg] = useState("Toque em PARAR quando o pacote estiver na zona ciano.");
  const dir = useRef(1);
  const posRef = useRef(0);
  const zone = useMemo(() => {
    const width = (props.noTimer ? 30 : 22) + props.attrValue * 2;
    const start = 15 + Math.random() * (70 - width);
    return { start, width };
  }, [round, props.attrValue, props.noTimer]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const speed = (props.reduceMotion ? 26 : 38) + round * 14 - props.attrValue * 2;
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      posRef.current += dir.current * speed * dt;
      if (posRef.current >= 100) {
        posRef.current = 100;
        dir.current = -1;
      }
      if (posRef.current <= 0) {
        posRef.current = 0;
        dir.current = 1;
      }
      setPos(posRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [round, props.attrValue, props.reduceMotion]);

  function stop() {
    const inside = posRef.current >= zone.start && posRef.current <= zone.start + zone.width;
    props.blip(inside ? "good" : "bad");
    const nextHits = hits + (inside ? 1 : 0);
    setHits(nextHits);
    setMsg(inside ? "Zona segura! O ICE perdeu seu pacote." : "O ICE mordeu o pacote — rastro subindo.");
    if (round >= 2) {
      setTimeout(
        () => props.onDone({ success: nextHits >= 2, perfect: nextHits === 3, score: nextHits / 3 }),
        700,
      );
    } else {
      setTimeout(() => setRound(round + 1), 700);
    }
  }
  return (
    <div>
      <Progress value={round} max={3} label={`PACOTES ${hits} SEGUROS`} />
      <div className="relative h-14 w-full border border-[var(--border)] bg-[#160b30]" aria-label="Barra de timing do ICE">
        <div
          className="absolute top-0 h-full bg-[#05d9e855] shadow-[inset_0_0_18px_rgba(5,217,232,0.8)]"
          style={{ left: `${zone.start}%`, width: `${zone.width}%` }}
        />
        <div
          className="absolute top-0 h-full w-2 bg-[var(--accent)] shadow-[0_0_14px_#ff2a6d]"
          style={{ left: `calc(${pos}% - 4px)` }}
        />
        <span className="absolute inset-0 flex items-center justify-center font-term text-xs tracking-[0.3em] text-white/80">
          ICE 追跡
        </span>
      </div>
      <p className="mt-3 min-h-[24px] text-[15px] text-[var(--dim)]" aria-live="polite">
        {msg}
      </p>
      <button
        type="button"
        onClick={stop}
        className="clip-corner mt-2 min-h-[64px] w-full bg-[var(--accent)] px-4 py-4 text-xl font-bold tracking-widest text-white"
      >
        PARAR O PACOTE 停止
      </button>
    </div>
  );
}

/* 4 — Rota de privilégio: grade 5x5, evite sensores. */
const SENSORS = new Set(["1,1", "3,1", "2,2", "0,3", "4,3", "2,4"]);
function Rota(props: Props) {
  const [path, setPath] = useState<string[]>(["0,4"]);
  const [strikes, setStrikes] = useState(0);
  const [msg, setMsg] = useState("Trace a rota do usuário (canto inferior) até o ADMIN (canto superior), sem cruzar sensores magenta.");
  const last = path[path.length - 1] ?? "0,4";
  const [lx = 0, ly = 4] = last.split(",").map(Number);

  function tap(x: number, y: number) {
    const key = `${x},${y}`;
    if (path.includes(key)) return;
    if (Math.abs(x - lx) + Math.abs(y - ly) !== 1) {
      setMsg("Só dá para andar para uma casa vizinha da rota.");
      return;
    }
    if (SENSORS.has(key)) {
      props.blip("bad");
      const s = strikes + 1;
      setStrikes(s);
      setMsg(`Sensor disparado! (${s}/3) A rota volta uma casa.`);
      if (s >= 3) props.onDone({ success: false, perfect: false, score: 0.3 });
      return;
    }
    props.blip("tap");
    const next = [...path, key];
    setPath(next);
    if (key === "4,0") {
      props.blip("good");
      props.onDone({ success: true, perfect: strikes === 0, score: strikes === 0 ? 1 : 0.8 });
    }
  }
  return (
    <div>
      <p className="text-[15px] leading-snug text-[var(--dim)]" aria-live="polite">
        {msg}
      </p>
      <div className="mx-auto mt-4 grid w-full max-w-[340px] grid-cols-5 gap-1.5" role="grid" aria-label="Grade de nós de privilégio">
        {Array.from({ length: 25 }, (_, i) => {
          const x = i % 5;
          const y = Math.floor(i / 5);
          const key = `${x},${y}`;
          const isStart = key === "0,4";
          const isGoal = key === "4,0";
          const isSensor = SENSORS.has(key);
          const inPath = path.includes(key);
          const adjacent = Math.abs(x - lx) + Math.abs(y - ly) === 1 && !inPath;
          return (
            <button
              key={key}
              type="button"
              role="gridcell"
              aria-label={`${isGoal ? "Admin" : isStart ? "Usuário" : isSensor ? "Sensor" : "Nó"} coluna ${x + 1} linha ${y + 1}`}
              onClick={() => tap(x, y)}
              className={`flex aspect-square min-h-[52px] items-center justify-center border font-term text-sm ${
                isGoal
                  ? "border-[var(--amber)] bg-[#2a1c05] text-[var(--amber)]"
                  : inPath
                    ? "border-[var(--cyan)] bg-[#0a3a4d] text-[var(--cyan)] shadow-[0_0_10px_rgba(5,217,232,0.5)]"
                    : isSensor
                      ? "border-[#5a1030] bg-[#22061a] text-[var(--accent)]"
                      : adjacent
                        ? "border-[var(--violet)] bg-[var(--surface)] text-[var(--dim)]"
                        : "border-[var(--border)] bg-[#0d0820] text-[var(--dim)]"
              }`}
            >
              {isGoal ? "根" : isStart ? "用" : isSensor ? "◉" : inPath ? "●" : "·"}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => setPath((p) => (p.length > 1 ? p.slice(0, -1) : p))}
          className="clip-corner-sm flex-1 border border-[var(--border)] bg-[var(--surface)] px-3 py-3 font-bold"
        >
          Desfazer passo
        </button>
        <button
          type="button"
          onClick={() => setPath(["0,4"])}
          className="clip-corner-sm flex-1 border border-[var(--border)] bg-[var(--surface)] px-3 py-3 font-bold"
        >
          Recomeçar rota
        </button>
      </div>
      <p className="mt-2 font-term text-xs text-[var(--dim)]">Sensores disparados: {strikes}/3 · Casas na rota: {path.length}</p>
    </div>
  );
}

/* 5 — Limpar os logs: selecione só as linhas comprometedoras. */
const LOG_LINES: { text: string; bad: boolean }[] = [
  { text: "23:04 login usuario.kagami — estação 12 (rotina)", bad: false },
  { text: "23:11 sessão sem dono — perímetro, assinatura desconhecida", bad: true },
  { text: "23:15 backup automático do RH concluído", bad: false },
  { text: "23:19 leitura em massa: servidor de RH / salários", bad: true },
  { text: "23:22 troca de turno da segurança registrada", bad: false },
  { text: "23:27 escalação de privilégio: usuário → admin (sem ticket)", bad: true },
  { text: "23:31 e-mail interno: cardápio do refeitório", bad: false },
  { text: "23:36 acesso ao cofre — credencial fora do horário", bad: true },
];
function Logs(props: Props) {
  const [selected, setSelected] = useState<Set<number>>(new Set());
  function toggle(i: number) {
    props.blip("tap");
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }
  function submit() {
    let right = 0;
    let wrong = 0;
    LOG_LINES.forEach((line, i) => {
      if (line.bad && selected.has(i)) right += 1;
      if (!line.bad && selected.has(i)) wrong += 1;
    });
    const score = Math.max(0, (right - wrong) / 4);
    props.blip(right >= 3 && wrong <= 1 ? "good" : "bad");
    props.onDone({ success: right >= 3 && wrong <= 1, perfect: right === 4 && wrong === 0, score });
  }
  return (
    <div>
      <p className="text-[15px] leading-snug text-[var(--dim)]">
        A auditoria vem aí. Selecione <strong className="text-[var(--text)]">só as linhas que te comprometem</strong> —
        apagar linha inocente também chama atenção.
      </p>
      {!props.noTimer && (
        <div className="mt-3">
          <TimerBar seconds={35 + props.attrValue * 5} running onTimeout={submit} />
        </div>
      )}
      <div className="mt-3 grid gap-2">
        {LOG_LINES.map((line, i) => (
          <button
            key={line.text}
            type="button"
            aria-pressed={selected.has(i)}
            onClick={() => toggle(i)}
            className={`clip-corner-sm min-h-[44px] border px-3 py-2 text-left font-term text-[13px] leading-snug ${
              selected.has(i)
                ? "border-[var(--accent)] bg-[#2a0f2e] text-white"
                : "border-[var(--border)] bg-[#0d0820] text-[#b9f6ff]"
            }`}
          >
            {selected.has(i) ? "✕ " : "▢ "}
            {line.text}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={submit}
        className="clip-corner sticky bottom-0 mt-4 min-h-[56px] w-full bg-[var(--accent)] px-4 py-3 text-lg font-bold tracking-widest text-white shadow-[0_-8px_24px_rgba(0,0,0,0.6)]"
      >
        APAGAR SELECIONADAS 消去 ({selected.size})
      </button>
    </div>
  );
}

/* 6 — Spoofing: combine assinatura, voz e crachá dos fragmentos do recon. */
const SPOOF_STEPS: { title: string; clue: string; options: { text: string; good: boolean }[] }[] = [
  {
    title: "Assinatura de rede",
    clue: "Recon: funcionários da Kagami assinam com chave corporativa rotativa, nunca com nome pessoal.",
    options: [
      { text: "Chave corporativa rotativa do turno da noite", good: true },
      { text: "Seu codinome de runner, para assinar a obra", good: false },
      { text: "Sem assinatura nenhuma", good: false },
    ],
  },
  {
    title: "Voz / padrão de digitação",
    clue: "Recon: a recepcionista entrega a rotina — quem trabalha até tarde digita devagar e usa atalhos antigos.",
    options: [
      { text: "Ritmo rápido de runner, macros de invasão", good: false },
      { text: "Ritmo cansado de funcionário, atalhos antigos", good: true },
      { text: "Silêncio total, nenhum padrão", good: false },
    ],
  },
  {
    title: "Crachá / credencial",
    clue: "Recon: crachá válido tem foto, nível de acesso e horário plausível para o turno.",
    options: [
      { text: "Crachá de diretor às 3h da manhã", good: false },
      { text: "Crachá clonado de funcionário do turno, horário plausível", good: true },
      { text: "Crachá de visitante vencido", good: false },
    ],
  },
];
function Spoof(props: Props) {
  const [step, setStep] = useState(0);
  const [score, setScore] = useState(0);
  const current = SPOOF_STEPS[step];
  function pick(good: boolean) {
    props.blip(good ? "good" : "bad");
    const nextScore = score + (good ? 1 : 0);
    setScore(nextScore);
    if (step >= SPOOF_STEPS.length - 1) {
      props.onDone({ success: nextScore >= 2, perfect: nextScore === 3, score: nextScore / 3 });
    } else setStep(step + 1);
  }
  if (!current) return null;
  return (
    <div>
      <Progress value={step} max={3} label="MONTANDO A IDENTIDADE" />
      <p className="font-bold">{current.title}</p>
      <p className="mt-1 border-l-2 border-[var(--cyan)] bg-[#0a2436] px-3 py-2 text-sm leading-snug text-[#d9f6ff]">
        {current.clue}
      </p>
      <div className="mt-3 grid gap-2">
        {current.options.map((o) => (
          <button
            key={o.text}
            type="button"
            onClick={() => pick(o.good)}
            className="clip-corner-sm min-h-[56px] border border-[var(--border)] bg-[var(--surface)] p-3 text-left text-[15px] leading-snug active:border-[var(--cyan)]"
          >
            {o.text}
          </button>
        ))}
      </div>
      <p className="mt-3 font-term text-xs text-[var(--dim)]">Fragmentos corretos: {score} · 2 de 3 para o spoof convencer</p>
    </div>
  );
}

/* 7 — Fuga na cidade: escolhas rápidas encadeadas. */
const FUGA_STEPS: { title: string; options: { text: string; good: boolean }[] }[] = [
  {
    title: "Drone na esquina! Para onde?",
    options: [
      { text: "Beco das lanternas — cobertura e multidão", good: true },
      { text: "Avenida aberta, correndo em linha reta", good: false },
    ],
  },
  {
    title: "Checkpoint à frente!",
    options: [
      { text: "Pular a catraca do metrô e sumir no vagão", good: true },
      { text: "Parar e mostrar o crachá falso", good: false },
    ],
  },
  {
    title: "Telhado ou rua?",
    options: [
      { text: "Telhado — a Miku já mapeou as rotas", good: true },
      { text: "Rua principal, sob as câmeras", good: false },
    ],
  },
  {
    title: "Última fresta!",
    options: [
      { text: "Mergulhar no tráfego da Liberdade e virar multidão", good: true },
      { text: "Voltar para o bar da Yuna", good: false },
    ],
  },
];
function Fuga(props: Props) {
  const [step, setStep] = useState(0);
  const [score, setScore] = useState(0);
  const current = FUGA_STEPS[step];
  function pick(good: boolean) {
    props.blip(good ? "good" : "bad");
    const nextScore = score + (good ? 1 : 0);
    setScore(nextScore);
    if (step >= FUGA_STEPS.length - 1) {
      props.onDone({ success: nextScore >= 3, perfect: nextScore === 4, score: nextScore / 4 });
    } else setStep(step + 1);
  }
  if (!current) return null;
  return (
    <div>
      <Progress value={step} max={4} label={`FUGA · ACERTOS ${score}`} />
      {!props.noTimer && (
        <TimerBar
          key={step}
          seconds={6 + props.attrValue}
          running
          onTimeout={() => pick(false)}
        />
      )}
      <p className="text-xl font-bold">{current.title}</p>
      <div className="mt-3 grid gap-2">
        {current.options.map((o) => (
          <button
            key={o.text}
            type="button"
            onClick={() => pick(o.good)}
            className="clip-corner min-h-[64px] border border-[var(--border)] bg-[var(--surface)] p-4 text-left text-[16px] font-semibold leading-snug active:border-[var(--accent)]"
          >
            {o.text}
          </button>
        ))}
      </div>
      <p className="mt-3 font-term text-xs text-[var(--dim)]">3 de 4 rotas certas para sumir na cidade</p>
    </div>
  );
}
