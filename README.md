# Cyberpunk Pet 🐾

Bichinho virtual cyberpunk para cuidar, brincar e conversar — HTML, CSS e JavaScript puro, sem build. Funciona como PWA estático (GitHub Pages).

## Rodar localmente

```bash
cd cyberpunk-pet
python3 -m http.server 8000
# acesse http://localhost:8000
```

## O que tem na v2

- **4 espécies:** Tamagotchi, Dragão, Robô e Gato Cibernético (4 fases, 6 emoções por fase).
- **Modo simples (padrão):** letras grandes, tema calmo, 5 ações grandes, linguagem clara ("Saciedade"), botões prontos de conversa, mente local, sem morte do pet. Bom para crianças e pessoas idosas.
- **Modo completo (opcional):** conversa livre, configurações avançadas, BYOK (chave própria de IA), editor/código Arduino e Assistente IA.
- **Acessibilidade:** alvo de toque grande, foco visível, `prefers-reduced-motion`/reduzir movimento, alto contraste, escala de texto 100/125/150, diálogo de confirmação acessível, labels nos cômodos.
- **Minijogos acessíveis:** pausa, modo calmo, controles grandes.
- **Privacidade local-first:** progresso no `localStorage`; exportar/importar/resetar. Sem anúncios, sem compras reais, moedas só do jogo.
- **Segurança (Phase 1 preservada):** CSP restritiva, sem segredos no código, endpoint BYOK validado/allowlist, consentimento antes de gerar imagem externa, service worker same-origin com guardas.

## Estrutura

```
index.html
css/               # style/cyberpunk/pet/game + acessivel.css
js/                # i18n, matrix, pet, game, audio, petview, minigames, llm, ai, simulator, ui, main
assets/images/     # logo, icons, pets, icons, rooms
docs/verbena/      # specs de identidade/layout (Verbena)
docs/google-play/  # roteiro + ficha de loja (preparação)
privacidade.html   # política de privacidade (4 idiomas)
sw.js / manifest.webmanifest
```

## Notas

- A IA local (regras/memória) funciona offline. Chat IA externo e geração de imagem são opcionais, com consentimento/chave do próprio usuário e aviso.
- Não inclua dados pessoais em descrições/chats.
- Documentação de preparação Google Play: `docs/google-play/ROTEIRO-GOOGLE-PLAY.md` e `docs/google-play/FICHA-LOJA.md`. A publicação/TWA/keystore/assetlinks é responsabilidade do Halisson.
