# Roteiro Google Play — Cyberpunk Pet (PWA → TWA)

Pesquisa de 19 de dezembro de 2026. **[Confirmado]** = consta das fontes; **[Recomendação]** = inferência prática para este projeto.

## Conclusões que decidem o caminho
1. **[Confirmado] Conta pessoal nova** (criada depois de 13/11/2023): teste fechado obrigatório com **≥12 testadores continuamente inscritos durante ≥14 dias** antes de pedir produção; revisão do pedido até ~7 dias.
2. **[Confirmado] Target API:** desde 31/08/2026, apps novas/atualizações visam **Android 16, API 36+**.
3. **[Confirmado/Recomendação] Crianças são o maior risco:** a documentação do PWABuilder avisa que PWAs Android não podem ter crianças como público-alvo e recomenda 13+; a Families policy oficial impõe requisitos muito pesados. Com chat IA BYOK, **não declarar crianças como público-alvo** (13+/mais velho), mesmo com layout acessível a todas as idades.
4. **[Confirmado] Chat IA:** proibição de conteúdo restrito + **mecanismo de reportar dentro da app**, sem sair dela.
5. **[Confirmado] GitHub Pages:** `assetlinks.json` tem de estar na **raiz da origem** (`/.well-known/assetlinks.json`). Em project page `haile-hydra.github.io/cyberpunk-pet-v2/`, tem de ser servido de `haile-hydra.github.io/.well-known/assetlinks.json` (repo de utilizador ou domínio personalizado).
6. **[Confirmado] Sem dinheiro real:** moeda só ganha a jogar não exige Google Play Billing; vender moeda/itens digitais exige, em regra, o sistema de faturação da Play.

## Conta Play Console
- **[Confirmado]** Taxa única de **25 USD**; conta pessoal para programador individual (organização exige D-U-N-S e website).
- **[Confirmado]** Nome legal/morada do perfil de pagamentos; nome legal, país e email de programador aparecem na Play (morada completa se houver monetização). Contactos verificados por código.
- **[Confirmado]** Verificação de identidade com documento oficial pode ser exigida (~3 dias úteis); preparar a app sim, publicar só depois de verificada.
- **[Recomendação]** Recrutar 16–20 testadores para margem; registar feedback/correções para o formulário de produção. Não criar conta de organização só para fugir ao teste fechado.

## TWA com Bubblewrap/PWABuilder
- **[Confirmado]** PWA por HTTPS, manifest com `name`/`short_name`, `start_url`, `display` standalone/fullscreen/minimal-ui e ícones 192+512. **[Recomendação]** `scope`, `id` estável, `theme_color`, `background_color`, `lang`, ícones `maskable`.
- **[Confirmado]** Bubblewrap lê o manifest e gera o projeto Android; PWABuilder usa Bubblewrap. Guardar projeto, `twa-manifest.json`, keystore de upload e credenciais em backup seguro.
- **[Confirmado]** Critérios de qualidade TWA: tratar falha de Digital Asset Links, offline sem HTTP 200 e 404/5xx dentro da app. **[Recomendação]** ecrã principal abre offline ou mostra estado offline jogável, nunca erro cru/404/ecrã branco; testar primeira abertura sem rede, atualização do SW e rotas inexistentes.
- **[Confirmado]** Digital Asset Links em `https://<domínio>/.well-known/assetlinks.json` com package name + SHA-256 do certificado. Com Play App Signing, incluir a fingerprint da **app signing key** da Play Console (e a de upload, para builds locais). Sem verificação, cai para Custom Tab com barra do browser.
- **[Confirmado]** Publicação em **AAB** com Play App Signing; confirmar `targetSdkVersion >= 36` no AAB final, package name permanente, `versionCode` crescente.

## Privacidade, Data safety, classificação
- **[Confirmado]** Política de privacidade obrigatória, ligada na Play Console **e dentro da app**; formulário **Data safety** obrigatório mesmo sem recolha; consistência entre ambos, incluindo SDKs/terceiros.
- **[Recomendação BYOK]** Explicar onde a chave fica, que prompts são enviados e para que fornecedor, retenção, conta própria do utilizador. Auditar pedidos de rede reais (analytics, fontes, CDNs, imagens externas) antes de declarar "não recolhe nada". URL pública estável, idealmente nos 4 idiomas.
- **[Confirmado]** Classificação **IARC** por questionário, exata e atualizada se o conteúdo mudar; declaração de **público-alvo e conteúdo** obrigatória antes de publicar.
- **[Recomendação]** Responder pelo jogo real: chat IA, texto livre, moeda virtual, violência estilizada se existir. Não otimizar respostas para baixar a classificação.

## Famílias/crianças
- **[Confirmado]** Se crianças forem público-alvo: conteúdo apropriado, sem ser mera webview, divulgação de dados de crianças, sem identificadores sensíveis, sem localização precisa, SDKs só aprovados ou atrás de ecrã de idade neutro, regras duras para texto livre/social, COPPA/RGPD, anúncios só Families Self-Certified sem publicidade comportamental.
- **[Recomendação]** Lançar sem anúncios e sem compras reais, público 13+, linguagem da ficha coerente (não vender como app para crianças pequenas), mesmo o jogo sendo fofo e acessível.

## IA e moderação
- **[Confirmado]** Política de IA abrange chatbots e geração de imagem/vídeo; programador responsável por não gerar conteúdo proibido; **reporte dentro da app** obrigatório, alimentando filtragem/moderação.
- **[Recomendação]** Botão "Reportar resposta" por mensagem, filtros entrada/saída viáveis, prompt de sistema restritivo, aviso "o pet pode enganar-se", apagar histórico/chave. Na ficha, explicar que IA é opcional com chave própria; para revisores, instruções de acesso e, se preciso, chave de teste revogável com quota baixa — nunca a chave pessoal. Verificar termos/idade mínima de cada fornecedor; BYOK não transfere a responsabilidade.

## Permissões e pagamentos
- **[Confirmado]** Permissões sensíveis só quando necessárias, em contexto e incrementais; alto risco pode exigir declaração/aprovação.
- **[Recomendação]** TWA com o mínimo (rede); evitar localização/contactos/SMS/microfone/câmara/ficheiros; notificações só ao ativar lembretes, com explicação. Rever permissões do AAB final.
- **[Confirmado]** Bens digitais pagos usam, em regra, faturação Google Play; moeda comprada só dentro do jogo; loot boxes exigem probabilidades. **[Recomendação]** UI e ficha claras: "moedas do jogo, sem valor monetário"; sem doações/pagamento externo para desbloquear itens sem rever política.

## Ficha da loja
- **[Confirmado]** Título ≤30 caracteres; descrição curta ≤80; completa ≤4.000; sem alegações de ranking, "instala já", keywords ou funcionalidades inexistentes.
- **[Confirmado]** Ícone 512×512 PNG 32-bit com alfa ≤1024 KB; feature graphic **1024×500** JPEG/PNG 24-bit sem alfa (incluído neste pacote em `google-play/feature-graphic-1024x500.png`, conferir antes de submeter); mínimo 2 screenshots, 320–3840px, maior dimensão ≤2× a menor, até 8 por tipo.
- **[Confirmado/Recomendação]** Para recomendação de jogos: ≥3 screenshots 16:9 1920×1080 ou 9:16 1080×1920 da experiência real. Preparar 4–6 portrait reais, sem molduras nem texto enganador; texto alternativo até ~140 caracteres.
- **[Confirmado]** Traduções da ficha possíveis; políticas aplicam-se a todas. **[Recomendação]** traduzir título/descrições nos 4 idiomas e screenshots se tiverem texto; mesma informação sobre IA/BYOK e moeda virtual.

## Checklist ordenado
### A. Produto/política
- [ ] Público-alvo 13+ decidido; sem anúncios/compras reais na v1.
- [ ] Chat IA na v1? Se sim: reporte na app, filtros, apagar histórico/chave, privacidade, instruções a revisores.
- [ ] Nome final, package name permanente, países/idiomas.
### B. Conta
- [ ] Conta Play Console, 25 USD, contactos verificados, identidade aprovada.
- [ ] Confirmar exposição pública de nome legal/país/email.
### C. PWA pronta
- [ ] HTTPS estável; manifest válido + maskable; SW offline/404; 4 idiomas; ecrãs pequenos/grandes; rede lenta/sem rede.
- [ ] Sem trackers desnecessários ou documentados; política de privacidade pública e na app.
### D. Android
- [ ] TWA Bubblewrap/PWABuilder; target API ≥36; permissões mínimas; keystore guardada.
- [ ] Upload AAB teste interno; fingerprint Play App Signing em `/.well-known/assetlinks.json` na raiz da origem; versão da Play abre sem barra do browser.
### E. Declarações
- [ ] Ficha completa nos idiomas; ícone/feature graphic/screenshots reais + alt text.
- [ ] Categoria, suporte, privacidade, acesso à app, anúncios, público-alvo, IARC, Data safety.
### F. Teste fechado → produção
- [ ] ≥12 testadores reais (ideal 16–20), 14 dias contínuos, uso real e feedback registado, correções publicadas.
- [ ] Pedido de produção detalhado; lançamento gradual; monitorizar crashes/reviews/reports IA.

## Fontes
- Conta/dados: https://support.google.com/googleplay/android-developer/answer/13628312
- Identidade: https://support.google.com/googleplay/android-developer/answer/9198012
- Verificação programador: https://support.google.com/googleplay/android-developer/answer/10841920?hl=en-GB
- Teste fechado contas novas: https://support.google.com/googleplay/android-developer/answer/14151465?hl=en-GB
- Target API: https://support.google.com/googleplay/android-developer/answer/11926878?hl=en-GB
- Política target API: https://support.google.com/googleplay/android-developer/answer/16561298?hl=en-GB&ref_topic=9877467&visit_id=639326959853749254-3025034287&rd=1
- TWA visão geral: https://developer.chrome.com/docs/android/trusted-web-activity
- TWA quick start/Bubblewrap/Digital Asset Links: https://developer.chrome.com/docs/android/trusted-web-activity/quick-start
- TWA Android para web devs: https://developer.chrome.com/docs/android/trusted-web-activity/android-for-web-devs
- TWA qualidade: https://developer.chrome.com/docs/android/trusted-web-activity/whats-new
- Critérios instalação PWA: https://web.dev/articles/install-criteria
- Manifest/ícones: https://web.dev/articles/add-manifest#icons
- AAB/Play App Signing FAQ: https://developer.android.com/guide/app-bundle/faq
- Assinatura: https://developer.android.com/studio/publish/app-signing.html
- Data safety: https://support.google.com/googleplay/android-developer/answer/10787469?hl=iw
- Dados/privacidade: https://support.google.com/googleplay/android-developer/answer/10144311?hl=en-GB
- IARC: https://support.google.com/googleplay/android-developer/answer/9859655
- Política classificações: https://support.google.com/googleplay/android-developer/answer/9898843
- Público-alvo: https://support.google.com/googleplay/android-developer/answer/9867159?hl=en-HK
- Families: https://support.google.com/googleplay/android-developer/answer/9893335
- Dados Families: https://support.google.com/googleplay/android-developer/answer/11043825?hl=iw&ref_topic=12797379
- IA gerada: https://support.google.com/googleplay/android-developer/answer/13985936
- Política IA explicada: https://support.google.com/googleplay/android-developer/answer/14094294
- Permissões sensíveis: https://support.google.com/googleplay/android-developer/answer/16909972?hl=en-GB
- Declarar permissões: https://support.google.com/googleplay/android-developer/answer/9214102?hl=iw&ref_topic=7072031
- Pagamentos: https://support.google.com/googleplay/android-developer/answer/9858738?hl=en-GB
- Assets ficha: https://support.google.com/googleplay/android-developer/answer/9866151?hl=en-my
- Boas práticas ficha: https://support.google.com/googleplay/android-developer/answer/13393723?hl=en-GB
- Localização: https://support.google.com/googleplay/android-developer/answer/9844778
- Funcionalidade mínima: https://support.google.com/googleplay/android-developer/answer/9898783?sjid=2317538091765186492-SA#1&2&3&4&5&6&7&87&9
- PWABuilder Android (aviso crianças, fonte não-Google): https://github.com/pwa-labs/pwabuilder/blob/HEAD/docs/builder/android.md
