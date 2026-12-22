# Identidade Visual — Cyberpunk Pet v2

Pacote gerado pela Verbena em 2026-12-19 para o Halisson aprovar e o OpenCode implementar.
Base: repo `haile-hydra/cyberpunk-pet-v2` na main `66c3777`, site no ar em GitHub Pages.

## Conceito
Bicho virtual cyberpunk com nostalgia de Tamagotchi: neon ciano/magenta sobre azul-marinho
quase preto, pets fofos e expressivos, fundos de cômodo imersivos. Quatro espécies do
código (`js/ai.js`, `js/i18n.js`): `tamagotchi`, `dragao`, `robo`, `gato`.

## Paleta
| Uso | Hex | Origem |
|---|---|---|
| Fundo base / theme PWA | `#050510` | já usado no `manifest.webmanifest` |
| Azul-marinho dos cenários | `#0A0A2E` | fundos e sprites |
| Neon ciano (primário) | `#00E5FF` | olhos/detalhes dos pets |
| Neon magenta (secundário) | `#FF2E9E` | dragão/gato, destaques |
| Roxo (dragão/quarto) | `#7A2EFF` | `--room-glow` do quarto |
| Rosa suave (tamagotchi) | `#FF8FCE` | espécie clássica |
| Verde menta (play/sucesso) | `#2EE6A8` | `--room-glow` do play |
| Laranja quente (cozinha) | `#FF8C3C` | `--room-glow` da cozinha |
| Texto principal | `#F2F4FF` | contraste sobre fundo escuro |
| Texto secundário | `#9AA3C7` | legendas e dicas |

Regra: fundo sempre escuro; neon só em detalhe, contorno e brilho — nunca em blocos
grandes de texto. Contraste mínimo de texto 4.5:1 sobre `#050510`.

## Tipografia (fontes web livres, sem origem nova na CSP)
Usar pilha do sistema ou fonte já carregada pelo projeto; se forem adicionar fonte,
hospedar localmente em `assets/fonts/` (a CSP da Fase 1 não deve ganhar origens novas).
- Títulos/logo: fonte display futurista livre (ex.: Orbitron, OFL) hospedada localmente.
- Texto/UI: Inter ou system-ui (legível em tamanhos pequenos).
- Números/stats: tabular-nums para as barras não saltarem.

## Assets e onde entram
### Pets — `pets/<especie>/`
Para cada espécie (dragao, robo, gato, tamagotchi):
- `bebe.webp`, `jovem.webp`, `adulto.webp`, `lendario.webp` (384×1024, recortes da folha
  de evolução) — estágio visual. Ligar a `PetView.setPhase()` em `js/petview.js`
  (fases atuais: Bebê/Criança/Jovem/Adulto/Lendário/Lembrança; mapear Criança→jovem
  ou gerar estágio extra depois) e à seleção de espécie em `index.html`/`js/main.js`,
  substituindo `assets/images/pets/<especie>.jpg`.
- `bebe-neutro.webp` (1024×1024) — retrato principal/cartão de seleção.
- `bebe-feliz|triste|dormindo|fome|bravo|apaixonado.webp` (512×512) — emoções da fase
  bebê. Ligar a `PetView.setEmotion()`/`render()` em `js/petview.js` e aos estados de
  `js/pet.js` (feliz/triste/doente/sujo/cansado/neutro; dormindo vem de `state.sleeping`).
  Nota: no robô, `bebe-fome` é bateria baixa. Emoções dos estágios jovem/adulto/lendário
  ainda não geradas — usar a arte do estágio até gerarmos as folhas (ver pendências).
- Os sprites têm fundo escuro embutido (não são transparentes): exibir em palco escuro
  ou com `border-radius`/máscara; não colocar sobre fundo claro.

### Fundos — `fundos/`
`quarto.webp`, `cozinha.webp`, `banheiro.webp`, `play.webp` (768×512) — fundo do palco
`.pet-stage[data-room="..."]` em `css/pet.css`, mantendo os `--room-glow` atuais como
brilho por cima. Cômodos confirmados em `index.html` (room-dot data-room) e
`js/main.js` (`setRoom`).

### Marca — `marca/`
- `icon-512.png`, `icon-192.png` — substituir `assets/images/icon-512.png` e
  `icon-192.png` referenciados no `manifest.webmanifest` (mesmos nomes/tamanhos).
- `logo-pet.webp` (1024×1024) — cabeçalho/tela inicial e imagem social (og:image),
  se o Halisson aprovar o dragão bebê como mascote da marca.

### Folhas originais — `folhas-originais/`
Folhas completas de emoções/evolução/fundos e retratos, para recortes futuros.
Não precisam ir para o repo publicado; são fonte de trabalho.

## Nomes e tamanhos
Padrão: `pets/<especie>/<estagio>[-<emocao>].webp`, minúsculas sem acento.
Sprites de emoção 512×512, estágios 384×1024, fundos 768×512, ícones PNG 192/512.
WebP qualidade ~90; manter cada ficheiro publicado abaixo de ~200 KB quando possível
(recortes atuais: 36–160 KB; retratos neutros até 220 KB — otimizar se entrar no PWA).
