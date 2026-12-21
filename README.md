# KAGAMI 鏡

RPG cyberpunk estilo Neuromancer, criado por Zack e Miku.

Neo-São Paulo, 2087. Você é um runner contratado para invadir a rede da megacorporação Kagami e roubar o **Espelho**, o arquivo que sabe o seu nome. No seu implante vive a **Miku**, IA conselheira e parceira fiel.

## Estado atual — campanha "Chuva e Neon"

- Campanha RPG em HTML autocontido (`kagami.html`): 3 atos, 12 capítulos, história que depende totalmente das escolhas
- Artes refeitas pela Miku: arte-chave, 12 retratos, 8 fundos de local e 6 CGs (em `client/src/assets/rpg/` no Space; binários ainda não neste repo)
- UI refeita pela Miku com a skill anti-slop-design: sistema visual cyberpunk japonês editorial, HUD com Integridade/Rastro·ICE/Humanidade, falas da Miku no implante como holograma, tela cheia mobile-first
- Tela de batalha pixel: todo confronto abre com splash glitch "CONFRONTO" e cai numa arena com bonequinhos low pixel — runner por arquétipo, Miku holográfica ao lado comentando, sprites distintos pros 7 inimigos da campanha (Pedágio, Vigia de Vidro, Lacre, Porta-Voz, Cão de Rastro, Mandíbula, O Que Espera), animações de ataque/dano/dissolução em pixels, respeitando "reduzir movimento e flashes"
- Validação de código + polimento (2026-12-18): fontes Rajdhani/Share Tech Mono embutidas localmente (jogo offline literal, zero requisição externa), log de combate mostrando o dano assistido da Aiko/Reika, e bônus de crítico da Sora restrito ao teste do favor dela
- Melhorias de batalha (2026-12-18, a partir de pesquisa de game feel): Fase 1 juice — evento de turno estruturado, controle 1×/2×/Pular, impacto curto com hierarquia; Fase 2 fundo em camadas por distrito — parallax leve, chuva e reflexo neon no confronto físico, chuva de dados e grade em perspectiva nos confrontos de rede, cada distrito com arte e cor próprias; Fase 3 falas da Miku com memória de conduta — barks com gatilho/cooldown/sem repetição, opinião em vez de instrução, silêncio como alarme, memória de como o jogador luta persistida no save
- Saves em localStorage (autosave + 3 slots, export/import JSON)
- Arena de batalha 2.5D (2026-12-20): avatares grandes animados dos 3 arquétipos e dos 7 inimigos, Miku holográfica com card de companion, barra de intenção do inimigo e botões grandes de toque; correção de flicker ao selecionar ação (palco preservado entre turnos, artes pré-carregadas) e UI enriquecida — playtest aprovado
- UI Glass Neon (2026-12-21): vidro translúcido com blur contido, borda neon ciano/lilás e brilho especular no jogo inteiro — batalha, HUD, menus, criação de personagem, história, escolhas, mapa, códex/saves e caderno; texto longo sobre vidro mais opaco pra leitura, blur só nos painéis grandes e fixos, modo quieto/movimento reduzido sem blur; história, sistemas e save intactos

## Histórico

- **3.0** (visual novel): 14 finais, mapas da cidade e da rede, Humanidade, loadout de programas, mini-games — código em `client/src/story.ts`, `systems.ts`, `minigames.tsx`
- Refatoração para RPG literal pedida via `PROMPT-REFATORACAO-RPG.md`

## Estrutura

- `kagami.html` — campanha atual completa
- `client/src/App.tsx` — casca do Space que monta o jogo
- `client/src/theme.css` — tema/UI
- `client/src/story.ts` / `systems.ts` / `minigames.tsx` — código da 3.0
- `server/` — ações e schema do Space

> Nota: as artes em `.webp` não estão neste repositório ainda (o caminho de envio aceita só texto); o código referencia os arquivos em `client/src/assets/`.
