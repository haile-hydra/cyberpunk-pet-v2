# Proposta de layout acessível — Cyberpunk Pet v2

Baseada no código real da main `66c3777` (mapeamento de telas, ações, estados e medidas atuais) e nos mockups em `mockups/`. Objetivo do Halisson: fácil de ver, entender e jogar para todas as idades, a caminho da Google Play.

## Problemas atuais que o layout resolve
- Texto minúsculo e monoespaçado: rótulos do dock ~8,6px, cômodos ~11,5px (em mobile só emoji), loja/missões ~10-13px, inputs ~13px (zoom automático no iOS).
- Ações primárias abaixo da dobra: palco com `min-height: calc(100dvh - 210px)` + estatísticas + XP + dock + atalhos, sem dock fixo.
- Navegação escondida no drawer (mini-jogos, espécies, código, assistente, idioma); dois chats confundíveis (pet vs Assistente IA).
- Estado difícil de ler: 6 barras + números + XP + moedas + streak ao mesmo tempo; **Fome invertida** (100 é mau) sem explicação; urgência só por cor/ponto amarelo.
- Jargão técnico (BYOK, API key, proxy, Arduino) sem modo simples; ações destrutivas com `confirm()` nativo pequeno.
- Acessibilidade fraca: sem `:focus-visible`, modais sem focus trap/Esc, alvos pequenos fora do dock, sem controlos de fonte/contraste/movimento na UI (existem parcialmente por baixo: `.high-contrast`, `.reduce-motion`, settings `contrast`/`mic` sem UI).

## Princípios
1. **Uma coisa de cada vez:** pet grande no centro, frase de estado em linguagem simples, no máximo 3 necessidades urgentes visíveis.
2. **Ícone + palavra sempre:** nunca só emoji, nunca só cor. Urgência = ícone + palavra ("precisa de ti") + cor.
3. **Grande por omissão:** fonte base 18px, mínimo 14px em metadados, inputs ≥16px, alvos de toque ≥56px nas ações primárias e ≥48px no resto.
4. **Navegação visível:** barra inferior fixa com rótulos; drawer deixa de ser a única via.
5. **Simples primeiro, avançado escondido:** IA/BYOK, Arduino e dados numa zona "Avançado" separada.
6. **Calma opcional:** tema calmo com fundo sólido, sem matriz/scanlines, contraste ≥4,5:1; movimento reduzível.

## Tela principal (mockup 01)
- Topbar compacta: nome do pet + nível/fase em texto grande, moedas, engrenagem ≥48px.
- Frase de estado simples ("Neon tem fome") gerada a partir da necessidade mais urgente.
- Palco com o pet grande (sprites do pacote de identidade), cômodo como fundo, toque no pet = Mimo com pista visível ("Toque no pet para mimo").
- 3 barras grandes das necessidades mais urgentes: ícone + palavra + estado/percentagem. Estatísticas completas (6 + XP + vínculo) só no Status.
- **Corrigir a Fome invertida na UI:** mostrar "Fome: muita/pouca" ou inverter a barra para "Saciedade", para 100 ser sempre bom. Decisão do Halisson.
- Dock primário fixo de 5 ações grandes com ícone (`icones/`) + palavra: Alimentar, Brincar, Dormir, Banho, Conversar. Remédio só destacado quando há doença; senão vai para "Mais". Mimo ao tocar no pet.
- Cômodos como separadores grandes ícone+palavra (Quarto, Cozinha, Banheiro, Play) com `aria-pressed`, nunca só emoji.
- Barra inferior fixa: Pet, Loja, Missões, Jogos, Mais (ícone+texto). "Mais" agrupa Bolsa, Espécies, Ajuda, Código, Configurações, Idioma com nomes completos.
- Sem scroll para as ações primárias em telemóvel típico; palco encolhe antes de empurrar o dock.

## Escolha do pet (mockup 02)
- Grade 2x2 de cartões grandes das 4 espécies (Dragão, Robô, Gato, Tamagotchi) com nome grande, contorno neon por espécie, botão Começar enorme.
- Trocar de espécie com pet vivo: modal próprio com botões grandes explicando a perda de progresso, nunca `confirm()` nativo.
- Criar pet personalizado como cartão secundário, com consentimento de imagem já existente mantido.

## Loja e missões (mockup 03)
- Missões de hoje primeiro: 3 cartões com ícone, texto curto, progresso e botão Reclamar grande (≥48px) quando concluída.
- Loja em grade de itens grandes: imagem, nome, preço em moedas do jogo, botão Comprar grande. Efeitos em linguagem simples traduzida ("mata a fome", "+felicidade"), usando o mapa `itemDesc()` que já existe mas não é usado.
- Moeda sempre rotulada como moeda do jogo, sem valor monetário, sem botões de pagamento real.

## Modo simples vs modo completo
- **Modo simples (crianças/idosos):** só Pet/Loja/Missões/Jogos, 5 ações, texto grande (escala 125%), tema calmo, sem chat livre (só botões de conversa), sem Arduino/BYOK, sem morte do pet nem streak punitivo (pet fica "cansado/triste", nunca morre), confirmações com botões enormes.
- **Modo completo:** tudo o que existe hoje, incluindo chat IA, editor Arduino, configurações avançadas.
- Alternância nas Configurações simples, guardada em `GameState.settings` (novos campos sugeridos: `fontScale`, `contrast`, `calmTheme`, `simpleMode`).

## Chat
- Renomear claramente: "Conversar com o pet" vs "Ajuda" (assistente de código/hardware).
- Sugestões como botões grandes como via principal; TTS visível; microfone só se for implementado de verdade (setting `mic` existe sem UI).
- Botão "Reportar resposta" em cada mensagem da IA (exigência Google Play, ver roteiro).

## Acessibilidade técnica
- `:focus-visible` visível, modais/drawer com focus trap, Esc fecha, foco devolvido, botão Fechar ≥48px com palavra.
- Toasts com CSS (`.notificacao` hoje não tem CSS) e `aria-live`.
- `prefers-reduced-motion` respeitado (já existe) + toggle manual; pet não foge do toque no modo simples.
- Mini-jogos: velocidade lenta por omissão, botões ◀▶ grandes, pausa, alternativa sem reflexos ao Neon Catch.
- i18n completo nos 4 idiomas para rótulos novos, `aria-label`s e efeitos da loja; idioma com nomes completos, não siglas.

## Onde mexer no código (para o OpenCode)
- `index.html`: topbar, `.room-indicator`, `#petScreen`, `.pet-stats`, `#actionDock`, `.dock-secondary`, drawer, `#modalOverlay`, `#chatOverlay`, secções `#home/#codigo/#ia`.
- CSS: consolidar `style.css` → `cyberpunk.css` → `pet.css` → `game.css` (carregado por último, sobrepõe modal/loja/missões/settings) antes de redesenhar; tema acessível como variáveis em `:root` + classe no `html`, reutilizando `.reduce-motion`/`.high-contrast`.
- `js/main.js`: `app.show()`, `setupNavegacao()`, `setupGameUI()`, `setRoom()`, `openModal()/closeModal()`, `openStatus/openQuests/openShop/openBag/openGames/openSettings`, `renderHUD()/renderQuests()`, `applySettings()`.
- `js/simulator.js`: `render()`, `acao()`, `atualizarBotoes()`, `atualizarHumor()`; `js/pet.js`: `ESPECIES`, `getEmocao()/getFase()/getHumor()`; `js/petview.js`: `setEmotion()/setAction()`, `PetMotion`.
- `js/game.js`: `SHOP_ITEMS`, `DAILY_QUESTS`, `GameState.settings`; `js/minigames.js`: `launch()/_catch()/_memory()`; `js/i18n.js`, `js/ai.js`, `js/llm.js`, `js/ui.js` (`mostrarNotificacao()`).
- `manifest.webmanifest` + `sw.js`: ficheiros novos entram em `ASSETS` e sobe a versão de `CACHE`, senão o layout novo não chega a quem já instalou.
