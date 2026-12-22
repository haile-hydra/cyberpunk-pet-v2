# Relatório de integração — Pacotes Verbena (Cyberpunk Pet v2)

Data: 2026-12-22  
Branch: `new-preview` (push para `preview/main` / GitHub Pages v2)  
Base de segurança preservada: `66c3777` (Phase 1)

## Resumo executivo
Integrados os 3 pacotes da Verbena (identidade visual, layout acessível + preparação Google Play, sprites 4x4x6) sobre a v2. O modo simples ficou **ligado por padrão** (incluindo saves antigos sem a configuração), com tema calmo, texto grande, 5 ações principais, linguagem de Saciedade (não “fome”), sem morte do pet, e com conversa por botões prontos + mente local (sem envio externo). O modo completo mantém chat livre/BYOK/Arduino/Assistente IA. Não houve regressão de segurança: CSP meta em `index.html` permanece byte-idêntica à de `66c3777`; `js/llm.js` não foi alterado.

## Decisões aplicadas (confirmadas)
1. **Saciedade** na UI (100 = bem; interno `fome` 100 = ruim/saves inalterados).
2. **Modo simples ON por padrão** + chave “Modo completo” em Configurações; simples oculta chat livre/BYOK/Arduino/Assistente IA; usa botões prontos + mente local + TTS; **sem morte**; streak não punitiva; tema calmo; fonte 125%.
3. **Push**: `git push preview HEAD:main` (publica v2 em `haile-hydra.github.io/cyberpunk-pet-v2/`).
4. **Google Play**: só produto/docs; conta/TWA/keystore/assetlinks ficam com Halisson.
5. **Fonte**: system font stack (sem arquivos de fonte/sem origem CSP nova); logo no header e em `og:image`.

## Arquivos alterados/criados (file-by-file)

### Identidade / assets
- `assets/images/logo-pet.webp` (**novo**, pacote Verbena): logo oficial usado no header, drawer e OG.
- `assets/images/icon-192.png`, `assets/images/icon-512.png` (**atualizados**, pacote Verbena): ícones PWA/launcher.
- `assets/images/pets/dragao/adulto-{feliz,triste,dormindo,fome,bravo,apaixonado}.webp` (**novos**): completam os 6 sprites de emoção do Dragão adulto que faltavam; total 96/96 sprites de emoção (4 espécies × 4 fases × 6) + bases/neutro existentes.
- `docs/verbena/IDENTIDADE-VISUAL.md`, `docs/verbena/LAYOUT-ACESSIVEL.md` (**novos**): specs originais da Verbena versionadas no repo.

### HTML / layout
- `index.html` (**reescrito**): mantém CSP meta **idêntica**; adiciona skip link, topbar compacto (logo+nome+fase+idade+moedas+streak+config), frase de estado, palco grande, 3 necessidades urgentes (chips com ação), dock de 5 ações com rótulo+ícone (`assets/images/icons/*.webp`), botão contextual de Remédio (só quando precisa), nav inferior fixa (Pet/Loja/Missões/Jogos/Mais), drawer “Mais opções” (ações + acessibilidade + idioma + privacidade), modal bottom-sheet acessível, chat em sheet com botões prontos/voz/limpar/reportar/disclaimer, diálogo de confirmação (`role=alertdialog`), `main#stage` com `tabindex="-1"`, `og:image`/favicon/apple-touch-icon. IDs/compat mantidos para JS: `petNome/Especie/Nivel/Fase/Idade`, `stat*/bar*`, `petScreen/petEmoji/petSvgWrap/petCustomImg/petAcaoLabel/petHumor/petReacoes/petSpeech`, `actionDock [data-acao]`, `btnOpenChat/Shop/Bag/Games/Settings/Quests/StatusQuick`, `questBadge/questList/hudCoins/hudStreak`, `petChat*`, `modalOverlay/modalTitle/modalBody/modalClose`, `especieGrid/customPet*`, `room` dots com `data-room`, etc. Seções código/IA marcadas `complete-only`.

### CSS
- `css/acessivel.css` (**novo**): camada carregada por último. System font stack, base 18px + escala (`--font-scale` 100/125/150), alvos >=48px e primários grandes, `:focus-visible` forte, skip link, topbar/nav fixa, palco grande, frase de estado, chips de necessidade (bom/atenção/urgente), dock 5 ações, drawer/sheet/confirm/toast (`.notificacao`), cards 2×2 de espécies, loja/bolsa/missões/jogos/config em cards grandes, `.report-btn`/`.mg-pad-btn`/`.mg-mem-btn`, `html.simple-mode .complete-only{display:none}`, tema calmo (remove matrix/grid/scanlines/partículas/animações pesadas), `.high-contrast`, `.reduce-motion` + `prefers-reduced-motion`, responsivo 360x640 e desktop.
- `css/style.css`, `css/cyberpunk.css`, `css/pet.css`, `css/game.css` (**sem mudanças de lógica**; mantidos como base).

### JS
- `js/i18n.js` (**editado**): adicionadas 434 chaves por idioma (pt-BR/es-ES/en/fil) para UI acessível (nav/ações/estado/necessidades/chat/config/loja/missões/status/erros/confirmações/reportar/minijogos). `applyI18n()` agora aplica `data-i18n-alt` (além de text/html/placeholder/title/aria-label). Mapeamentos de humor incluem `bravo/apaixonado/entediado/morto`. `sim.need.urgent` pt-BR ajustado para “precisa de você”.
- `js/ui.js` (**reescrito**): `ui.contemConteudoInadequado` (filtro local simples), armazenamento local de reports `cp2:cyberpunkpet.reports.v1` (máx. 50, sem envio automático), `ui.anexarBotaoReportar` (confirma, esconde mensagem reportada, registra localmente), `ui.adicionarMsgChat` com botão reportar para mensagens do pet, `ui.mostrarNotificacao` com `role="status"`/`aria-live="polite"`.
- `js/minigames.js` (**reescrito**): `MiniGames.launch/stop` com limpeza de listeners/timers; Neon Catch com velocidades lentas por padrão, pausa/continuar, modo calmo (sem perder vida/mais tempo), controles grandes ◀/▶ + teclado, HUD localizado; Memory Hack com botões grandes, pausa, modo calmo, rótulos localizados e encerramento limpo.
- `js/petview.js` (**editado**): guarda de movimento (`_motionAllowed`/`refresh`) respeita `prefers-reduced-motion`, `html.reduce-motion/simple-mode` e `settings.motion/simpleMode`; `preloadSpecies` carrega fase atual + próxima; alt localizado por emoção/fase; `setEmotion/setPhase/render` expõem `data-emotion/phase/especie`; alias `fome` no mapa de emoção de sprite.
- `js/pet.js` (**editado**): `modoSimplesAtivo()`; `decair()` desativa morte quando modo simples ativo (saúde mínima 5, sem `vivo=false`); `Pet.fromJSON` revive save morto no modo simples.
- `js/game.js` (**editado**): settings padrão/sanitizadas incluem `simpleMode:true`, `fontScale:125`, `calmTheme:true`, `sound/tts/motion/contrast`; streak não punitiva no modo simples (dia perdido não zera).
- `js/simulator.js` (**editado**): render de necessidades urgentes (top 3, Saciedade = 100-fome), frase de estado, datasets de emoção/fase no palco, sugestões/botões; bloqueio de conteúdo inadequado na entrada/saída do chat; modo simples força mente local; botão Remédio contextual; morte vira “modo cuidado” no simples; reiniciar com diálogo de confirmação acessível.
- `js/main.js` (**editado**): diálogos de confirmação acessíveis (focus trap, Esc, backdrop, restaura foco), drawer/chat/modais com trava de scroll e focus trap; modo simples aplicado no `init` (`applySettings`); menu abre chat/loja/missões/jogos/status/configurações/novo pet; chat em sheet (esconde input no simples, foca chip), TTS toggle, limpar conversa com confirmação; settings: modo simples, tamanho texto 100/125/150, tema calmo, contraste, movimento, som, TTS, volume; avançado só no modo completo (BYOK/endpoint/teste, reset consentimento imagem, export/import/reset com confirmação); remoção de badge beta; locale aplica e re-renderiza; quick actions/badges; seleção de espécie com cards/imagem/fallback.
- `js/llm.js` (**NÃO alterado**): validação/allowlist de endpoint preservada.

### PWA / privacidade / docs
- `manifest.webmanifest` (**editado**): `id`, `lang`, `dir`, `start_url`, `scope`, `display_override`, `categories`, ícones com `purpose: any` e `purpose: maskable`.
- `sw.js` (**editado**): cache bump `cyberpunk-pet-v2-5` → `cyberpunk-pet-v2-6`; adiciona `css/acessivel.css`, `privacidade.html`, `assets/images/logo-pet.webp`, 6 sprites `dragao/adulto-*.webp`; mantém network-first para navegação/JS/CSS, `response.ok` guard, cache only para assets same-origin, prefixo de cache `cyberpunk-pet-v2-` (não toca v1).
- `privacidade.html` (**novo**): política em 4 idiomas (pt-BR/en/es-ES/fil), CSP restritiva, sem scripts; cobre dados locais, BYOK/chave local, envio direto a provedor quando usado, Pollinations/Gemini sob consentimento, sem anúncios/compras/rastreamento, 13+ / supervisão, reporte local, contato GitHub.
- `docs/google-play/ROTEIRO-GOOGLE-PLAY.md` (**novo**, da Verbena) e `docs/google-play/FICHA-LOJA.md` (**novo**): checklist e rascunho de ficha/Data safety/IARC/TWA.
- `README.md` (**atualizado**): estado v2, modo simples, privacidade, rodar local.
- `docs/PLANO-V2.md` (**atualizado**): nota de integração Verbena.

## Verificações executadas
- `node --check` em todos os JS + `sw.js`: OK.
- `manifest.webmanifest` JSON válido; ícones presentes.
- `sw.js` ASSETS: 156 entradas, 0 arquivos faltando (inclui novos assets).
- CSP meta de `index.html` **idêntica** à de `66c3777`: OK.
- `js/llm.js` sem diff: OK.
- Busca por padrões de segredo (sk-/AIza/ghp_/Bearer): sem ocorrências.
- Busca por referências antigas `.jpg` de pets em HTML/JS/CSS/manifest: sem ocorrências.
- Sprites de emoção: 96/96 presentes (4 espécies × 4 fases × 6 emoções).
- `git diff --check`: sem erros.
- Smoke test headless Chromium (Playwright Chromium local, mobile 360x640 e desktop 1366x768) com servidor local:
  - carregamento sem erros de console/CSP;
  - modo simples padrão ativo (`html.simple-mode calm-theme font-125`);
  - 4 cômodos com rótulo+ícone, 3 necessidades urgentes, frase de estado, pet sprite carregado;
  - ações alteram sala/estado; chat abre em sheet com chips (input escondido no simples), sugestão gera resposta, botão “Reportar resposta” aparece em mensagens do pet;
  - Esc fecha chat/menu; diálogo de confirmação acessível (Novo pet / trocar espécie);
  - seleção de espécie mostra 4 cards com imagem e troca para Dragão funciona;
  - configurações: toggle modo simples/completo, escala de fonte, tema calmo/contraste/movimento/som/TTS; modo completo exibe input do chat;
  - minijogos abrem com Pause/Modo calmo/controles grandes;
  - PetView renderiza os 6 estados de emoção por sprite para espécie/fase (validação por `render()` com estado explícito).

## Limitações / pendências (Halisson/Verbena)
- **Não feito (conforme decisão):** conta Play Console, Bubblewrap/TWA, AAB, keystore, Play App Signing, `assetlinks.json` em `haile-hydra.github.io/.well-known/assetlinks.json`, upload/teste fechado/produção.
- **Publicação v2:** requer `git push preview HEAD:main` (neste ambiente o push pode depender de credencial SSH do Halisson; o commit local fica pronto).
- **Screenshots reais** da ficha Play ainda precisam ser capturados do app final.
- **Revisão visual humana** recomendada: contraste AA nos 4 fundos de sala com o pet e textos (tema calmo/high-contrast disponíveis), e validação em dispositivo real Android.
- **Política/idade:** manter 13+ enquanto houver BYOK/chat externo opcional (ver ROTEIRO). Modo simples não faz chamadas externas.
- **Áudio/TTS:** dependem de gesto do usuário/autoplay policies do navegador; tratado defensivamente.
- **Relato in-app** é local (sem backend). Para moderação centralizada seria preciso endpoint próprio (não incluído para não ampliar superfície/CSP).
