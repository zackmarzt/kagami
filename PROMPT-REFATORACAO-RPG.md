# Prompt para o ChatGPT — KAGAMI RPG (refatoração total)

> Cole tudo abaixo da linha no ChatGPT. Se ele pedir o código atual, cole depois o HTML do Space.

---

Você é um game designer sênior e desenvolvedor front-end especialista em RPGs narrativos. Sua missão: **refatorar totalmente** o jogo **KAGAMI 鏡**, transformando-o de visual novel com elementos de RPG em um **RPG literal e completo**, no espírito de **Baldur's Gate III** (escolhas com consequência real, party, testes de atributo, mundo que reage) e **Final Fantasy** (progressão, batalhas por turno com identidade, party com papéis, chefões memoráveis, trilha e apresentação) — mas ambientado no mundo cyberpunk do KAGAMI. Não é um jogo novo do zero: é o mesmo universo, os mesmos personagens e a mesma alma, com sistemas de RPG de verdade por baixo.

## O que o KAGAMI já é hoje (preserve a alma)

- **Cenário:** Neo-São Paulo, 2087. Você é um runner contratado para invadir a rede da megacorporação Kagami e roubar o **Espelho**, o arquivo que sabe o seu nome.
- **Miku:** IA conselheira e parceira fiel que vive no implante do protagonista. Comenta cenas, reage às escolhas, sabe o nível de privilégio e o rastro (trace). Ela é o coração emocional do jogo — nunca vire uma simples caixa de dicas.
- **Antagonistas:** a IA Espelhada (fria, negociável), a caçadora Reika (perseguição persistente), defesas da rede com nome e personalidade (Vigia de Vidro, Cão de Rastro, Mandíbula, O Que Espera) e Black ICE com consequências corporais.
- **Sistemas atuais:** 3 estilos de runner + origem/lifepath jogável (5 escolhas do passado cobradas depois), atributos Hack/Reflexo/Carisma/Sangue Frio, testes d20 onde falhar avança a história pelo caminho difícil (nunca tela de game over seca), integridade, barra de trace/ICE, créditos, reputação nomeada (rua/fixer/corp), inventário, nível, loadout de programas com limite de memória (MU) e ruído visível, rota de entrada somando trace/tempo/custo, barra de Humanidade (chrome e escolhas frias derrubam; cenas humanas restauram; afeta Carisma, intimidação e finais), screamsheets entre capítulos com custo de vida, pontos de Style, Luck por capítulo, mini-games de toque nos momentos-chave (padrão de glifos, montar phishing, timing de ICE, grade de rota de privilégio, limpeza de logs, spoofing, fuga pela cidade), rotas de facção, consequências atrasadas, 14 finais com galeria permanente, autosave + 3 slots, codex, conquistas, UI cyberpunk japonesa forte, chuva/glitch/parallax, som synth com mute.
- **Crítica conhecida:** a história tem peso, mas é curtinha (uma run de 40–60 min). A refatoração precisa resolver isso com **conteúdo e sistemas**, não com enrolação.

## O que a refatoração deve entregar

### 1. Estrutura de RPG de verdade
- **Atributos e perícias:** expanda para um sistema claro (atributos + perícias derivadas), com modificadores visíveis antes de cada teste, vantagem/desvantagem situacional e consequências narrativas para sucesso crítico e falha crítica — no espírito do BG3, mas com vocabulário cyberpunk próprio.
- **Classes/arquétipos jogáveis:** transforme os 3 estilos em arquétipos com árvore de talentos (ex.: Netrunner, Street Samurai/Chrome, Face/Fixer), cada um com verbos próprios de exploração, diálogo e combate, e pelo menos uma solução exclusiva por capítulo.
- **Progressão:** XP por objetivos e escolhas (não só combate), level up com escolha de talento, e progressão horizontal via chrome, programas e reputação. Humanidade continua sendo o custo do poder.
- **Party:** Miku como companheira permanente no implante + até 2 companheiros recrutáveis com aprovação, missões pessoais, papéis em combate e reações às suas escolhas (a Reika pode virar aliada em rota específica; a Espelhada é negociável). Diálogos de party entre capítulos, estilo acampamento do BG3 — aqui, o esconderijo/apartamento-cápsula.

### 2. Combate por turno com identidade (Final Fantasy × netrun)
- Batalhas por turno em duas camadas que se influenciam: **físico** (chrome, armas, cobertura, status) e **rede** (programas, ICE, trace subindo como relógio da batalha).
- Ordem de iniciativa visível, habilidades com custo (RAM/energia), status effects cyberpunk (sobrecarga, loop de feedback, cegueira de sensor, sangramento de dados), fraquezas exploráveis por recon prévio.
- Chefões com fases e mecânicas próprias (as defesas nomeadas viram chefões; Black ICE pode ferir o corpo de verdade).
- Fugir, negociar ou hackear a saída são sempre opções reais, com custo.

### 3. Mundo e exploração
- Mapa de Neo-São Paulo explorável por distritos (mercado negro, clínica de chrome, informante, lobby da torre, e novos: favela vertical, porto de dados, templo de servidores), cada um com NPCs recorrentes, lojas, trabalhos secundários e eventos que mudam conforme reputação e capítulo.
- Mapa de rede como dungeon: nós com encontros, armadilhas, loot de dados e rotas alternativas por nível de privilégio.
- Economia viva: créditos, custo de vida entre capítulos, chrome e programas caros o bastante para forçar escolhas.

### 4. Narrativa ramificada de verdade
- História principal expandida para **15–25 horas** numa run completa, com atos claros, reviravoltas sobre a verdade em camadas do Espelho e finais que lembram escolhas específicas (não só um contador).
- Consequências atrasadas e cruzadas: o que você fez no ato 1 muda quem te ajuda, quem te caça e o que custa no ato 3.
- Testes de diálogo com atributo, reputação e conhecimento prévio (codex desbloqueia falas), no padrão BG3: falhar não trava, complica.
- Mínimo de 14 finais mantidos e expandidos, galeria permanente, New Game+ com loadout e talentos herdados.

### 5. Apresentação
- UI cyberpunk japonesa refinada, retratos com expressões para todo o elenco principal, fundos de local, CGs nos momentos-chave, animações de chuva/glitch/parallax, som synth procedural com mute, acessibilidade (tamanho de fonte, reduzir flash, sem timer obrigatório nos mini-games).
- Mobile-first: jogável bem no celular, toque como entrada principal, sem depender de hover.

## Restrições técnicas
- **Um único arquivo HTML** autocontido (HTML + CSS + JS inline), sem build, sem dependências externas além de fontes do sistema. Deve rodar abrindo o arquivo no navegador do celular.
- Save em `localStorage` com autosave + 3 slots + galeria de finais permanente; migração graciosa se o save for de versão antiga.
- Código organizado em módulos comentados dentro do arquivo (estado, dados, combate, diálogo, mapa, UI), para manutenção futura.
- Nomes e termos originais do universo Kagami; nada de marcas ou textos de Cyberpunk 2020, Baldur's Gate ou Final Fantasy — só inspiração de sistemas.
- Português brasileiro em todo o texto do jogo, com termos japoneses pontuais na UI.

## Como entregar
Trabalhe em fases e me mostre cada uma antes de seguir:
1. **Design doc curto** (sistemas, arquétipos, party, estrutura de atos, economia) para eu aprovar.
2. **Esqueleto jogável:** criação de personagem, mapa da cidade, um distrito completo, um combate físico e um de rede, save funcionando.
3. **Conteúdo:** atos, missões, companheiros, chefões, finais.
4. **Polimento:** apresentação, som, acessibilidade, balanceamento.

Em cada fase, entregue o código completo e atualizado do arquivo único, um resumo do que mudou e o que testar. Se algo do escopo não couber num arquivo só sem quebrar a experiência, diga o que cortaria e por quê — prefiro um RPG menor e excelente a um gigante quebrado. A alma do KAGAMI é escolha com consequência e a Miku no implante: qualquer sistema que enfraqueça isso está errado, por mais bonito que seja.
