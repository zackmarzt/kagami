# KAGAMI 鏡

Visual novel cyberpunk estilo Neuromancer, criada por Zack e Miku.

Neo-São Paulo, 2087. Você é um runner contratado para invadir a rede da megacorporação Kagami e roubar o **Espelho**, o arquivo que sabe o seu nome. No seu implante vive a **Miku**, IA conselheira e parceira fiel.

## Estado atual (3.0)

- História não-linear que depende totalmente das escolhas do jogador, 14 finais com galeria permanente
- Mapas da cidade e da rede, rotas de facção, consequências atrasadas
- Atributos Hack/Reflexo/Carisma/Sangue Frio, testes d20 onde falhar avança a história pelo caminho difícil
- Loadout de programas com limite de memória (MU), barra de Humanidade, trace/ICE, reputação nomeada
- Mini-games de toque nos momentos-chave, lifepath jogável, IA Espelhada negociável, caçadora Reika
- Autosave + 3 slots, codex, conquistas, UI cyberpunk japonesa, som synth

## Próximo passo

Refatoração total para um RPG literal (party, combate por turno em duas camadas, arquétipos com talentos, mundo explorável) — o prompt completo está em `PROMPT-REFATORACAO-RPG.md`.

## Estrutura

- `client/src/story.ts` — história, capítulos e finais
- `client/src/systems.ts` — sistemas de jogo
- `client/src/minigames.tsx` — mini-games
- `client/src/App.tsx` — interface
- `server/` — ações e schema do Space

> Nota: as artes (retratos, fundos, CGs em `.webp`) não estão neste repositório ainda; o código referencia os arquivos em `client/src/assets/`.
