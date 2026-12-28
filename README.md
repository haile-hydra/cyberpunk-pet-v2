# Cyberpunk Pet 🐾

[![Live Demo](https://img.shields.io/badge/Live_Demo-jogar_agora-00c2a8?style=for-the-badge)](https://haile-hydra.github.io/cyberpunk-pet-v2/)
[![PWA instalável](https://img.shields.io/badge/PWA-instal%C3%A1vel-5a4fcf?style=for-the-badge)](manifest.webmanifest)
[![Acessibilidade](https://img.shields.io/badge/Acessibilidade-modo_simples-2e7d32?style=for-the-badge)](#o-que-tem-na-v2)
[![Licença MIT](https://img.shields.io/badge/Licen%C3%A7a-MIT-yellow?style=for-the-badge)](LICENSE)

Bichinho virtual cyberpunk para cuidar, brincar e conversar — HTML, CSS e JavaScript puro, sem build. Funciona como PWA estático (GitHub Pages).

[**Jogue ao vivo**](https://haile-hydra.github.io/cyberpunk-pet-v2/) · [itch.io](https://haile-hydra.itch.io/cyberpunk-pet-v2) · [Histórico de versões](CHANGELOG.md)

<p align="center">
  <img src="docs/screenshots/lumi.png" alt="Captura real do Cyberpunk Pet v2: a Lumi, alienígena cinzento bebé, no quarto cyberpunk, com botões grandes de Alimentar, Brincar, Dormir, Banho e Conversar" width="720">
</p>

<p align="center"><em>Captura real do jogo (modo simples): a Lumi no quarto, com Saciedade, Felicidade e Energia e ações grandes, fáceis de tocar.</em></p>

## Lumi 👽

Lumi é a espécie Alien Grey: curiosa, gentil e calma, com jeitinho de alienígena cinzento fofinho.

## Rodar localmente

```bash
cd cyberpunk-pet-v2
python3 -m http.server 8000
# acesse http://localhost:8000
```

## O que tem na v2

- **5 espécies:** Tamagotchi, Dragão, Robô, Gato Cibernético e Alien Grey (Lumi) — 4 fases e 6 emoções por fase.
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
docs/screenshots/  # capturas para o README (Lumi)
docs/google-play/  # roteiro + ficha de loja (preparação)
privacidade.html   # política de privacidade (4 idiomas)
sw.js / manifest.webmanifest
CHANGELOG.md       # histórico de versões (cache v2-19 em diante)
```

## Notas

- A IA local (regras/memória) funciona offline. Chat IA externo e geração de imagem são opcionais, com consentimento/chave do próprio usuário e aviso.
- Não inclua dados pessoais em descrições/chats.
- Documentação de preparação Google Play: `docs/google-play/ROTEIRO-GOOGLE-PLAY.md` e `docs/google-play/FICHA-LOJA.md`. A publicação/TWA/keystore/assetlinks é responsabilidade do Halisson.

## Créditos

Feito pelo Halisson com a Verbena (Muse), supervisora de segurança. Código com OpenCode, revisto antes de publicar.

## Licença

MIT — veja [LICENSE](LICENSE).
