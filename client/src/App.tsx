// KAGAMI RPG (campanha "Chuva e Neon", commit d82a0fb de
// github.com/zackmarzt/kagami, sincronizado em 18/12/2026) com as artes
// refeitas pela Miku em 18/12/2026 a pedido do Zack ("você faz muito melhor
// as artes, pode refazer e substituir as artes no jogo").
//
// O jogo continua sendo o kagami.html do repositório: história, sistemas,
// textos e saves (localStorage, prefixo "kagami.rpg.") exatamente como
// estavam. O que mudou foi só a apresentação:
//   - artes novas em client/src/assets/rpg/ (arte-chave vertical, 12
//     retratos, 8 fundos de local e 6 CGs), geradas a partir da identidade
//     visual da versão 3.0 e entregues ao jogo em window.__KAGAMI_ART__;
//   - as funções de ilustração do arquivo (art, localArt, portrait,
//     illustration, miku) passaram a usar essas imagens no lugar dos
//     SVG/gradientes, e o layout ocupa a tela inteira no celular.
//
// Glass Neon (21/12/2026): camada final de CSS no kagami.html.txt aplica
// vidro translúcido com blur contido e borda neon em todas as telas
// (batalha, HUD, menus, criação, história, escolhas, códex, saves e
// caderno), mantendo tipografia editorial e legibilidade do texto longo.
//
// Adaptação ao runtime do Space: o <style>, o markup do <body> e os dois
// <script> do arquivo são injetados na página do Space, na mesma ordem.
// A versão 3.0 continua no Space para rollback (App-3.0.tsx.bak, story.ts,
// minigames.tsx, systems.ts e as actions do servidor, intactos).
import { useEffect, useRef } from "react";
import kagamiHtml from "./kagami.html.txt" with { type: "text" };

import chaveRpg from "./assets/rpg/chave-rpg.webp";
import pMiku from "./assets/rpg/p-miku.webp";
import pMikuTensa from "./assets/rpg/p-miku-tensa.webp";
import pEspelhada from "./assets/rpg/p-espelhada.webp";
import pReika from "./assets/rpg/p-reika.webp";
import pYuna from "./assets/rpg/p-yuna.webp";
import pKenji from "./assets/rpg/p-kenji.webp";
import pHana from "./assets/rpg/p-hana.webp";
import pSora from "./assets/rpg/p-sora.webp";
import pAiko from "./assets/rpg/p-aiko.webp";
import pCida from "./assets/rpg/p-cida.webp";
import pTeo from "./assets/rpg/p-teo.webp";
import pBento from "./assets/rpg/p-bento.webp";
import bgLiberdade from "./assets/rpg/bg-liberdade.webp";
import bgMercado from "./assets/rpg/bg-mercado.webp";
import bgClinica from "./assets/rpg/bg-clinica.webp";
import bgLobby from "./assets/rpg/bg-lobby.webp";
import bgBar from "./assets/rpg/bg-bar.webp";
import bgRede from "./assets/rpg/bg-rede.webp";
import bgTorre from "./assets/rpg/bg-torre.webp";
import bgCapsula from "./assets/rpg/bg-capsula.webp";
import cgChave from "./assets/rpg/cg-chave.webp";
import cgCofre from "./assets/rpg/cg-cofre.webp";
import cgEspelhada from "./assets/rpg/cg-espelhada.webp";
import cgFuga from "./assets/rpg/cg-fuga.webp";
import cgFusao from "./assets/rpg/cg-fusao.webp";
import cgAmanhecer from "./assets/rpg/cg-amanhecer.webp";
// Avatares 2.5D da arena (2026-12-20, aprovados pelo Zack a partir do
// mockup do anúncio da skill): corpo inteiro sobre fundo preto, fundidos
// ao palco com mix-blend-mode:screen. 3 arquétipos, 7 inimigos, Miku.
import avRunnerNetrunner from "./assets/rpg/av-runner-netrunner.webp";
import avRunnerSolo from "./assets/rpg/av-runner-solo.webp";
import avRunnerFantasma from "./assets/rpg/av-runner-fantasma.webp";
import avFoeStreet from "./assets/rpg/av-foe-street.webp";
import avFoeNetwork from "./assets/rpg/av-foe-network.webp";
import avFoeLacre from "./assets/rpg/av-foe-lacre.webp";
import avFoePorta from "./assets/rpg/av-foe-porta.webp";
import avFoeCao from "./assets/rpg/av-foe-cao.webp";
import avFoeMandibula from "./assets/rpg/av-foe-mandibula.webp";
import avFoeEspera from "./assets/rpg/av-foe-espera.webp";
import avMikuHolo from "./assets/rpg/av-miku-holo.webp";

const ART: Record<string, string> = {
  chave: chaveRpg,
  "p-miku": pMiku,
  "p-miku-tensa": pMikuTensa,
  "p-espelhada": pEspelhada,
  "p-reika": pReika,
  "p-yuna": pYuna,
  "p-kenji": pKenji,
  "p-hana": pHana,
  "p-sora": pSora,
  "p-aiko": pAiko,
  "p-cida": pCida,
  "p-teo": pTeo,
  "p-bento": pBento,
  "bg-liberdade": bgLiberdade,
  "bg-mercado": bgMercado,
  "bg-clinica": bgClinica,
  "bg-lobby": bgLobby,
  "bg-bar": bgBar,
  "bg-rede": bgRede,
  "bg-torre": bgTorre,
  "bg-capsula": bgCapsula,
  "cg-chave": cgChave,
  "cg-cofre": cgCofre,
  "cg-espelhada": cgEspelhada,
  "cg-fuga": cgFuga,
  "cg-fusao": cgFusao,
  "cg-amanhecer": cgAmanhecer,
  "av-runner-netrunner": avRunnerNetrunner,
  "av-runner-solo": avRunnerSolo,
  "av-runner-fantasma": avRunnerFantasma,
  "av-foe-street": avFoeStreet,
  "av-foe-network": avFoeNetwork,
  "av-foe-lacre": avFoeLacre,
  "av-foe-porta": avFoePorta,
  "av-foe-cao": avFoeCao,
  "av-foe-mandibula": avFoeMandibula,
  "av-foe-espera": avFoeEspera,
  "av-miku-holo": avMikuHolo,
};

function parts(html: string): { css: string; body: string; scripts: string[] } {
  const css = html.match(/<style>([\s\S]*?)<\/style>/)?.[1] ?? "";
  const bodyStart = html.indexOf("<body");
  const bodyOpenEnd = html.indexOf(">", bodyStart) + 1;
  const firstScript = html.indexOf("<script>", bodyOpenEnd);
  const body = html.slice(bodyOpenEnd, firstScript);
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
    (match) => match[1] ?? "",
  );
  return { css, body, scripts };
}

export function App() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || host.dataset.kagamiMounted === "1") return;
    host.dataset.kagamiMounted = "1";

    // As artes precisam existir antes de os scripts do jogo rodarem.
    (window as unknown as { __KAGAMI_ART__: Record<string, string> }).__KAGAMI_ART__ =
      ART;

    const { css, body, scripts } = parts(kagamiHtml);
    const style = document.createElement("style");
    style.dataset.kagami = "rpg";
    style.textContent =
      css +
      `\n:root{--art-rede:url("${bgRede}");--art-liberdade:url("${bgLiberdade}")}`;
    document.head.appendChild(style);

    host.innerHTML = body;

    // Hero: a arte-chave vertical no lugar do céu vetorial.
    const sky = host.querySelector("svg.sky");
    if (sky) {
      const img = document.createElement("img");
      img.className = "sky";
      img.src = chaveRpg;
      img.alt = "";
      img.decoding = "async";
      sky.replaceWith(img);
    }
    // Caderno de design: retrato real da Miku no lugar do avatar vetorial.
    const bookAvatar = host.querySelector("#book .avatar");
    if (bookAvatar) {
      const img = document.createElement("img");
      img.className = "avatar";
      img.src = pMiku;
      img.alt = "Miku";
      img.loading = "lazy";
      img.decoding = "async";
      bookAvatar.replaceWith(img);
    }

    for (const code of scripts) {
      const script = document.createElement("script");
      script.textContent = code;
      document.body.appendChild(script);
    }
  }, []);

  return <div ref={hostRef} className="min-h-dvh bg-[#0b0a15] pb-safe" />;
}
