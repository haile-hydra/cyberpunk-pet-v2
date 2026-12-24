# Ficha Google Play — Cyberpunk Pet (rascunho para Verbena/Halisson)

> Preparação de produto/documentação. **Não inclui**: criação de conta Play Console, build TWA/Bubblewrap, keystore, assinatura, upload AAB, nem `assetlinks.json` no `haile-hydra.github.io` (responsabilidade Halisson). Ver também `docs/google-play/ROTEIRO-GOOGLE-PLAY.md`.

## Identidade
- Nome do app (≤30): **Cyberpunk Pet** (13 chars)
- Package sugerido (definitivo ao criar TWA): `io.github.haile_hydra.cyberpunkpet` (confirmar antes do build)
- Categoria sugerida: Simulação / Casual (jogo virtual pet)
- Classificação alvo: **13+** (não direcionado a crianças; ver ROTEIRO)
- Contato suporte: GitHub Issues `https://github.com/haile-hydra/cyberpunk-pet-v2/issues`
- Política de privacidade (URL pública): publicar `privacidade.html` no GitHub Pages (`https://haile-hydra.github.io/cyberpunk-pet-v2/privacidade.html`)

## Descrição curta (≤80 caracteres)
- pt-BR: `Cuide de um bichinho cyberpunk. Simples, fofo e acessível.` (59)
- en: `Care for a cyberpunk virtual pet. Simple, cute, accessible.` (60)
- es-ES: `Cuida una mascota virtual cyberpunk. Simple y accesible.` (56)
- fil: `Alagaan ang cyberpunk virtual pet. Simple at accessible.` (56)

## Descrição completa (≤4000, base pt-BR; adaptar por idioma)
Cyberpunk Pet é um bichinho virtual cyberpunk para cuidar, brincar e conversar.

**Modo simples (padrão):** feito para ser fácil de usar por crianças, pessoas idosas e quem prefere uma tela calma. Letras grandes, botões grandes, poucas opções, tema calmo e sem morte do pet. O pet conversa por botões prontos e mente local (sem enviar texto para fora).

**O que você faz**
- Alimenta, brinca, dá banho, coloca para dormir e faz carinho.
- Vê o que o pet precisa em linguagem simples (saciedade, alegria, energia, saúde, higiene, vínculo).
- Joga minijogos curtos e acessíveis (pausa, modo calmo, botões grandes).
- Escolhe entre 5 pets: Tamagotchi, Dragão, Robô, Gato Cibernético e Alien Grey (Lumi). 4 fases de crescimento.

**Modo completo (opcional):** conversa livre com o pet, editor/código Arduino, configurações avançadas e conexão opcional de IA com sua própria chave (BYOK). A chave fica só no seu dispositivo.

**Importante**
- Sem anúncios. Sem compras reais. Moedas são só do jogo e não têm valor monetário.
- Progresso salvo localmente no dispositivo (com exportar/importar).
- IA opcional: quando ligada pelo usuário, mensagens vão direto ao provedor escolhido por ele. No modo simples não há envio para serviços externos.
- O pet pode cometer erros. Há botão “Reportar resposta” no chat.

## Assets gráficos (pendências Halisson/Verbena)
- [ ] Ícone 512×512 PNG 32-bit (já existe `assets/images/icon-512.png` — conferir se atende Play)
- [ ] Feature graphic **1024×500** JPEG/PNG 24-bit sem alfa (`docs/google-play/feature-graphic-1024x500.png` já existe — conferir texto/legibilidade)
- [ ] Screenshots reais (mín. 2, recomendado 4–8) 16:9 ou 9:16, sem moldura enganosa. Sugeridos: (1) tela inicial modo simples com pet, (2) necessidades + botões grandes, (3) escolha dos 5 pets, (4) chat com botões prontos, (5) minijogo com pausa/modo calmo, (6) configurações acessíveis.
- [ ] Texto alternativo curto para cada screenshot.

## Data safety (rascunho — confirmar antes de publicar)
- Dados coletados/compartilhados pelo app **proprietário**: nenhum (armazenamento local). **Confirmar** ausência de SDKs/analytics.
- Dados enviados por escolha do usuário a terceiros (quando ativado): texto de chat/descrição de imagem e chave fornecida pelo usuário ao provedor BYOK/Pollinations/Gemini — divulgar conforme formulário Data safety.
- Compras/financeiro/localização/contatos/arquivos/câmera/microfone: não.
- Criptografia em trânsito: sim (HTTPS) para chamadas externas quando usadas.
- Exclusão de dados: usuário pode apagar localmente (Resetar progresso / limpar dados do site).

## Classificação de conteúdo (IARC) — respostas prováveis
- Violência: cartoon/fantasia leve ou nenhuma (confirmar)
- Interação entre usuários: não
- Compartilha localização: não
- Compra de itens digitais: não (moedas virtuais sem valor real)
- Conteúdo gerado por IA/chat: **sim** (opcional, BYOK) — exigir reporte in-app (implementado: “Reportar resposta”) e moderação razoável.

## Checklist TWA (Halisson)
- [ ] Gerar TWA/Bubblewrap a partir do manifest; `targetSdkVersion >= 36` (requisito 2026).
- [ ] Play App Signing; guardar keystore/upload key com backup seguro.
- [ ] Publicar `/.well-known/assetlinks.json` no domínio de origem (`haile-hydra.github.io`) com fingerprint da app signing key da Play.
- [ ] Testar abertura sem barra de URL (Digital Asset Links OK), offline, rotas 404.
- [ ] Teste fechado: >= 12 testadores por 14 dias contínuos (conta pessoal nova).

## Notas
- Moedas do jogo: sem valor monetário, sem compra, sem saque.
- Modo simples padrão evita chat livre e chamadas externas.
- Revisores: para testar IA BYOK é necessário fornecer endpoint/chave própria; o app funciona sem IA.
