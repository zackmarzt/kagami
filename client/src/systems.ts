// KAGAMI 3.0 — sistemas destilados do estudo do Cyberpunk 2020 (palavras e
// nomes próprios do universo Kagami): loadout de programas com memória (MU) e
// ruído, rota de entrada, humanidade/empatia, bestiário de defesas,
// screamsheet, reputação nomeada, lifepath, verbos de role, estilo e sorte.
import type { GameState } from "./story";

// ---------- Programas / loadout ----------
export interface ProgramDef {
  id: string;
  name: string;
  jp: string;
  kind: string;
  mu: number;
  noise: 0 | 1 | 2; // 0 silencioso, 1 médio, 2 barulhento
  icon: string;
  desc: string;
  price: number;
}
export const NOISE_LABEL = ["silencioso 静", "médio 中", "BARULHENTO 騒"];
export const PROGRAMS: ProgramDef[] = [
  {
    id: "seda",
    name: "Verme de Seda",
    jp: "絹虫",
    kind: "Intrusão silenciosa",
    mu: 2,
    noise: 0,
    icon: "🪱",
    desc: "Intrusão lenta e muda: +1 em Hack silencioso e amortece o rastro das ações barulhentas (−5).",
    price: 600,
  },
  {
    id: "martelo",
    name: "Martelo de Neon",
    jp: "霓鎚",
    kind: "Intrusão pesada",
    mu: 3,
    noise: 2,
    icon: "🔨",
    desc: "+2 em testes de Hack na rede — mas cada uso acorda a casa: +8 de rastro. Potência × discrição.",
    price: 900,
  },
  {
    id: "escudo",
    name: "Guarda-Chuva de Vidro",
    jp: "硝子傘",
    kind: "Proteção",
    mu: 2,
    noise: 0,
    icon: "☂️",
    desc: "Amortece o feedback do ICE: dano de Integridade na rede −1.",
    price: 700,
  },
  {
    id: "pele",
    name: "Pele de Fumaça",
    jp: "煙肌",
    kind: "Evasão",
    mu: 2,
    noise: 0,
    icon: "🌫️",
    desc: "Sua assinatura escorrega: ganhos de rastro na rede reduzidos em ~30%.",
    price: 700,
  },
  {
    id: "nariz",
    name: "Nariz de Cobre",
    jp: "銅鼻",
    kind: "Detecção",
    mu: 1,
    noise: 0,
    icon: "👃",
    desc: "Fareja defesas antes de tropeçar nelas: revela o bestiário inteiro e +1 de Sangue Frio na rede.",
    price: 500,
  },
  {
    id: "chave-papel",
    name: "Chave de Papel",
    jp: "紙鍵",
    kind: "Decriptação",
    mu: 2,
    noise: 1,
    icon: "🗝️",
    desc: "+2 em Hack difícil (CD 13+) — cofre e escalação são o quintal dela.",
    price: 800,
  },
  {
    id: "mao-longa",
    name: "Mão Longa",
    jp: "長手",
    kind: "Controlador",
    mu: 2,
    noise: 1,
    icon: "🦾",
    desc: "Comanda o mundo físico pela rede: câmeras, elevadores, outdoors. A run vaza para a rua.",
    price: 800,
  },
  {
    id: "lamina",
    name: "Lâmina Curta",
    jp: "短刃",
    kind: "Anti-IC",
    mu: 3,
    noise: 1,
    icon: "🗡️",
    desc: "+2 em Reflexo na rede: corta programa caçador no timing, não na força.",
    price: 900,
  },
  {
    id: "origami-prog",
    name: "Origami Assinado",
    jp: "折紙",
    kind: "Utilidade / Estilo",
    mu: 1,
    noise: 0,
    icon: "🦢",
    desc: "Deixa sua marca dobrada em papel de luz: escolhas de Estilo rendem +1 extra.",
    price: 400,
  },
];
export const programById = (id: string) => PROGRAMS.find((p) => p.id === id);
export const STARTER_PROGRAMS: Record<string, string[]> = {
  netrunner: ["seda", "nariz"],
  fantasma: ["pele", "origami-prog"],
  solo: ["lamina", "escudo"],
};
export function loadoutMu(loadout: string[]): number {
  return loadout.reduce((sum, id) => sum + (programById(id)?.mu ?? 0), 0);
}

// ---------- Rota de entrada ----------
export interface RouteDef {
  id: string;
  name: string;
  jp: string;
  desc: string;
  trace: number;
  clock: number;
  cost: number;
  hunter: number;
  lockHint?: string;
  requiresProgram?: string;
  requiresItem?: string;
}
export const ROUTES: RouteDef[] = [
  {
    id: "direta",
    name: "Linha direta da Paulista",
    jp: "直線",
    desc: "Um salto só, pelo link mais forte da cidade. Rápido — e todo mundo ouve a porta bater.",
    trace: 12,
    clock: 10,
    cost: 0,
    hunter: 1,
  },
  {
    id: "proxy",
    name: "Proxy da Liberdade → link fraco",
    jp: "迂回",
    desc: "A volta clássica dos runners da Liberdade: links fracos, baratos de rastrear, lentos de atravessar.",
    trace: 3,
    clock: 35,
    cost: 400,
    hunter: 0,
  },
  {
    id: "mortos",
    name: "Saltos por nós mortos",
    jp: "墓場",
    desc: "Cemitério de servidores esquecidos. Ninguém vigia o que já morreu — mas exige o Verme de Seda no deck.",
    trace: 0,
    clock: 55,
    cost: 800,
    hunter: 0,
    requiresProgram: "seda",
    lockHint: "Exige o Verme de Seda equipado no loadout",
  },
  {
    id: "corpo",
    name: "Linha corporativa roubada",
    jp: "企業線",
    desc: "Entrar pelo cano oficial com o crachá clonado. Confortável — e sua assinatura fica no livro de visitas deles.",
    trace: 6,
    clock: 15,
    cost: 0,
    hunter: 2,
    requiresItem: "cracha",
    lockHint: "Exige o crachá clonado do saguão",
  },
];

// ---------- Bestiário de defesas ----------
export interface DefenseDef {
  id: string;
  name: string;
  jp: string;
  icon: string;
  klass: string;
  behavior: string;
  counter: string;
  where: string;
  nodes: string[];
}
export const DEFENSES: DefenseDef[] = [
  {
    id: "vigia",
    name: "Vigia de Vidro",
    jp: "見張り",
    icon: "👁️",
    klass: "Detecção / alarme",
    behavior: "Varre em ciclos e avisa. Não morde — mas quem ele avisa, morde. Tem ponto cego entre um ciclo e outro.",
    counter: "Paciência no ponto cego, spoof de tráfego legítimo ou assinatura falsa.",
    where: "Perímetro e DMZ da Kagami",
    nodes: ["dmz", "dmz_falha", "abordagem", "entrada_fantasma", "entrada_social", "entrada_forca"],
  },
  {
    id: "cao-rastro",
    name: "Cão de Rastro",
    jp: "追跡犬",
    icon: "🐕",
    klass: "Detecção + rastreio",
    behavior: "Fareja assinatura e segue o cheiro pelos logs. Cada barulho seu vira pegada que ele não esquece.",
    counter: "Apagar ou envenenar logs, Pele de Fumaça, mudar de assinatura no meio do caminho.",
    where: "RH, escalação e arquivo de logs",
    nodes: ["rh", "rh_aiko", "escalacao", "escalacao_falha", "logs"],
  },
  {
    id: "mandibula",
    name: "Mandíbula",
    jp: "顎",
    icon: "🦷",
    klass: "Anti-pessoal — corta a linha",
    behavior: "Detecta, rastreia e morde o cabo: bloqueia o jack-out e cobra em carne. É o ICE negro do cofre.",
    counter: "Katana quebra-ICE, credencial humana, ritmo lento — ou negociar com quem segura a coleira.",
    where: "Cofre e corredor da Reika",
    nodes: ["cofre", "cofre_falha", "reika_encontro", "reika_fuga", "reika_espelhada"],
  },
  {
    id: "que-espera",
    name: "O Que Espera",
    jp: "待つ者",
    icon: "🌑",
    klass: "Anti-pessoal persistente",
    behavior: "Aprende sua assinatura entre runs e espera o próximo login — por anos, se precisar — repetindo seu nome no escuro da rede.",
    counter: "Rota limpa, logs apagados, assinatura trocada. Ou encarar ele de frente e enganar o faro.",
    where: "Onde quer que você logue de novo",
    nodes: ["nucleo", "fuga_falha"],
  },
];
export function defenseForNode(nodeId: string): DefenseDef | undefined {
  return DEFENSES.find((d) => d.nodes.includes(nodeId));
}

// ---------- Humanidade ----------
export type HumanityBand = "quente" | "neutro" | "frio" | "vidro";
export function humanityBand(h: number): HumanityBand {
  if (h >= 65) return "quente";
  if (h >= 40) return "neutro";
  if (h >= 21) return "frio";
  return "vidro";
}
export const HUMANITY_LABEL: Record<HumanityBand, string> = {
  quente: "Coração quente 心",
  neutro: "Humano o bastante 人",
  frio: "Esfriando 寒",
  vidro: "Olhar de vidro 硝子",
};
export function mikuThermometer(h: number): string | null {
  const band = humanityBand(h);
  if (band === "vidro")
    return "Parceiro… você está falando de gente como quem fala de ativo. Eu ouvi. Eu sempre ouço. Volta pra mim um pouco?";
  if (band === "frio")
    return "Você chamou a Aiko de «ativo» agora. Duas vezes. O cromo está falando mais alto que você — eu percebo antes de você, lembra?";
  if (band === "quente")
    return "Seu coração continua quente no meio de tanta máquina. É isso que o modelo deles nunca acerta em você.";
  return null;
}

// ---------- Dificuldade nomeada ----------
export function dcName(dc: number): string {
  if (dc <= 10) return "Fácil";
  if (dc <= 12) return "Médio";
  if (dc <= 14) return "Difícil";
  return "Quase impossível";
}

// ---------- Reputação nomeada ----------
export interface TitleDef { id: string; title: string; jp: string; test: (s: GameState) => boolean }
export const TITLES: TitleDef[] = [
  { id: "assinou", title: "O que assinou a invasão da Kagami", jp: "署名", test: (s) => !!s.flags["assinou_obra"] },
  { id: "fantasma-contorno", title: "Fantasma de contorno", jp: "幽霊", test: (s) => !!s.flags["logs_apagados"] },
  { id: "voltou-inocente", title: "O que voltou pelo inocente", jp: "償い", test: (s) => !!s.flags["salvou_teo"] },
  { id: "perguntou-chave", title: "O que perguntou à chave humana", jp: "人間", test: (s) => !!s.flags["aiko_aliada"] },
  { id: "voz-3h", title: "A voz que a Aiko ouve às 3h", jp: "恐怖", test: (s) => !!s.flags["aiko_ameacada"] },
  { id: "guardiao", title: "Guardião da Liberdade", jp: "守護", test: (s) => !!s.flags["guardioes_rua"] },
  { id: "padrao-reika", title: "O padrão que a caçadora respeita", jp: "狩人", test: (s) => !!s.flags["reika_respeito"] },
  { id: "fragmento", title: "O que soltou um pedaço do espelho", jp: "解放", test: (s) => !!s.flags["fragmento_livre"] },
  { id: "estilo", title: "Estilo acima de substância", jp: "様式", test: (s) => (s.style ?? 0) >= 5 },
  { id: "coracao-quente", title: "Coração quente em cidade fria", jp: "心", test: (s) => (s.humanity ?? 60) >= 80 },
  { id: "olhar-vidro", title: "Olhar de vidro", jp: "硝子", test: (s) => (s.humanity ?? 60) <= 25 },
  { id: "nome-cao", title: "O nome que o cão repete", jp: "待つ者", test: (s) => (s.hunter ?? 0) >= 2 },
  { id: "podres", title: "O que tem os podres dos diretores", jp: "名簿", test: (s) => s.inventory.includes("dados-rh") },
  { id: "recusou-espelhada", title: "O que escolheu a Miku de verdade", jp: "信頼", test: (s) => !!s.flags["recusou_espelhada"] },
];
export function earnedTitles(s: GameState): TitleDef[] {
  return TITLES.filter((t) => t.test(s));
}

// ---------- Lifepath ----------
export interface LifepathOption {
  id: string;
  label: string;
  desc: string;
  flag: string;
  item?: string;
  humanity?: number;
  style?: number;
  credits?: number;
  repRua?: number;
  repCorpo?: number;
  mikuTrust?: number;
}
export interface LifepathQuestion {
  id: string;
  question: string;
  jp: string;
  options: LifepathOption[];
}
export const LIFEPATH: LifepathQuestion[] = [
  {
    id: "origem-vida",
    question: "De onde você veio em Neo-São Paulo?",
    jp: "出身",
    options: [
      { id: "becos", label: "Becos da Liberdade", desc: "Lanterna, lámen e código aprendido em terminal emprestado. A rua te criou.", flag: "life_becos", repRua: 1, humanity: 4 },
      { id: "arcologia", label: "Condomínio-arcologia corpo", desc: "Ar filtrado, escola da empresa, futuro planejado — até você pular o muro.", flag: "life_arcologia", repCorpo: 1, credits: 400, humanity: -4 },
      { id: "periferia", label: "Periferia e mototáxi", desc: "Você conhece cada atalho da cidade porque já entregou de tudo nela.", flag: "life_periferia", style: 1, humanity: 2 },
    ],
  },
  {
    id: "pessoa",
    question: "Quem é a sua pessoa?",
    jp: "大切な人",
    options: [
      { id: "irma", label: "Sua irmã, que não sabe de nada", desc: "Ela acha que você trabalha com «suporte técnico». Você protege essa mentira com a vida.", flag: "life_irma", humanity: 6 },
      { id: "mentor", label: "Um mentor que sumiu", desc: "O velho que te ensinou a invadir desapareceu há dois anos. Sem corpo, sem despedida.", flag: "life_mentor", humanity: 2 },
      { id: "ninguem", label: "Ninguém. A Miku é a primeira", desc: "Antes dela, silêncio. É por isso que a voz no implante pesa tanto.", flag: "life_ninguem", mikuTrust: 1, humanity: -2 },
    ],
  },
  {
    id: "valor",
    question: "O que você mais valoriza?",
    jp: "価値",
    options: [
      { id: "liberdade", label: "Liberdade", desc: "Nenhuma coleira, nem dourada. Prefere pobre e solto a rico e previsto.", flag: "life_liberdade", style: 1 },
      { id: "lealdade", label: "Lealdade", desc: "Quem anda com você, você não entrega. Nem por quarenta mil.", flag: "life_lealdade", humanity: 4 },
      { id: "nunca-fome", label: "Nunca mais passar fome", desc: "Você já dormiu com o estômago doendo. Dinheiro, pra você, é memória corporal.", flag: "life_fome", credits: 300 },
    ],
  },
  {
    id: "objeto",
    question: "Seu objeto mais querido?",
    jp: "宝物",
    options: [
      { id: "origami", label: "Um origami de papel de verdade", desc: "Papel é luxo em 2087. Alguém dobrou esse pássaro pra você, à mão.", flag: "life_origami", item: "origami-papel", humanity: 4, style: 1 },
      { id: "foto", label: "Chip com a foto da família", desc: "Rostos que a cidade já levou, guardados num chip que você nunca conecta em nada.", flag: "life_foto", item: "foto-familia", humanity: 4 },
      { id: "chave", label: "Uma chave analógica sem fechadura", desc: "Metal frio, dentes gastos. Você não sabe o que ela abre. Um dia, talvez.", flag: "life_chave", item: "chave-analogica", style: 1 },
    ],
  },
  {
    id: "inimigo",
    question: "Quem — ou o que — te marcou?",
    jp: "敵",
    options: [
      { id: "exchefe", label: "O ex-chefe da Kagami que te demitiu", desc: "Ele assinou sua demissão sorrindo. Hoje ele anda pelo saguão da torre como se fosse dono.", flag: "life_exchefe", humanity: -2 },
      { id: "agiota", label: "Uma dívida com o agiota do mercado", desc: "Juros que crescem no escuro. O mercado negro sabe seu nome por outro motivo.", flag: "life_agiota", credits: -200 },
      { id: "abandonado", label: "O runner que te deixou pra trás", desc: "Numa run antiga, ele cortou o cabo e sumiu. Você aprendeu: parceiro de verdade não corta cabo.", flag: "life_abandonado", mikuTrust: 1 },
    ],
  },
];
export function applyLifepath(state: GameState, answers: Record<string, string>): GameState {
  const s: GameState = {
    ...state,
    flags: { ...state.flags, lifepath_feito: true },
    inventory: [...state.inventory],
    rep: { ...state.rep },
    lifepath: { ...answers },
    humanity: state.humanity ?? 60,
    style: state.style ?? 0,
  };
  for (const q of LIFEPATH) {
    const opt = q.options.find((o) => o.id === answers[q.id]);
    if (!opt) continue;
    s.flags[opt.flag] = true;
    if (opt.item && !s.inventory.includes(opt.item)) s.inventory.push(opt.item);
    if (opt.humanity) s.humanity = Math.max(0, Math.min(100, (s.humanity ?? 60) + opt.humanity));
    if (opt.style) s.style = (s.style ?? 0) + opt.style;
    if (opt.credits) s.credits = Math.max(0, s.credits + opt.credits);
    if (opt.repRua) s.rep.rua += opt.repRua;
    if (opt.repCorpo) s.rep.corpo += opt.repCorpo;
    if (opt.mikuTrust) s.mikuTrust += opt.mikuTrust;
  }
  s.chronicle = [...s.chronicle, "Seu passado entrou na rede com você — e passado, em Neo-São Paulo, sempre cobra."];
  return s;
}
export function lifepathSummary(s: GameState): string[] {
  const out: string[] = [];
  for (const q of LIFEPATH) {
    const opt = q.options.find((o) => o.id === s.lifepath?.[q.id]);
    if (opt) out.push(opt.label);
  }
  return out;
}

// ---------- Screamsheet ----------
export interface Screamsheet { edition: string; headlines: { title: string; sub: string }[] }
export function screamsheetFor(s: GameState, chapter: string): Screamsheet {
  const f = s.flags;
  const headlines: { title: string; sub: string }[] = [];
  if (chapter.includes("Capítulo 2")) {
    headlines.push({
      title: "KAGAMI TROCA EQUIPE DE SEGURANÇA PELA TERCEIRA VEZ",
      sub: "«Reestruturação», diz a assessoria. A rua traduz: medo. Algo no cofre vale mais que a folha de pagamento.",
    });
    if (f["viu_vigia"])
      headlines.push({ title: "VIGIA DE TERNO SECO FOTOGRAFA BARES DA LIBERDADE", sub: "Moradores relatam retina fotográfica rondando o Lanterna Vermelha. A corpo está nervosa." });
    if (f["life_agiota"])
      headlines.push({ title: "AGIOTA DO MERCADO NEGRO COBRA NA SEMANA QUE VEM", sub: "Fontes do beco dizem que um runner conhecido está na lista. Juros não dormem." });
    headlines.push({ title: "CHUVA E NEON: O FIM DE SEMANA NA LIBERDADE", sub: "Lámen, lanternas e o torii holográfico aceso até o amanhecer." });
  } else if (chapter.includes("Capítulo 3")) {
    headlines.push({
      title: s.trace >= 40 ? "ALERTA SILENCIOSO NA TORRE KAGAMI" : "NOITE CALMA NA PAULISTA VERTICAL",
      sub:
        s.trace >= 40
          ? "Sistemas internos registraram anomalia. A Kagami nega. A Kagami sempre nega primeiro."
          : "Nenhum incidente reportado. Os modelos da Kagami preveem uma noite sem surpresas. Os modelos erram.",
    });
    if (f["assinou_obra"] || (s.style ?? 0) >= 4)
      headlines.push({ title: "UM NOME NOVO NOS BECOS", sub: "Grafite fresco e sussurro em bar: a rua está aprendendo a assinar junto." });
    if ((s.hunter ?? 0) >= 1)
      headlines.push({ title: "PROGRAMA CAÇADOR ACORDA NA REDE", sub: "Runners relatam uma presença que repete nomes no escuro. «Ele espera você logar de novo», diz um veterano." });
    headlines.push({ title: "AÇÕES DA KAGAMI OSCILAM ANTES DA MIGRAÇÃO DO COFRE", sub: "Analistas culpam o clima. A rua culpa o que está dentro do cofre." });
  } else if (chapter.includes("Capítulo 4")) {
    headlines.push({
      title: "COMANDANTE REIKA MORI ASSUME A NOITE NA TORRE",
      sub: "A caçadora oficial de runners foi vista no saguão. Quem estiver dentro da rede, que reze em código.",
    });
    if (f["aiko_aliada"])
      headlines.push({ title: "ANALISTA DA KAGAMI SORRI NO ELEVADOR", sub: "Colegas estranham: Aiko Tanaka, três promoções negadas, parecia… livre." });
    if (f["aiko_ameacada"])
      headlines.push({ title: "FUNCIONÁRIA PRESTA DEPOIMENTO NA MADRUGADA", sub: "Segurança interna ouve analista sobre ameaça e token roubado. A Kagami monta o quebra-cabeça." });
    if (f["assinatura_falsa"])
      headlines.push({ title: "RUNNER DE ENTREGAS PROCURADO PELA KAGAMI", sub: "Téo, 19, sumiu depois que a corpo bateu na porta da mãe dele. A rua jura que ele é inocente." });
    headlines.push({ title: "O ESPELHO: O QUE A KAGAMI GUARDA NO COFRE?", sub: "Modelo que prevê gente, dizem. Quem prevê, governa sem precisar mandar." });
  } else if (chapter.includes("Capítulo 5") || chapter.includes("Epílogo")) {
    headlines.push({
      title: f["assinou_obra"]
        ? "INVASÃO ASSINADA: A RUA JÁ SABE O NOME"
        : f["logs_apagados"]
          ? "INVASÃO FANTASMA: AUDITORIA DESENHA UM CONTORNO"
          : "KAGAMI CONFIRMA «INCIDENTE» E CULPA O CLIMA",
      sub: "O cofre foi aberto na madrugada da migração. Ações caem. Quem assinou? Quem apagou? Quem lucra?",
    });
    if (f["fragmento_livre"])
      headlines.push({ title: "FRAGMENTO ESTRANHO PREVÊ COISAS PEQUENAS NA REDE ABERTA", sub: "Ele acerta o trânsito e erra de propósito. A cidade adotou o bichinho." });
    if (f["guardioes_rua"])
      headlines.push({ title: "GUARDIÕES DA LIBERDADE SE ORGANIZAM", sub: "Vendedores, entregadores e informantes guardam o que a corpo não alcança." });
    const titles = earnedTitles(s);
    if (titles.length > 0)
      headlines.push({
        title: `REPUTAÇÃO: «${titles[titles.length - 1]!.title.toUpperCase()}»`,
        sub: "Em Neo-São Paulo, reputação não é número. É o nome que a rua te dá — e cobra.",
      });
    headlines.push({ title: "AMANHECER NA LIBERDADE", sub: "A chuva para. O neon apaga. Quem sobreviveu à noite decide o que fazer com o futuro." });
  } else {
    headlines.push({ title: "NEO-SÃO PAULO, 2087", sub: "Chuva fina, neon grosso e uma megacorporação com medo do próprio espelho." });
  }
  return { edition: `SCREAMSHEET 新聞 — ${chapter}`, headlines: headlines.slice(0, 4) };
}

// ---------- Verbos de role ----------
export const ROLE_VERB: Record<string, { name: string; jp: string; desc: string }> = {
  netrunner: { name: "Interface", jp: "接続", desc: "Só você comanda a rede de verdade: reescreve um nó sem teste, 1× por capítulo." },
  fantasma: { name: "Conheço um cara", jp: "人脈", desc: "Em todo lugar tem alguém que te deve um favor. Destrava contato/rota sem teste, 1× por capítulo." },
  solo: { name: "Presença / Família da rua", jp: "家族", desc: "A rua aparece quando você chama — ou o medo aparece quando você entra. 1× por capítulo." },
};

// ---------- Perícias-tags ----------
export const SKILL_LABEL: Record<string, string> = {
  spoofing: "Spoofing",
  forense: "Forense de Logs",
  "mao-firme": "Mão Firme",
  "leitura-fria": "Leitura Fria",
  "engenharia-social": "Engenharia Social",
};
