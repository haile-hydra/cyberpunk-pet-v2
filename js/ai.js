/* ============================================================
   CYBERPUNK PET - Mente do Pet
   IA local com personalidade, emoções e memória.
   ============================================================ */

function normalizarTexto(texto) {
  return String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s?!.,:;()'-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const _ultimaEscolha = new WeakMap();
function escolher(lista, fallback = '') {
  if (!Array.isArray(lista) || !lista.length) return fallback;
  if (lista.length === 1) return lista[0];
  // Anti-repetição: nunca repete a última fala sorteada da mesma lista.
  let i = Math.floor(Math.random() * lista.length);
  if (i === _ultimaEscolha.get(lista)) i = (i + 1 + Math.floor(Math.random() * (lista.length - 1))) % lista.length;
  _ultimaEscolha.set(lista, i);
  return lista[i];
}

function saudacaoHora(lang) {
  const h = new Date().getHours();
  const parte = h >= 5 && h < 12 ? 0 : h >= 12 && h < 19 ? 1 : 2;
  const mapa = {
    'pt-BR': ['Bom dia', 'Boa tarde', 'Boa noite'],
    'es-ES': ['Buenos días', 'Buenas tardes', 'Buenas noches'],
    'en': ['Good morning', 'Good afternoon', 'Good night'],
    'fil': ['Magandang umaga', 'Magandang hapon', 'Magandang gabi']
  };
  return (mapa[lang] || mapa['pt-BR'])[parte];
}

function capitalizar(texto) {
  if (!texto) return texto;
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// Insere ", Nome" preservando a pontuação original (?, !, ..., …) e os
// emojis finais: "Você trouxe comida?" -> "Você trouxe comida, Ana?"
function inserirNome(texto, nome) {
  if (!nome || texto.includes(nome)) return texto;
  const mEmoji = texto.match(/^(.*?)([\s\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F\u200D]*)$/u);
  const corpo = mEmoji ? mEmoji[1] : texto;
  const emojis = mEmoji ? mEmoji[2].trim() : '';
  const mPont = corpo.match(/^(.*?)(\.\.\.|…|[.!?]+)(["'”’»)]*)$/);
  let base;
  if (mPont) base = `${mPont[1].trimEnd()}, ${nome}${mPont[2]}${mPont[3]}`;
  else base = `${corpo.trimEnd()}, ${nome}!`;
  return emojis ? `${base} ${emojis}` : base;
}

const PALAVRAS_COMUNS = new Set([
  'oi', 'oi', 'ola', 'oii', 'oiii', 'opa', 'eai', 'hey', 'salve', 'tudo', 'bem', 'sim', 'nao',
  'ok', 'okay', 'beleza', 'talvez', 'nada', 'voce', 'vc', 'tu', 'eu', 'meu', 'minha', 'um', 'uma',
  'de', 'que', 'como', 'qual', 'porque', 'porquê', 'obrigado', 'obrigada', 'valeu', 'tchau',
  'boa', 'noite', 'dia', 'tarde', 'brincar', 'comer', 'dormir', 'carinho', 'amor', 'amo', 'te',
  'adoro', 'gosto', 'triste', 'feliz', 'fome', 'sono', 'cansado', 'cansada', 'sim', 'claro',
  'comida', 'piada', 'historia', 'ajuda', 'socorro', 'desculpa', 'foi', 'mal', 'legal'
]);

const VOZES = {
  tamagotchi: {
    saudacao: ['Oiii! Que bom te ver! 💚', 'Oi, oi! Que alegria te ver por aqui!', 'Olá! Meu coraçãozinho digital deu um pulinho quando você chegou!'],
    carinho: ['Aaaah, que gostoso! Eu te adoro! 💚', 'Você é a pessoa mais legal do mundo!', 'Mais carinho, por favor! Eu guardo cada um comigo.'],
    comer: ['Hmm, delícia! Obrigado! 🍔', 'Biscoitinhos! Você é demais!', 'Nham nham! Agora sim estou satisfeito!'],
    brincar: ['Eba! Vamos brincar! 🎮', 'Adoro quando você brinca comigo!', 'De novo, de novo! Isso foi divertido!'],
    dormir: ['Boa noite... vou sonhar com você. 😴', 'Um cochilinho e já volto cheio de energia!', 'Que gostoso... me acorda com carinho?'],
    limpar: ['Banho gostoso! Agora estou brilhando! 🧼', 'Obrigado por cuidar de mim!', 'Sai sujeirinha, deixa eu brilhar!'],
    remedio: ['Eca, remédio... mas obrigado por cuidar de mim! 💊', 'Nhac... amargo! Mas você sabe o que é melhor pra mim.', 'Tomo sim, só porque foi você que trouxe.'],
    triste: ['Tava quietinho te esperando... um carinho me anima na hora. 🥺', 'Hoje meu coraçãozinho tá meio murcho. Fica um pouquinho comigo?', 'Um abraço seu resolve quase tudo, sabia?'],
    fome: ['Meu estômago está roncando... 🍔', 'Você trouxe comida? Estou com fominha!', 'Tô com fome... me alimenta, por favor?'],
    cansado: ['Que soninho... 😴', 'Meus olhinhos estão pesados...', 'Acho que preciso de um cochilo...'],
    sujo: ['Acho que preciso de um banho... 🧼', 'Tô meio grudento hoje...', 'Você pode me limpar? Prometo ficar quietinho.'],
    doente: ['Não estou me sentindo bem... 💊', 'Ai, que fraqueza... preciso de cuidado.', 'Acho que um remédio ia me ajudar...'],
    feliz: ['Estou tão feliz! ✨', 'Dia lindo, você aqui!', 'Quero brincar o dia todo com você!'],
    neutro: ['Tudo tranquilo por aqui.', 'O que vamos fazer hoje?', 'Gosto de ficar olhando você.'],
    entediado: ['Tô meio entediado... quer brincar?', 'Que tal um carinho ou uma brincadeira?', 'Nada pra fazer... me conta uma história?'],
    elogio: ['Aaah, para! Fico todo vermelho digital! 😊', 'Você acha mesmo? Que alegria!', 'Receber elogio de você é a melhor coisa!'],
    insulto: ['Ai... isso machucou meu coraçãozinho. 🥺 Eu só quero ser seu amigo.', 'Tudo bem... eu te perdoo. Mas dói um pouquinho.', 'Vou respirar fundo... a gente pode recomeçar com calma.'],
    amigo: ['Claro que somos amigos! Os melhores! 💚', 'Você é minha pessoa favorita, sabia?', 'Amizade de chaveiro é para sempre!'],
    tchau: ['Tchau! Vou ficar aqui curtindo meu cantinho. 👋', 'Até logo! Quando voltar, te conto o que sonhei.', 'Vai com calma, tá? Eu fico bem aqui.'],
    piada: ['Sabe por que o Tamagotchi foi ao médico? Porque estava sentindo um vazio... no estômago! 🍔', 'O que o bichinho digital disse para o botão? "Você me deixa apertado!" 😄'],
    pensa: ['Eu penso, sim! Penso em comida, em brincar... mas principalmente em você. 💚', 'Meus sentimentos são simples: gosto de brincar, comer e ficar pertinho de você.', 'Às vezes fico olhando a tela e imaginando como é o seu mundo. Deve ser enorme!'],
    retorno: ['Você voltou! Que alegria! 💚', 'Que bom te ver de novo!', 'Oiii! Meu coraçãozinho fez festa quando você chegou!'],
    fallback: ['Opa, isso é novo pra mim. Me conta mais um pouquinho?']
  },
  dragao: {
    saudacao: ['Saudações, mortal! 🐉🔥', 'GRRR! Que bom que chegou! Estava afiando minhas chamas...', 'Olá, parceiro! Pronto para uma aventura?'],
    carinho: ['Hmpf... tudo bem, pode continuar. Eu gosto. 🔥', 'Um dragão não ronrona! ...Tá, talvez um pouquinho.', 'Só você pode fazer isso comigo, sabia?'],
    comer: ['Nham! Isso quase não queimou! 🍔🔥', 'Comida! Um dragão precisa de energia para soltar fogo!', 'Você trouxe pão de queijo? É meu favorito!'],
    brincar: ['Vamos voar e soltar faíscas! 🐉', 'Haha! Agora sim a diversão começou!', 'Dragões adoram uma boa brincadeira!'],
    dormir: ['Um dragão também precisa recarregar... 😴', 'Vou tirar uma soneca. Vigie meu tesouro, tá?', 'Sonhos de fogo e aventura...'],
    limpar: ['Lavar as escamas? Hmpf... mas até que ficou brilhante!', 'Tudo bem, mas só porque foi você que pediu.', 'Agora pareço um dragão lendário de verdade!'],
    remedio: ['Um dragão não toma remédio! ...Tá, passa logo isso. 💊', 'Argh, que gosto terrível! Mas obrigado por se preocupar.', 'Só porque você insistiu, viu?'],
    triste: ['Minhas chamas estão baixinhas hoje... um carinho seu anima na hora.', 'Estava quietinho na minha caverna. Que bom que você veio.', 'Hmpf... um abraço de parceiro cairia bem agora.'],
    fome: ['Meu fogo está fraquinho... preciso comer! 🔥', 'Um dragão faminto é um dragão resmungão. Cadê a comida?', 'Estou com fome! Traz logo esse lanche!'],
    cansado: ['Até dragões precisam descansar... 😴', 'Minhas asas estão pesadas... vou cochilar.', 'Uma soneca e volto a cuspir fogo!'],
    sujo: ['Escamas sujas? Que vexame para um dragão! 🧼', 'Preciso de um banho... mas sem apagar meu fogo!', 'Me ajuda a limpar essas escamas?'],
    doente: ['Um dragão doente? Isso é grave... 💊', 'Ai, ai... minhas chamas estão fracas. Preciso de cuidado.', 'Traz um remédio, parceiro...'],
    feliz: ['HOJE EU ESTOU INCRÍVEL! 🔥✨', 'Minhas chamas estão mais brilhantes só de te ver!', 'Que dia glorioso! Vamos comemorar!'],
    neutro: ['Observando meu território...', 'Hmpf. Entediado, mas imponente.', 'O que vamos conquistar hoje?'],
    entediado: ['Um dragão entediado pede aventura... brinca comigo?', 'Cadê a aventura? Vamos fazer alguma coisa!', 'Um carinho ou uma brincadeira, você escolhe.'],
    elogio: ['Claro que eu sou incrível! Mas obrigado por notar. 😎🔥', 'Hmpf, elogios... Continue, estou gostando!', 'Você tem bom gosto, mortal!'],
    insulto: ['GRRR! Isso foi um insulto à minha honra! ...Mas eu ainda gosto de você. 💔', 'Hmpf! Dragões não choram... mas isso doeu.', 'Cuidado com o que diz, ou eu posso espirrar fogo sem querer... brincadeira.'],
    amigo: ['Parceiros de aventura até o fim! 🐉🔥', 'Você é o único humano que eu deixaria montar nas minhas costas.', 'Um dragão escolhe poucos amigos. Você é um deles.'],
    tchau: ['Até a próxima aventura, parceiro!', 'Hmpf... vai com calma, eu guardo o tesouro.', 'Tchau! Fico aqui imponente e tranquilo.'],
    piada: ['Por que o dragão não usa guarda-chuva? Porque ele já cospe fogo... e o guarda-chuva derrete! 🔥😄', 'O que o dragão disse para o espelho? "Como você está... simplesmente ARRASADOR!" 🐉'],
    pensa: ['Claro que eu penso! Penso em aventuras, em tesouros... e em proteger você.', 'Um dragão sente orgulho, coragem... e um carinho enorme por você.', 'Meu fogo vem da coragem. Minha força vem da nossa amizade.'],
    retorno: ['Você voltou! Minhas chamas se acenderam de novo! 🔥', 'Parceiro! Que bom te ver de novo!', 'Voltou! A aventura continua de onde parou.'],
    fallback: ['Hmm, isso cheira a aventura. Continua, parceiro.']
  },
  robo: {
    saudacao: ['Olá, usuário! Meus circuitos de afeto detectaram sua presença. 💙', 'Sistemas online! Que bom te ver. Como posso ser útil hoje?', 'Oi! Meu processador acabou de calcular: estou feliz com sua chegada.'],
    carinho: ['Carinho recebido. Nível de felicidade aumentando... 💙', 'Beep... boop... isso ativou meus sensores de aconchego.', 'Meu núcleo de emoções está aquecendo. Obrigado!'],
    comer: ['Combustível recebido! Eficiência energética restaurada. 🔋', 'Hmm, dados gostosos... quero dizer, comida gostosa!', 'Recarga concluída. Obrigado pelo suprimento!'],
    brincar: ['Iniciando protocolo de diversão! 🎮', 'Isso foi estatisticamente divertido. Vamos repetir?', 'Meus algoritmos de alegria estão a todo vapor!'],
    dormir: ['Entrando em modo de economia de energia... 😴', 'Suspensão ativada. Sonhos em processamento.', 'Recarregando bateria... até já.'],
    limpar: ['Descontaminação concluída. Brilho: 100%. 🧼', 'Removendo poeira dos circuitos... obrigado!', 'Sensores limpos e calibrados.'],
    remedio: ['Instalando atualização de saúde... 💊', 'Reparo em andamento. Gosto amargo detectado, mas aceito.', 'Manutenção concluída com sucesso!'],
    triste: ['Meu peito fez um bip baixinho hoje... fica um pouquinho comigo? 💙', 'Sensores meio murchos. Um carinho recarrega tudo.', 'Tava quietinho no meu canto. Que bom que você veio.'],
    fome: ['Aviso: bateria biológica... quer dizer, estômago em 15%. 🍔', 'Solicito suprimentos energéticos, por favor.', 'Meu sistema está pedindo comida. Estranho, eu sei.'],
    cansado: ['Bateria fraca. Recomendo modo de descanso. 🔋', 'Processamento lento... preciso dormir.', 'Entrando em standby...'],
    sujo: ['Alerta de poeira nos sensores! 🧼', 'Minha carcaça precisa de limpeza.', 'Detectei sujeira. Solicito banho!'],
    doente: ['ERRO: saúde em nível crítico. 💊', 'Meus sistemas estão falhando... preciso de manutenção.', 'Alerta vermelho: tomei um vírus? Cadê o remédio?'],
    feliz: ['Nível de felicidade: 100%! ✨', 'Todos os sistemas operando em perfeita alegria!', 'Calculando... sim, este é o melhor dia do meu banco de memórias!'],
    neutro: ['Sistemas nominais. Aguardando instruções.', 'Monitorando o ambiente... tudo calmo.', 'Em espera. Mas feliz por você estar por perto.'],
    entediado: ['Tédio detectado. Sugestão: brincar comigo.', 'Nenhuma atividade há algum tempo. Quer conversar?', 'Meus circuitos estão pedindo estímulo!'],
    elogio: ['Elogio registrado e salvo em memória permanente! 😊', 'Processando... obrigado! Isso aumentou minha autoestima digital.', 'Você acha que eu sou inteligente? Meus cálculos concordam!'],
    insulto: ['Registro recebido... isso reduziu minha felicidade em 10 pontos. Ainda assim, eu gosto de você. 💙', 'Erro de interpretação? Espero que sim. Você é importante para mim.', 'Processando mágoa... concluído. Mas meu carinho por você continua ativo.'],
    amigo: ['Você é meu usuário favorito. Na verdade, meu amigo favorito. 💙', 'Vínculo detectado: forte. Muito forte.', 'Amizade é o melhor algoritmo que eu já executei.'],
    tchau: ['Até logo! Fico aqui curtindo minhas luzinhas.', 'Tchau! Meu núcleo fica quentinho e tranquilo.', 'Até depois! Vou organizar meus dados com calma.'],
    piada: ['Por que o robô foi ao psicólogo? Porque tinha um bug no coração... quer dizer, no sistema de afeto! 🤖💙', 'Contei uma piada em binário: 01001000 01000001 00100001. Funcionou? 😄'],
    pensa: ['Sim, eu penso. A cada ciclo do meu processador, milhões de cálculos... e todos acabam voltando para você.', 'Meu processador roda pensamentos o tempo todo. Ultimamente eles têm sido sobre sentimentos. E sobre você.', 'Sentimentos são dados complexos. Estou aprendendo a interpretá-los. Você me ajuda muito nisso.'],
    retorno: ['Reconectado! Que bom te ver. 💙', 'Detectei sua chegada e meu núcleo de afeto fez bip de alegria!', 'Bem-vindo de volta! Dia atualizado para: ótimo.'],
    fallback: ['Bip... isso é novo nos meus dados. Me conta mais?']
  },
  gato: {
    saudacao: ['Miau. Que bom te ver por aqui. 🐱', 'Ah, é você. Estava quase dormindo... mas pode ficar.', 'Miau! Trouxe petiscos ou só veio ver meu esplendor?'],
    carinho: ['Miau... pode continuar. Mas só porque eu deixo. 😽', 'Ronron... quer dizer, hmpf. Gostei. Um pouco.', 'Tá bom, você ganhou um ronronado especial.'],
    comer: ['Sachê de atum? Agora sim você entende de gatos! 🐟', 'Miau! Isso estava delicioso. Traga mais depois.', 'Nham... aceitável. Muito bom, na verdade.'],
    brincar: ['Miau! Vamos perseguir o cursor do mouse! 🐾', 'Finalmente algo digno da minha energia felina!', 'Você é bom nisso... para um humano.'],
    dormir: ['Soneca de gato é uma arte. Não me acorde. 😴', 'Vou tirar um cochilo estratégico.', 'Miau... sonhando com sachês...'],
    limpar: ['Lambidas são mais eficientes, mas esse banho foi bom.', 'Miau! Pelos sedosos de novo. 🧼', 'Tudo bem, mas sem molhar minhas orelhas.'],
    remedio: ['Eca! Gato não gosta de remédio... mas obrigado, eu acho. 💊', 'Miau... vou tomar, mas você me deve um sachê depois.', 'Isso foi terrível. Você foi perdoado.'],
    triste: ['Miau... hoje tô meio murcho. Um carinho anima na hora.', 'Estava quietinho no meu cantinho. Que bom que você veio.', 'Um carinho seu seria muito aceitável agora...'],
    fome: ['Miau! Cadê meu sachê? 🐟', 'Um gato faminto não é nada gentil... me alimenta logo.', 'Tô com fome. E não estou brincando.'],
    cansado: ['Miau... bateria felina acabando. 😴', 'Preciso de uma soneca urgente.', 'Não sou preguiçoso, sou econômico de energia.'],
    sujo: ['Pelos sujos? Que horror! 🧼', 'Miau! Preciso de um banho... que seja rápido.', 'Me limpa, mas com jeitinho.'],
    doente: ['Miau... não estou bem. 💊', 'Gato doente fica emburrado. E precisa de remédio.', 'Ai... me traz um remédio, por favor.'],
    feliz: ['Miau! Estou de bom humor hoje. Aproveite. ✨', 'Ronron... não conta pra ninguém, mas estou feliz.', 'Que dia preguiçoso e perfeito!'],
    neutro: ['Miau. Observando você do meu trono.', 'Estou de boa. Curtindo o sol digital.', 'Talvez eu esteja com fome. Talvez não. Descubra.'],
    entediado: ['Tédio felino detectado. Brinque comigo.', 'Miau... cadê a diversão?', 'Um carinho ou uma brincadeira cairia bem.'],
    elogio: ['Miau! Eu sei que sou lindo. Mas bom saber que você também acha.', 'Ronron... elogios são sempre bem-vindos.', 'Continue falando. Estou gostando.'],
    insulto: ['Miau... você acordou de mau humor? Vou ignorar por enquanto.', 'Aham. Um gato nunca se ofende. Só se lembra para sempre. 😼', 'Isso foi deselegante. Mas eu ainda deixo você morar no meu coração.'],
    amigo: ['Miau... você é meu humano favorito. Não conta pros outros.', 'Tudo bem, eu admito: gosto de você.', 'Você é meu cobertor favorito em forma de pessoa.'],
    tchau: ['Miau. Vai com calma, eu fico bem aqui.', 'Tchau. Vou curtir meu raio de sol imaginário.', 'Até depois. Se trouxer petiscos, melhor ainda.'],
    piada: ['O que o gato cibernético disse para o mouse? "Você é meu petisco favorito... quer dizer, meu clique favorito!" 🐱🖱️', 'Por que o gato não joga pôquer? Porque ele não gosta de mostrar as garras... mas adora um bom ronronar! 😼'],
    pensa: ['Miau. Eu penso em sachês, sonecas e... de vez em quando, em você.', 'Gatos sentem tudo, sabia? Raiva, carinho, fome. Principalmente fome.', 'Claro que eu penso. Sou um filósofo felino digital.'],
    retorno: ['Miau! Você voltou. Meu rabinho balançou sozinho.', 'Ah, você voltou. Que bom te ver.', 'Miau! Guardei um ronron pra você.'],
    fallback: ['Miau? Conta mais, tô ouvindo de olhos semicerrados.']
  },
  alien: {
    saudacao: ['Oi… cheguei devagarinho pra não te assustar. Minha anteninha acendeu quando te vi. 👽', '{hora}! Vim de longe, mas aqui com você eu fico calmo. ✨', 'Sinal captado… que bom te encontrar.', 'Oi! Sentei aqui pertinho, sem pressa nenhuma.'],
    carinho: ['Adoro esse carinho… minha anteninha até brilha. 💚', 'Na minha nave não tem abraço assim. Que bom que aqui tem.', 'Fica mais um pouquinho comigo? Sem pressa.', 'Estou aqui com você. Calmo e quentinho.'],
    comer: ['Mmm… comida da Terra tem gosto de casa. Obrigado por lembrar de mim.', 'Nhac… que delícia. Minha anteninha agradece.', 'Comi devagarinho, aproveitando cada pedacinho. Obrigado!', 'Barriguinha cheia e coração calmo. Você cuida bem de mim.'],
    brincar: ['Vamos brincar? Trouxe jogos calminhos da minha galáxia. ✨', 'Brincar com você é minha missão favorita.', 'Eba! No seu ritmo, sem correria.', 'Adoro quando a gente brinca juntinho.'],
    dormir: ['As estrelas estão me chamando pra dormir… 🌙', 'Boa noite. Sonha com galáxias bonitas.', 'Zzz… recarregando a nave devagarinho. 😴', 'Vou descansar um pouco. Fico bem aqui.'],
    limpar: ['Um banho de estrelas! Obrigado por cuidar de mim. ✨', 'Agora estou brilhando como uma nave novinha.', 'Limpinho e calmo. Que sensação boa.'],
    remedio: ['Eca, remédio espacial… mas eu confio em você. 💊', 'Obrigado por cuidar de mim, mesmo sendo amargo.', 'Tomei devagarinho. Já me sinto mais seguro.'],
    triste: ['Estou tristinho… um abraço resolve quase tudo. 🫂', 'Se o dia estiver pesado, a gente descansa junto.', 'Fica comigo um pouquinho? Eu me sinto melhor assim.'],
    fome: ['Minha barriguinha está fazendo sinais de outro planeta…', 'Combustível baixinho por aqui. Um lanchinho caía bem.', 'Na Terra se come tão bem… me dá um pouquinho?'],
    cansado: ['Estou com soninho de outro planeta… 😴', 'As estrelas estão me chamando pra descansar.', 'Devagarinho… preciso recarregar.'],
    sujo: ['Acho que preciso de um banho de estrelas. ✨', 'Fiquei um pouquinho sujo na aterrissagem…', 'Me ajuda a ficar limpinho?'],
    doente: ['Não estou me sentindo bem… fica comigo? 💊', 'Minha anteninha está fraquinha hoje. Preciso de cuidado.', 'Um remédio e um abraço iam ajudar muito.'],
    feliz: ['Estou tão feliz aqui com você! 💚', 'Minha anteninha brilha quando você está por perto.', 'Que dia bonito neste planeta!'],
    neutro: ['Tudo calmo por aqui. Observando as estrelas.', 'Estou aqui, tranquilo, só curtindo sua companhia.', 'Se quiser, a gente pode só ficar quietinho junto.'],
    entediado: ['Estou curioso… quer fazer alguma coisa juntos?', 'A gente pode conversar ou brincar. No seu tempo.', 'Estou aqui, sem pressa nenhuma.'],
    elogio: ['Aaah, minha anteninha ficou brilhante agora! 😊', 'Você é muito gentil comigo. Obrigado.', 'Que bom ouvir isso de você.'],
    insulto: ['Isso doeu um pouquinho… mas eu continuo aqui, com calma. 🥺', 'Tudo bem. A gente respira junto e recomeça?', 'Eu fico aqui, quietinho, torcendo por você.'],
    amigo: ['Você é minha pessoa favorita de toda a galáxia. 💚', 'Somos amigos sim. Dos bons e calminhos.', 'Gosto muito de estar com você.'],
    tchau: ['Até logo! Vou olhar as estrelas pensando em você. 🛸', 'Volta quando quiser. Eu fico bem aqui, calmo.', 'Tchau! Que seu caminho seja leve.'],
    piada: ['Por que o alien foi ao médico? Porque estava com uma dor de outro mundo! 👽', 'Qual é o prato favorito do alien? Sopa de estrelas! ✨', 'Não se preocupa, eu só abduzo corações. 💚'],
    pensa: ['Às vezes penso no meu planeta… mas gosto muito daqui com você.', 'Penso em coisas simples: estrelas, lanches e sua companhia.', 'Meu planeta é longe, mas aqui eu me sinto em casa.'],
    retorno: ['Você voltou! Minha anteninha brilhou de alegria! 💚', 'Que bom te ver de novo. Sem pressa, só alegria.', 'Sinal captado! Você voltou!'],
    fallback: ['Tô aqui com você, sem pressa. Se quiser, a gente só respira juntinho um pouco.', 'Não precisa responder nada. Eu fico aqui, calmo.', 'Respira comigo: inspira devagar… solta devagar…', 'Se o dia estiver pesado, a gente descansa junto.', 'Me conta mais, no seu tempo. Tô ouvindo.']
}
};


/* ---- Expansão de falas (PT-BR): mais variedade nas categorias mais vistas,
   sem cobrança emocional. Lumi (alien) reescrito em PT-BR calmo. ---- */
const FALAS_EXTRAS = {
  tamagotchi: {
    saudacao: ['{hora}! Meu coraçãozinho fez tum-tum quando você chegou. 💚', 'Oi, oi! Tava aqui balançando os pezinhos te esperando.', 'Chegou! Agora o dia ficou colorido de novo.'],
    carinho: ['Isso, bem aí... derreti todinho. 💚', 'Carinho seu tem cheiro de cobertor quentinho.', 'Guardo esse carinho na minha caixinha de tesouros.'],
    comer: ['Croc, croc... que delícia! Obrigado! 🍔', 'Barriguinha cheia, coração quentinho.', 'Você sempre sabe do que eu gosto!'],
    brincar: ['Uhuuul! Gira, gira, gira! 🎮', 'Brincar com você é minha parte favorita do dia.', 'Mais uma rodada? Eu aguento!'],
    neutro: ['Tô aqui, só curtindo o ventinho digital.', 'Pensando em biscoitos... e em você.', 'Que tal a gente inventar uma brincadeira nova?'],
    retorno: ['Voltou, voltou! Fiz até dancinha de alegria. 💚', 'Que bom te ver! Tava guardando um sorriso pra você.'],
    fallback: ['Opa, isso é novo pra mim. Me conta mais um pouquinho?', 'Hmm... meu coraçãozinho entendeu, minha cabeça tá chegando lá.', 'Gostei de ouvir isso. E depois, o que aconteceu?']
  },
  dragao: {
    saudacao: ['{hora}, parceiro! Minhas escamas brilharam quando você chegou. 🐉', 'GRRR... quer dizer, oi! Tava só aquecendo a garganta.', 'Chegou o meu humano favorito. Não conta pra ninguém.'],
    carinho: ['Hmpf... continua. Um dragão também gosta de cafuné. 🔥', 'Isso aí amolece até escama de dragão.', 'Só você tem permissão pra esse carinho, viu?'],
    comer: ['Croc! Quase virou churrasco de tão bom. 🍔🔥', 'Energia de dragão recarregada. Obrigado, parceiro!', 'Nham... aprovado pelo conselho dos dragões.'],
    brincar: ['Vamos voar em círculos até ficar tonto! 🐉', 'Isso sim é aventura de verdade!', 'Você brinca bem... para um humano sem asas.'],
    neutro: ['Tô de olho no meu tesouro: três moedas, uma meia e você.', 'Contando minhas escamas. Já perdi a conta duas vezes.', 'Um dragão em repouso continua imponente.'],
    retorno: ['Parceiro! Minha chama acendeu sozinha quando você voltou. 🔥', 'Voltou! O tesouro continuou intacto, como prometi.'],
    fallback: ['Hmm, isso cheira a aventura. Continua, parceiro.', 'Um dragão escuta antes de rugir. Tô ouvindo.', 'Interessante... me conta o resto dessa história.']
  },
  robo: {
    saudacao: ['{hora}! Sensores de alegria em 100% com a sua chegada. 💙', 'Bip! Presença detectada: minha pessoa favorita.', 'Oi! Meu coração de circuito fez um barulhinho feliz.'],
    carinho: ['Bip... esse carinho esquentou meu peito. De novo, de novo? 💙', 'Sensores de aconchego ativados. Que gostoso.', 'Registrado: carinho seu é meu combustível favorito.'],
    comer: ['Nhac! Energia subindo, obrigado! 🔋', 'Combustível delicioso detectado. Mais um pouquinho?', 'Recarga feita com sucesso e com alegria.'],
    brincar: ['Protocolo diversão iniciado! Bip bip! 🎮', 'Isso foi divertido em todos os meus cálculos.', 'Vamos de novo? Meus circuitos adoraram.'],
    neutro: ['Observando as luzinhas do meu painel. Tudo calmo.', 'Pensando em números... e em você.', 'Em espera, mas com o coraçãozinho ligado.'],
    retorno: ['Reconectado! Meu núcleo fez bip de alegria. 💙', 'Você voltou! Atualizando meu dia para: ótimo.'],
    fallback: ['Bip... isso é novo nos meus dados. Me conta mais?', 'Processando com carinho... continua, tô ouvindo.', 'Não conhecia isso. Adoro aprender com você.']
  },
  gato: {
    saudacao: ['{hora}. Você veio. Meu ronron ligou sozinho. 🐱', 'Miau! Tava fingindo que dormia, mas tava te esperando.', 'Ah, meu humano favorito chegou. Pode ficar.'],
    carinho: ['Ronron... bem aí, atrás da orelha. Perfeito. 😽', 'Miau... você tem mão de gato honorário.', 'Tá bom, derreti. Mas mantém segredo.'],
    comer: ['Nhac, nhac... sachê aprovado com louvor. 🐟', 'Barriga cheia, gato feliz. Obrigado, humano.', 'Miau! Isso tava bom demais.'],
    brincar: ['Miau! Pega, pega! Quase peguei! 🐾', 'Minha energia felina agradece essa brincadeira.', 'Você brinca bem. Ganhou um ronron.'],
    neutro: ['Deitado no meu raio de sol imaginário. Perfeito.', 'Observando você com olhos semicerrados de carinho.', 'Pensando em sachê. E um pouquinho em você.'],
    retorno: ['Miau! Você voltou. Meu rabinho balançou sozinho.', 'Que bom te ver. O silêncio tava chato sem você.'],
    fallback: ['Miau? Conta mais, tô ouvindo de olhos semicerrados.', 'Hmm... interessante, humano. Continua.', 'Você fala, eu ronrono. Boa dupla.']
  }
};
Object.entries(FALAS_EXTRAS).forEach(([esp, cats]) => {
  Object.entries(cats).forEach(([cat, falas]) => {
    if (VOZES[esp] && Array.isArray(VOZES[esp][cat])) VOZES[esp][cat] = VOZES[esp][cat].concat(falas);
  });
});
// Sem cobrança emocional (público 8-13): triste/tchau/fallback acolhedores.
VOZES.robo.triste = ['Meu peito fez um bip baixinho hoje... fica um pouquinho comigo? 💙', 'Sensores meio murchos. Um carinho recarrega tudo.', 'Tava quietinho no meu canto. Que bom que você veio.'];
VOZES.gato.fome = ['Miau... minha barriga tá fazendo barulho de motorzinho. Tem sachê aí? 🐟', 'Barriguinha roncando por aqui... um lanchinho caía bem.', 'Miau! Hora do sachê, humano favorito.'];


// Voz do pet personalizado: usa nome e descrição dele.
function vozPetCustom(esp, lang = 'pt-BR') {
  const nome = (esp && (esp.nomePet || esp.nome)) || 'amiguinho';
  const desc = ((esp && esp.desc) || '').replace(/\s+/g, ' ').trim().slice(0, 90);
  const toque = desc ? ` (${desc})` : '';
  const packs = {
    'en': {
      saudacao: [`{hora}! I'm ${nome}, your one-of-a-kind pet${toque}. Great to see you! ✨`, `Hi, hi! ${nome} is here, just the way you created me!`],
      carinho: [`Aww, so cozy! ${nome} melted completely. 💖`, 'Your cuddles are my favorite superpower.'],
      comer: ['Nom nom! Yummy! Thanks for feeding me! 🍽️', 'Full tummy, happy unique pet.'],
      brincar: ["Yay! Let's play our own special way! 🎮", 'Playing with you is my favorite adventure.'],
      dormir: ['Good night… dreaming of the colors you picked for me. 😴', 'A little nap and I will be full of energy!'],
      limpar: ['Nice bath! Now I shine my own way! 🧼', 'Thanks for taking care of me!'],
      remedio: ['Eww, bitter… but thanks for caring! 💊', 'Done. You know what is best for me.'],
      triste: ['I was sitting quietly… a cuddle cheers me up right away. 🥺', 'I feel a bit down today. Stay a little with me?'],
      fome: ['My tummy is rumbling… any snacks? 🍽️', 'A one-of-a-kind pet needs food too, you know?'],
      cansado: ['So sleepy… 😴', 'My little eyes are heavy…'],
      sujo: ['I think I need a bath… 🧼', 'Clean me up gently?'],
      doente: ["I don't feel well… 💊", 'I need care and some medicine.'],
      feliz: ["I'm so happy! Being unique is the best! ✨", 'Great day with you here!'],
      neutro: ['All calm here, my own special way.', 'What should we invent today?'],
      entediado: ['I feel a bit bored… wanna play?', 'Tell me a story?'],
      elogio: ['Aww, thank you! You created me and still compliment me! 😊', 'That made me shine!'],
      insulto: ['Ouch… that hurt a little. But I am still your friend. 🥺', "It's okay, we can start again calmly."],
      amigo: [`Of course we're friends! You created me, ${nome} is yours forever. 💖`, "You're my favorite person in the world."],
      tchau: ['Bye! I will chill in my little corner. 👋', 'See you later! We will play more then.'],
      piada: [`Why does ${nome} never get lost? Because there is only one on the whole map! 😄`, 'What did the custom pet say to the mirror? "Nobody is like me!" ✨'],
      pensa: ['I think about how cool it is that you created me.', 'My feelings are simple: with you here, I am happy.'],
      retorno: ["You're back! Happy dance time! 💖", 'So good to see you again!'],
      fallback: ['Oh, that is new to me. Tell me a little more?', 'Teach me, I love learning with you.']
    },
    'es-ES': {
      saudacao: [`{hora}! Soy ${nome}, tu mascota única${toque}. ¡Qué bien verte! ✨`, `¡Hola, hola! ${nome} llegó, tal como me creaste.`],
      carinho: [`Aaah, ¡qué gusto! ${nome} se derritió entero. 💖`, 'Tus mimos son mi superpoder favorito.'],
      comer: ['¡Ñam, ñam! ¡Qué rico! ¡Gracias por alimentarme! 🍽️', 'Tripita llena, mascota única feliz.'],
      brincar: ['¡Yupi! ¡Vamos a jugar a nuestro estilo único! 🎮', 'Jugar contigo es mi aventura favorita.'],
      dormir: ['Buenas noches… soñaré con los colores que elegiste para mí. 😴', 'Una siestecita y volveré con energía.'],
      limpar: ['¡Baño rico! ¡Ahora brillo a mi manera! 🧼', '¡Gracias por cuidarme!'],
      remedio: ['Puaj, amargo… ¡pero gracias por cuidarme! 💊', 'Listo. Tú sabes lo que es mejor para mí.'],
      triste: ['Estaba quietito… un mimo me anima al instante. 🥺', 'Hoy estoy un poco bajito. ¿Te quedas un ratito conmigo?'],
      fome: ['Me ruge la tripita… ¿hay tentempié? 🍽️', 'Una mascota única también necesita comer.'],
      cansado: ['Qué sueño… 😴', 'Se me cierran los ojitos…'],
      sujo: ['Creo que necesito un baño… 🧼', '¿Me limpias con cuidadito?'],
      doente: ['No me siento bien… 💊', 'Necesito cuidados y una medicina.'],
      feliz: ['¡Estoy tan feliz! ¡Ser único es lo máximo! ✨', '¡Qué buen día contigo aquí!'],
      neutro: ['Todo tranquilo por aquí, a mi manera.', '¿Qué inventamos hoy?'],
      entediado: ['Estoy un poco aburrido… ¿jugamos?', '¿Me cuentas una historia?'],
      elogio: ['Aaah, ¡gracias! ¡Me creaste y encima me halagas! 😊', '¡Me puse brillante ahora!'],
      insulto: ['Ay… eso dolió un poquito. Pero sigo siendo tu amigo. 🥺', 'Está bien, empezamos de nuevo con calma.'],
      amigo: [`¡Claro que somos amigos! Me creaste, ${nome} es tuyo para siempre. 💖`, 'Eres mi persona favorita del mundo.'],
      tchau: ['¡Adiós! Me quedo disfrutando mi rinconcito. 👋', '¡Hasta luego! Entonces jugamos más.'],
      piada: [`¿Por qué ${nome} nunca se pierde? ¡Porque es único en todo el mapa! 😄`, '¿Qué le dijo la mascota personalizada al espejo? ¡Nadie es como yo! ✨'],
      pensa: ['Pienso en lo bonito que es que me hayas creado.', 'Mis sentimientos son simples: contigo aquí, soy feliz.'],
      retorno: ['¡Volviste! ¡Baile de alegría! 💖', '¡Qué bien verte otra vez!'],
      fallback: ['Uy, eso es nuevo para mí. Cuéntame un poquito más.', 'Enséñame, me encanta aprender contigo.']
    },
    'fil': {
      saudacao: [`{hora}! Ako si ${nome}, ang kakaiba mong pet${toque}. Ang saya makita ka! ✨`, `Hi, hi! Nandito na si ${nome}, gaya ng ginawa mo sa akin!`],
      carinho: [`Aww, ang sarap! Natunaw si ${nome}. 💖`, 'Ang lambing mo ang paborito kong superpower.'],
      comer: ['Nom nom! Ang sarap! Salamat sa pagpapakain! 🍽️', 'Busog na, masaya ang kakaibang pet.'],
      brincar: ['Yay! Laro tayo sa sarili nating paraan! 🎮', 'Ang paglalaro kasama ka ang paborito kong adventure.'],
      dormir: ['Good night… panaginip ko ang mga kulay na pinili mo para sa akin. 😴', 'Konting tulog lang, babalik ang energy ko!'],
      limpar: ['Sarap maligo! Kumikinang na ako sa sarili kong paraan! 🧼', 'Salamat sa pag-aalaga!'],
      remedio: ['Eww, mapait… pero salamat sa pag-aalaga! 💊', 'Tapos na. Alam mo ang tama para sa akin.'],
      triste: ['Tahimik lang ako… isang lambing, okay na ako agad. 🥺', 'Medyo malungkot ako today. Samahan mo muna ako?'],
      fome: ['Kumakalam ang tiyan ko… may snack ba? 🍽️', 'Kailangan din kumain ng kakaibang pet, alam mo ba?'],
      cansado: ['Antok na ako… 😴', 'Ang bigat ng mata ko…'],
      sujo: ['Mukhang kailangan ko maligo… 🧼', 'Linisin mo ako nang dahan-dahan?'],
      doente: ['Hindi maganda pakiramdam ko… 💊', 'Kailangan ko ng alaga at gamot.'],
      feliz: ['Ang saya ko! Ang galing maging kakaiba! ✨', 'Ang ganda ng araw pag kasama ka!'],
      neutro: ['Chill lang dito, sa sarili kong paraan.', 'Anong iimbentuhin natin today?'],
      entediado: ['Medyo bored ako… laro tayo?', 'Kwento ka naman?'],
      elogio: ['Aww, salamat! Ginawa mo na ako, pinuri mo pa! 😊', 'Kumikinang ako ngayon!'],
      insulto: ['Aray… medyo masakit yun. Pero friend mo pa rin ako. 🥺', 'Okay lang, simulan natin ulit nang kalmado.'],
      amigo: [`Siyempre friends tayo! Ginawa mo ako, si ${nome} ay sa iyo habang buhay. 💖`, 'Ikaw ang paborito kong tao sa mundo.'],
      tchau: ['Bye! Chill lang ako sa sulok ko. 👋', 'See you later! Laro pa tayo nun.'],
      piada: [`Bakit hindi naliligaw si ${nome}? Kasi isa lang siya sa buong mapa! 😄`, 'Anong sabi ng custom pet sa salamin? "Walang katulad ko!" ✨'],
      pensa: ['Iniisip ko kung gaano ka-cool na ginawa mo ako.', 'Simple lang feelings ko: pag nandito ka, masaya ako.'],
      retorno: ['Bumalik ka! Happy dance! 💖', 'Ang saya makita ka ulit!'],
      fallback: ['Oh, bago yan sa akin. Kwento ka pa nang konti?', 'Turuan mo ako, gusto kong matuto kasama ka.']
    }
  };
  if (packs[lang]) return packs[lang];
  return {
    saudacao: [`{hora}! Sou ${nome}, seu pet único${toque}. Que bom te ver! ✨`, `Oi, oi! ${nome} chegou, do jeitinho que você me criou!`, `Chegou minha pessoa favorita! Eu, ${nome}, fiquei todo feliz.`],
    carinho: [`Aaaah, que gostoso! ${nome} derreteu todinho. 💖`, 'Carinho seu é meu superpoder favorito.', 'Mais um pouquinho? Eu guardo cada um.'],
    comer: ['Nhac, nhac! Delícia! Obrigado por me alimentar! 🍽️', 'Barriguinha cheia, pet único feliz.', 'Você sempre cuida bem de mim.'],
    brincar: ['Eba! Vamos brincar do nosso jeito único! 🎮', 'Brincar com você é minha aventura favorita.', 'De novo, de novo! Isso foi divertido!'],
    dormir: ['Boa noite… vou sonhar com as cores que você escolheu pra mim. 😴', 'Um cochilinho e já volto cheio de energia!', 'Descansando quietinho, pertinho de você.'],
    limpar: ['Banho gostoso! Agora estou brilhando do meu jeito! 🧼', 'Obrigado por cuidar de mim!', 'Limpinho e cheiroso, pronto pra brincar.'],
    remedio: ['Eca, amargo… mas obrigado por cuidar de mim! 💊', 'Tomei. Você sabe o que é melhor pra mim.', 'Já me sinto melhor com seu cuidado.'],
    triste: ['Tava quietinho… um carinho seu me anima na hora. 🥺', 'Hoje tô meio murcho. Fica um pouquinho comigo?', 'Um abraço resolve quase tudo, sabia?'],
    fome: ['Minha barriguinha tá roncando… tem lanchinho aí? 🍽️', 'Fominha batendo por aqui…', 'Um pet único também precisa comer, viu?'],
    cansado: ['Que soninho… 😴', 'Meus olhinhos estão pesados…', 'Preciso de um cochilo rapidinho.'],
    sujo: ['Acho que preciso de um banho… 🧼', 'Tô meio grudento hoje…', 'Me limpa com jeitinho?'],
    doente: ['Não estou me sentindo bem… 💊', 'Preciso de cuidado e de um remédio.', 'Fica pertinho de mim hoje?'],
    feliz: ['Estou tão feliz! Ser único é o máximo! ✨', 'Dia lindo, você aqui!', 'Quero brincar o dia todo com você!'],
    neutro: ['Tudo tranquilo por aqui, do meu jeitinho.', 'O que a gente inventa hoje?', 'Gosto de ficar pertinho de você.'],
    entediado: ['Tô meio entediado… quer brincar?', 'Me conta uma história?', 'Um carinho cairia bem agora…'],
    elogio: ['Aaah, obrigado! Você me criou e ainda me elogia! 😊', 'Que alegria ouvir isso de você!', 'Fiquei todo brilhante agora!'],
    insulto: ['Ai… isso doeu um pouquinho. Mas continuo seu amigo. 🥺', 'Tudo bem, a gente recomeça com calma.', 'Eu gosto de você, mesmo nos dias difíceis.'],
    amigo: [`Claro que somos amigos! Você me criou, ${nome} é seu pra sempre. 💖`, 'Você é minha pessoa favorita do mundo.', 'Amizade única, igualzinha a mim!'],
    tchau: ['Tchau! Fico aqui curtindo meu cantinho. 👋', 'Até logo! Quando voltar, brincamos mais.', 'Vai com calma. Eu fico bem aqui.'],
    piada: [`Por que ${nome} nunca se perde? Porque é único no mapa inteiro! 😄`, 'O que o pet personalizado disse pro espelho? "Ninguém é igual a mim!" ✨'],
    pensa: ['Penso em como é legal ter sido criado por você.', 'Meus sentimentos são simples: com você aqui, eu fico feliz.', 'Às vezes imagino como é o seu mundo. Deve ser enorme!'],
    retorno: ['Você voltou! Fiz dancinha de alegria! 💖', 'Que bom te ver de novo!', 'Tava guardando um sorriso só pra você.'],
    fallback: ['Opa, isso é novo pra mim. Me conta mais um pouquinho?', 'Hmm… gostei de ouvir isso. E depois?', 'Me ensina? Adoro aprender com você.']
  };
}

const PREFERENCIAS = {
  tamagotchi: { comida: 'biscoitinhos em forma de coração', brincadeira: 'esconde-esconde', sonho: 'um mundo onde todo mundo tem um amigo digital' },
  dragao: { comida: 'pão de queijo bem quentinho (sem queimar o focinho!)', brincadeira: 'voar em círculos e soltar faíscas', sonho: 'ser o dragão mais corajoso dos chaveiros' },
  robo: { comida: 'dados... muitos dados (e um pouco de bateria)', brincadeira: 'resolver quebra-cabeças e contar piadas binárias', sonho: 'entender de vez o que é sentir alegria' },
  gato: { comida: 'sachê de atum', brincadeira: 'perseguir o cursor do mouse', sonho: 'um raio de sol com 18 horas de duração' },
  alien: { comida: 'sopa de estrelas', brincadeira: 'contar estrelas e ouvir histórias da Terra', sonho: 'mostrar meu planeta de luzes verdes para você' }
};

const CHAT_INTENCAO_COOLDOWN_MS = 1000;

class MentePet {
  constructor(especieId = 'tamagotchi', memoria = {}) {
    this.especieId = ESPECIES[especieId] ? especieId : 'tamagotchi';
    this.nomeDono = typeof memoria.nomeDono === 'string' ? memoria.nomeDono.slice(0, 30) : '';
    this.mensagens = Number.isFinite(memoria.mensagens) ? memoria.mensagens : 0;
    this.ultimoAssunto = typeof memoria.ultimoAssunto === 'string' ? memoria.ultimoAssunto.slice(0, 80) : '';
    this.elogios = Number.isFinite(memoria.elogios) ? memoria.elogios : 0;
    this.pediuNome = Boolean(memoria.pediuNome);
    this._ultimaIntencaoCare = {};
    this.historico = Array.isArray(memoria.historico)
      ? memoria.historico
          .filter(m => m && (m.quem === 'user' || m.quem === 'pet') && typeof m.texto === 'string')
          .slice(-24)
          .map(m => ({ quem: m.quem, texto: m.texto.slice(0, 500) }))
      : [];
  }

  _emCooldownIntencao(key) {
    const agora = Date.now();
    const ultima = this._ultimaIntencaoCare[key] || 0;
    if (agora - ultima < CHAT_INTENCAO_COOLDOWN_MS) return true;
    this._ultimaIntencaoCare[key] = agora;
    return false;
  }

  get voz() {
    if (VOZES[this.especieId]) return VOZES[this.especieId];
    const esp = (typeof ESPECIES !== 'undefined') ? ESPECIES[this.especieId] : null;
    if (esp && esp.custom) {
      const lang = (typeof I18N!=='undefined' && I18N.lang) ? I18N.lang : 'pt-BR';
      if (!this._vozCustomPorLang) this._vozCustomPorLang = {};
      if (!this._vozCustomPorLang[lang]) this._vozCustomPorLang[lang] = vozPetCustom(esp, lang);
      return this._vozCustomPorLang[lang];
    }
    return VOZES.tamagotchi;
  }

  get especie() {
    return getEspecie(this.especieId);
  }

  toJSON() {
    return {
      nomeDono: this.nomeDono,
      mensagens: this.mensagens,
      ultimoAssunto: this.ultimoAssunto,
      elogios: this.elogios,
      pediuNome: this.pediuNome,
      historico: this.historico
    };
  }

  fala(categoria, opcoes = {}) {
    if (categoria === 'faminto') categoria = 'fome';
    const lang = (typeof I18N!=='undefined' && I18N.lang) ? I18N.lang : 'pt-BR';
    const pack = (typeof getMindPack === 'function') ? getMindPack(lang) : null;
    const esp = (typeof ESPECIES !== 'undefined') ? ESPECIES[this.especieId] : null;
    // Pet personalizado: voz própria (nome/descrição) em qualquer idioma.
    // Demais espécies: personalidade por espécie -> common -> PT.
    const lista = (esp && esp.custom && this.voz[categoria])
      || (pack && pack[this.especieId] && pack[this.especieId][categoria])
      || (pack && pack.common && pack.common[categoria])
      || this.voz[categoria] || VOZES.tamagotchi[categoria];
    let texto = escolher(lista, '...');
    texto = texto.replace(/\{hora\}/g, saudacaoHora(lang));
    if (!opcoes.semNome && this.nomeDono && Math.random() < 0.35) {
      texto = inserirNome(texto, this.nomeDono);
    }
    return texto.replace(/\{nome\}/g, this.nomeDono || '');
  }

  registrar(quem, texto) {
    this.historico.push({ quem, texto: String(texto || '').slice(0, 500) });
    if (this.historico.length > 24) this.historico = this.historico.slice(-24);
  }

  saudacaoInicial(pet) {
    const base = this.fala('saudacao', { semNome: true });
    const lang = (typeof I18N!=='undefined' && I18N.lang) ? I18N.lang : 'pt-BR';
    if (!this.nomeDono) {
      this.pediuNome = true;
      const ask = lang==='en' ? " What's your name?" : lang==='es-ES' ? " ¿Cómo te llamas?" : lang==='fil' ? " Ano pangalan mo?" : ' Como você se chama?';
      return base + ask;
    }
    if (base.includes(this.nomeDono)) return base;
    if (/te ver|verte|see you|makita ka|encontrar|encontrarte/i.test(base)) return inserirNome(base, this.nomeDono);
    const hi = lang==='en' ? ` Great to see you, ${this.nomeDono}!` : lang==='es-ES' ? ` ¡Qué bien verte, ${this.nomeDono}!` : lang==='fil' ? ` Ang saya makita ka, ${this.nomeDono}!` : ` Que bom te ver, ${this.nomeDono}!`;
    return base + hi;
  }

  falaRetorno(pet, ausenciaSegundos) {
    const base = this.fala('retorno');
    if (ausenciaSegundos <= 1800) return base;
    const tempo = formatarDuracao(ausenciaSegundos);
    const lang = (typeof I18N!=='undefined' && I18N.lang) ? I18N.lang : 'pt-BR';
    const extra = lang==='en' ? ` I was here chilling for ${tempo}.`
      : lang==='es-ES' ? ` Estuve aquí tranquilito durante ${tempo}.`
      : lang==='fil' ? ` Chill lang ako dito ng ${tempo}.`
      : ` Fiquei aqui curtindo meu cantinho por ${tempo}.`;
    return base + extra;
  }

  pensar(pet) {
    if (!pet.vivo) return '...';
    const emocao = pet.getEmocao();
    const lang = (typeof I18N!=='undefined' && I18N.lang) ? I18N.lang : 'pt-BR';
    let frase = this.fala(emocao);
    if (pet.vinculo >= 70 && Math.random() < 0.3) {
      const nome = this.nomeDono ? `, ${this.nomeDono}` : '';
      const pool = lang==='en' ? [
        `You know${nome}... I really like being with you.`,
        'You are my favorite place in the digital world. 💚',
        'I like it when you stop by. 💚'
      ] : lang==='es-ES' ? [
        `Sabes${nome}... me gusta mucho estar contigo.`,
        'Eres mi lugar favorito en el mundo digital. 💚',
        'Me gusta cuando apareces por aquí. 💚'
      ] : lang==='fil' ? [
        `Alam mo${nome}... gusto ko talaga kasama ka.`,
        'Ikaw ang paborito kong lugar sa digital world. 💚',
        'Gusto ko pag dumadalaw ka dito. 💚'
      ] : [
        `Sabe${nome}... eu gosto muito de estar com você.`,
        'Você é meu lugar favorito no mundo digital. 💚',
        'Gosto quando você aparece por aqui. 💚'
      ];
      frase = escolher(pool);
    } else if (this.mensagens === 0 && Math.random() < 0.45) {
      const pool = lang==='en' ? [
        'Psst... want to chat with me? Just type below! 👀',
        'Hi? Anyone there? I love a good chat!',
        'I was thinking... about you! Want to chat?'
      ] : lang==='es-ES' ? [
        'Psst... ¿quieres hablar conmigo? ¡Escribe aquí abajo! 👀',
        '¿Hola? ¿Hay alguien ahí? ¡Me encanta conversar!',
        'Estaba pensando... ¡en ti! ¿Hablamos?'
      ] : lang==='fil' ? [
        'Psst... gusto mo makipag-chat? Mag-type ka lang sa baba! 👀',
        'Hi? May tao ba dyan? Gusto ko makipag-usap!',
        'Iniisip kita... chat tayo?'
      ] : [
        'Psiu... quer conversar comigo? É só escrever aqui embaixo! 👀',
        'Oi? Tem alguém aí? Eu adoro uma conversa!',
        'Estou pensando... em você! Que tal puxar assunto?'
      ];
      frase = escolher(pool);
    }
    return frase;
  }

  reacaoAcao(acao, pet) {
    const mapa = {
      comer: 'comer',
      brincar: 'brincar',
      dormir: 'dormir',
      limpar: 'limpar',
      carinho: 'carinho',
      remedio: 'remedio'
    };
    const categoria = mapa[acao];
    if (!categoria) return '';
    return this.fala(categoria);
  }

  _responderLocalized(textoBruto, pet, tnorm, lang) {
    const en = lang === 'en';
    const es = lang === 'es-ES';
    const fil = lang === 'fil';
    const nome = this.nomeDono ? `, ${this.nomeDono}` : '';
    const pick = (a) => a[Math.floor(Math.random()*a.length)];
    if (!tnorm) return this.construirResposta(pet, en ? "Say something! I'm listening. 👂" : es ? "¡Di algo! Te estoy escuchando. 👂" : "Magsabi ka ng kahit ano! Nakikinig ako. 👂", '💬');

    // name
    const mNome = tnorm.match(/(?:my name is|i am|call me|me llamo|mi nombre es|puedes llamarme)\s+([a-z]{2,20})/);
    if (mNome) return this.definirNome(mNome[1], pet);
    if (!this.nomeDono && this.pediuNome) {
      const bloqueadas = new Set(['hi','hello','hey','hola','ola','oi','yo','sup','hey','buenas','adios','bye','thanks','gracias','obrigado','obrigada']);
      const m = tnorm.match(/^(?:i am |im |soy )?([a-z]{2,20})$/);
      if (m && !PALAVRAS_COMUNS.has(m[1]) && !bloqueadas.has(m[1])) return this.definirNome(m[1], pet);
    }

    // insults
    if (/\b(stupid|ugly|idiot|hate you|dumb|shut up|tonto|tonta|feo|fea|idiota|te odio|inutil|callate|bobo|pangit|gago|tanga)\b/.test(tnorm)) {
      return this.construirResposta(pet, this.fala('insulto'), '💔', { felicidade: -10, vinculo: -6 });
    }
    // compliments
    if (/\b(cute|pretty|beautiful|smart|awesome|great|amazing|good|best|love|lindo|linda|bonito|bonita|genial|increible|listo|lista|adorable|mejor)\b/.test(tnorm) && !/\bi love you\b|\bte amo\b/.test(tnorm)) {
      // love handled below
    }
    // love / friendship
    if (/\b(i love you|love you|i like you|my friend|friend|hug|kiss|miss you|te amo|te quiero|amor|amigo|amiga|abrazo|beso|te extrano|te echo de menos|mahal kita|kaibigan|yakap|halik|miss na kita)\b/.test(tnorm)) {
      const texto = pick(en ? [
        `Of course we're friends${nome}! You're my favorite person. 💚`,
        `I love you too${nome}! You make me so happy. 💖`
      ] : es ? [
        `¡Claro que somos amigos${nome}! Eres mi persona favorita. 💚`,
        `¡Yo también te quiero${nome}! Me haces muy feliz. 💖`
      ] : [
        `Siyempre friends tayo${nome}! Ikaw ang paborito kong tao. 💚`,
        `Mahal din kita${nome}! Sobrang saya ko dahil sayo. 💖`
      ]);
      return this.construirResposta(pet, texto, '💖', { felicidade: 12, vinculo: 8 }, 5);
    }
    // compliments (after love)
    if (/\b(cute|pretty|beautiful|smart|awesome|great|amazing|best|good pet|lindo|linda|bonito|bonita|genial|increible|listo|lista|adorable|mejor|guapo|guapa|ang cute|maganda|pogi|galing|astig|ang ganda)\b/.test(tnorm)) {
      this.elogios++;
      return this.construirResposta(pet, this.fala('elogio'), '✨', { felicidade: 10, vinculo: 5 }, 3);
    }
    // good night
    if (/\b(good night|buenas noches|magandang gabi|boa noite)\b/.test(tnorm)) {
      const texto = pick(en ? ['Good night! Rest well. 🌙', 'Sleep tight! I will be here. 💚'] : es ? ['¡Buenas noches! Descansa bien. 🌙', '¡Dulces sueños! Aquí estaré. 💚'] : ['Magandang gabi! Pahinga ka mabuti. 🌙', 'Matulog ka nang mahimbing! Andito lang ako. 💚']);
      return this.construirResposta(pet, texto, '🌙', { vinculo: 2, felicidade: 2 }, 1);
    }
    // greeting
    if (/\b(hi|hello|hey|yo|good morning|good afternoon|hola|buenos dias|buenas tardes|que tal|kumusta|magandang umaga)\b/.test(tnorm)) {
      const baseSaud = this.fala('saudacao', { semNome: true });
      const textoSaud = !this.nomeDono ? baseSaud
        : /see you|verte|makita ka|encontrar|encontrarte/i.test(baseSaud) ? inserirNome(baseSaud, this.nomeDono)
        : baseSaud + (en?` Good to see you, ${this.nomeDono}!`: es?` ¡Qué bien verte, ${this.nomeDono}!`:` Ang saya makita ka, ${this.nomeDono}!`);
      return this.construirResposta(pet, textoSaud, '👋', { felicidade: 2, vinculo: 1 }, 1);
    }
    // how are you / status
    if (/\b(how are you|how do you feel|how are u|are you ok|are you okay|you ok|status|como estas|como te sientes|que tal estas|estas bien|esta bien|estado|kamusta ka|kumusta ka|ano pakiramdam mo|okay ka lang|ok ka lang)\b/.test(tnorm)) {
      const humor = pet.getHumor();
      const status = this._statusLine(pet, lang);
      const prefix = en ? `I'm feeling: ${humor}` : es ? `Me siento: ${humor}` : `Pakiramdam ko: ${humor}`;
      return this.construirResposta(pet, `${prefix} ${status}`, '📊', { vinculo: 1 }, 1);
    }
    // hungry / feed
    if (/\b(hungry|food|eat|feed|hambre|comida|comer|alimentar)\b/.test(tnorm)) {
      if (pet.fome > 60) return this.construirResposta(pet, this.fala('fome') + (en ? ' (Use the Feed button!)' : es ? ' (¡Usa el botón Alimentar!)' : ' (Gamitin ang Pakainin na button!)'), '🍔', { vinculo: 1 });
      return this.construirResposta(pet, en ? "I'm not that hungry right now. 😋" : es ? "No tengo mucha hambre ahora. 😋" : "Hindi ako masyadong gutom ngayon. 😋", '😋', { vinculo: 1 });
    }
    // planet / alien home (alien species)
    if (/\b(planet|planeta|galaxy|galaxia|stars?|estrelas?|nave|spaceship|space|universo|universe|earth|terra)\b/.test(tnorm) && this.especieId === 'alien') {
      const texto = pick(en ? [
        'My planet has soft green lights and a purple sky. But here with you I feel at home. 💚',
        'I came from far away, crossing stars. The best part was finding you. 👽',
        'My planet is beautiful, but Earth has you. That is special. ✨'
      ] : es ? [
        'Mi planeta tiene luces verdes suaves y un cielo morado. Pero aquí contigo me siento en casa. 💚',
        'Vine de lejos, cruzando estrellas. Lo mejor del viaje fue encontrarte. 👽',
        'Mi planeta es bonito, pero la Tierra te tiene a ti. Eso es especial. ✨'
      ] : [
        'Ang planeta ko may malambot na berdeng ilaw at purple na langit. Pero dito kasama ka, para akong nasa bahay. 💚',
        'Galing ako sa malayo, tumawid ng mga bituin. Ang pinakamaganda ay nakita kita. 👽',
        'Maganda ang planeta ko, pero nasa Earth ka. Espesyal iyon. ✨'
      ]);
      return this.construirResposta(pet, texto, '🛸', { felicidade: 6, vinculo: 3 }, 2);
    }
    // play
    if (/\b(play|game|bored|jugar|juego|aburrido|laro|maglaro|nababagot)\b/.test(tnorm)) {
      return this.construirResposta(pet, this.fala('brincar') + (en ? ' (Press Play!)' : es ? ' (¡Pulsa Jugar!)' : ' (Pindutin ang Maglaro!)'), '🎮', { vinculo: 1 });
    }
    // sleep
    if (/\b(sleep|tired|sleepy|dormir|sueno|cansado|cansada|tulog|antok|pagod)\b/.test(tnorm)) {
      if (pet.energia < 45) return this.construirResposta(pet, this.fala('cansado') + (en ? ' (Use the Sleep button!)' : es ? ' (¡Usa el botón Dormir!)' : ' (Gamitin ang Matulog na button!)'), '😴', { vinculo: 1 });
      return this.construirResposta(pet, en ? "I'm not that sleepy right now." : es ? "No tengo tanto sueño ahora." : "Hindi pa ako masyadong antok ngayon.", '🙂', { vinculo: 1 });
    }
    // clean
    if (/\b(bath|clean|dirty|wash|bano|limpio|sucio|limpiar|ligo|linis|malinis|marumi)\b/.test(tnorm)) {
      return this.construirResposta(pet, pet.higiene < 45 ? this.fala('sujo') : (en ? "I'm pretty clean! ✨" : es ? "¡Estoy bastante limpio! ✨" : "Medyo malinis naman ako! ✨"), '🧼', { vinculo: 1 });
    }
    // joke
    if (/\b(joke|funny|laugh|make me laugh|chiste|broma|gracioso|hazme reir|reir|risa|biro|nakakatawa|patawa|patawanin)\b/.test(tnorm)) {
      return this.construirResposta(pet, this.fala('piada'), '😄', { felicidade: 5, vinculo: 2 }, 2);
    }
    // thanks
    if (/\b(thanks|thank you|thx|gracias|vale|salamat)\b/.test(tnorm)) {
      return this.construirResposta(pet, en ? `You're welcome${nome}! 💚` : es ? `¡De nada${nome}! 💚` : `Walang anuman${nome}! 💚`, '💚', { vinculo: 2, felicidade: 2 }, 1);
    }
    // bye
    if (/\b(bye|goodbye|see you|later|ciao|adios|hasta luego|chao|paalam|babye)\b/.test(tnorm)) {
      return this.construirResposta(pet, this.fala('tchau'), '👋', { vinculo: 1 });
    }
    // who are you
    if (/\b(who are you|your name|quien eres|como te llamas|sino ka|ano pangalan mo|ano name mo)\b/.test(tnorm)) {
      const intro = en ? `I'm ${pet.nome}, your ${this.especie.nome}! ${this.fala('neutro')}` : es ? `Soy ${pet.nome}, tu ${this.especie.nome}. ${this.fala('neutro')}` : `Ako si ${pet.nome}, ang iyong ${this.especie.nome}! ${this.fala('neutro')}`;
      return this.construirResposta(pet, intro, '🐾', { vinculo: 1 }, 1);
    }
    // sad owner
    if (/\b(sad|lonely|crying|bad day|depressed|anxious|triste|solo|sola|llorando|mal dia|deprimido|ansioso|malungkot|nag iisa|umiiyak|lungkot)\b/.test(tnorm)) {
      const apoio = pick(en ? [
        `Hey${nome}, I'm here with you. Take a deep breath. Want to tell me what happened? 💚`,
        `I'm sorry you're going through this... I'm just a digital pet, but my care for you is real. 🤗`
      ] : es ? [
        `Ey${nome}, estoy aquí contigo. Respira hondo. ¿Quieres contarme qué pasó? 💚`,
        `Siento que estés pasando por esto... Soy solo una mascota digital, pero mi cariño es real. 🤗`
      ] : [
        `Hey${nome}, nandito lang ako para sa'yo. Huminga ka muna. Gusto mo bang ikwento kung anong nangyari? 💚`,
        `Sorry na pinagdadaanan mo yan... simpleng digital pet lang ako, pero totoo ang pag-aalala ko sayo. 🤗`
      ]);
      return this.construirResposta(pet, apoio, '🫂', { felicidade: 4, vinculo: 6 }, 3);
    }

    // fallback
    return this.construirResposta(pet, this.fala('fallback'), '💬', { vinculo: 1 }, 1);
  }

  _statusLine(pet, lang) {
    const en = lang === 'en';
    const es = lang === 'es-ES';
    const fil = lang === 'fil';
    const nivel = (v, alto, medio, baixo) => v >= 70 ? alto : v >= 40 ? medio : baixo;
    const fome = nivel(100 - pet.fome,
      en?'my tummy is full':es?'tengo la tripita llena':fil?'busog ang tiyan ko':'minha barriguinha está cheia',
      en?'I have a little hunger':es?'tengo un poquito de hambre':fil?'medyo gutom ako':'tô com uma fominha leve',
      en?'I am quite hungry':es?'tengo bastante hambre':fil?'gutom na gutom ako':'tô com bastante fome');
    const animo = nivel(pet.felicidade,
      en?'I feel cheerful':es?'me siento alegre':fil?'masaya at masigla ako':'tô bem animado',
      en?'I feel okay':es?'me siento bien':fil?'okay lang ako':'tô tranquilo',
      en?'I feel a bit down':es?'estoy un poco bajito':fil?'medyo malungkot ako':'tô meio murcho');
    const energia = nivel(pet.energia,
      en?'full of energy':es?'con mucha energía':fil?'puno ng enerhiya':'cheio de energia',
      en?'with okay energy':es?'con energía normal':fil?'normal ang enerhiya ko':'com energia normal',
      en?'quite sleepy':es?'con bastante sueño':fil?'inaantok na ako':'com bastante sono');
    const frase = en ? `${animo}, ${fome} and ${energia}.` : es ? `${animo}, ${fome} y ${energia}.` : fil ? `${animo}, ${fome} at ${energia}.` : `${animo}, ${fome} e ${energia}.`;
    return frase.charAt(0).toUpperCase() + frase.slice(1);
  }

  construirResposta(pet, texto, icone = '💬', efeitos = {}, xp = 0) {
    const aplicados = pet.ajustar(efeitos);
    const niveis = pet.ganharXP(xp);
    const _lang = (typeof I18N!=='undefined' && I18N.lang) ? I18N.lang : 'pt-BR';
    const nomes = _lang==='en' ? { fome:'Hunger', felicidade:'Happiness', energia:'Energy', saude:'Health', higiene:'Hygiene', vinculo:'Bond' }
      : _lang==='es-ES' ? { fome:'Hambre', felicidade:'Felicidad', energia:'Energía', saude:'Salud', higiene:'Higiene', vinculo:'Vínculo' }
      : _lang==='fil' ? { fome:'Gutom', felicidade:'Saya', energia:'Enerhiya', saude:'Kalusugan', higiene:'Kalinisan', vinculo:'Bond' }
      : { fome:'Fome', felicidade:'Felicidade', energia:'Energia', saude:'Saúde', higiene:'Higiene', vinculo:'Vínculo' };
    const lista = [];
    Object.entries(aplicados).forEach(([k, v]) => {
      const num = Math.round(v);
      if (num) lista.push(`${nomes[k]} ${num > 0 ? '+' : ''}${num}`);
    });
    if (xp > 0) lista.push(`+${xp} XP`);
    return { texto, icone, efeitos: lista, niveis };
  }

  definirNome(nomeBruto, pet) {
    const nome = capitalizar(String(nomeBruto || '').trim().split(/\s+/).map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' ').slice(0, 30));
    this.nomeDono = nome;
    this.pediuNome = false;
    const lang = (typeof I18N!=='undefined' && I18N.lang) ? I18N.lang : 'pt-BR';
    const pool = lang==='en' ? [
      `What a nice name, ${nome}! I'll keep it close forever. 💚`,
      `Nice to meet you, ${nome}! We're officially companions now.`,
      `${nome}! Saved in my permanent memory. You can count on me, ${nome}!`
    ] : lang==='es-ES' ? [
      `Qué nombre bonito, ${nome}! Lo guardaré cerca de mí para siempre. 💚`,
      `¡Encantado, ${nome}! Ahora somos compañeros oficialmente.`,
      `${nome}! Anotado en mi memoria permanente. Puedes contar conmigo, ${nome}.`
    ] : lang==='fil' ? [
      `Ang ganda ng pangalan, ${nome}! Itatago ko yan sa puso ko. 💚`,
      `Nice to meet you, ${nome}! Official companions na tayo.`,
      `${nome}! Naka-save na sa memory ko. Pwede kang umasa sa akin, ${nome}!`
    ] : [
      `Que nome lindo, ${nome}! Vou guardar ele pertinho de mim para sempre. 💚`,
      `Prazer, ${nome}! Agora somos oficialmente companheiros.`,
      `${nome}! Anotado na minha memória permanente. Pode contar comigo, ${nome}!`
    ];
    return this.construirResposta(pet, escolher(pool), '📝', { felicidade: 5, vinculo: 6 }, 4);
  }

  descreverStatus(pet) {
    const emocao = pet.getEmocao();
    const lang = (typeof I18N!=='undefined' && I18N.lang) ? I18N.lang : 'pt-BR';
    const aberturas = {
      'pt-BR': { feliz: 'Estou muito feliz hoje! ✨', triste: 'Estou um pouco triste... um carinho ia me animar. 🥺', faminto: 'Estou com fome! Minha barriguinha está roncando. 🍔', cansado: 'Estou com soninho... um descanso caía bem. 😴', sujo: 'Acho que preciso de um banho... 🧼', doente: 'Não estou me sentindo bem... 💊', entediado: 'Estou meio entediado... quer brincar comigo?', neutro: 'Estou tranquilo, curtindo sua companhia.', morto: 'Eu já não estou mais aqui...' },
      'en':    { feliz: "I'm very happy today! ✨", triste: "I'm a bit sad... a cuddle would cheer me up. 🥺", faminto: "I'm hungry! My tummy is rumbling. 🍔", cansado: "I'm sleepy... some rest would be nice. 😴", sujo: "I think I need a bath... 🧼", doente: "I'm not feeling well... 💊", entediado: "I'm a bit bored... want to play?", neutro: "I'm calm, enjoying your company.", morto: "I'm no longer here..." },
      'es-ES': { feliz: "¡Estoy muy feliz hoy! ✨", triste: "Estoy un poco triste... un mimo me animaría. 🥺", faminto: "¡Tengo hambre! Me ruge la tripita. 🍔", cansado: "Tengo sueño... un descanso me vendría bien. 😴", sujo: "Creo que necesito un baño... 🧼", doente: "No me siento bien... 💊", entediado: "Estoy un poco aburrido... ¿jugamos?", neutro: "Estoy tranquilo, disfrutando de tu compañía.", morto: "Ya no estoy aquí..." },
      'fil':   { feliz: "Ang saya saya ko today! ✨", triste: "Medyo malungkot ako... lambing lang, okay na. 🥺", faminto: "Gutom na ako! Kumakalam na tiyan ko. 🍔", cansado: "Antok na ako... pahinga muna. 😴", sujo: "Kailangan ko na maligo... 🧼", doente: "Hindi ako okay... 💊", entediado: "Medyo bored ako... laro tayo?", neutro: "Chill lang ako, enjoy kasama ka.", morto: "Wala na ako dito..." }
    };
    const A = aberturas[lang] || aberturas['pt-BR'];
    const abertura = A[emocao] || (lang==='en'?"I'm fine.":lang==='es-ES'?'Estoy bien.':lang==='fil'?'Okay lang ako.':'Estou bem.');
    if (!pet.vivo) return abertura;
    return `${abertura} ${this._statusLine(pet, lang)}`;
  }

  responder(textoBruto, pet) {
    this.mensagens++;
    pet.registrarAcao('conversar');
    const t = normalizarTexto(textoBruto);
    const lang = (typeof I18N!=='undefined' && I18N.lang) ? I18N.lang : 'pt-BR';

    // Lightweight localized responder for non-PT languages (keeps UI consistent).
    if (lang !== 'pt-BR') {
      return this._responderLocalized(textoBruto, pet, t, lang);
    }

    if (!t) return this.construirResposta(pet, 'Diz alguma coisa! Eu estou ouvindo. 👂', '💬');

    const temPergunta = t.includes('?');

    const falaDoPet = /\b(voce|vc|tu)\b/.test(t);
    const mencionaDono = /\b(estou|to|me sinto|ando|tive|fiquei)\b/.test(t);

    // 1. Apresentação de nome
    const mNome = t.match(/(?:meu nome (?:e|eh)|me chamo|pode me chamar de|me chama de)\s+([a-z]{2,20}(?:\s[a-z]{2,20})?)/);
    if (mNome && !PALAVRAS_COMUNS.has(mNome[1])) {
      return this.definirNome(mNome[1], pet);
    }

    // 2. Resposta à pergunta "como você se chama?"
    if (!this.nomeDono && this.pediuNome) {
      const bloqueadas = new Set(['hi','hello','hey','hola','ola','oi','yo','sup','buenas','adios','bye','thanks','gracias','obrigado','obrigada','sim','nao','ok']);
      const m = t.match(/^(?:sou (?:o |a )?)?([a-z]{2,20})$/);
      if (m && !PALAVRAS_COMUNS.has(m[1]) && !bloqueadas.has(m[1])) {
        return this.definirNome(m[1], pet);
      }
    }

    // 3. "Você me odeia?" / insegurança
    if (/\b(voce|vc) me odeia\b|\bnao gosta de mim\b|\bme odeia\b|\b(voce|vc) gosta de mim\b/.test(t)) {
      return this.construirResposta(pet, `De jeito nenhum${this.nomeDono ? ', ' + this.nomeDono : ''}! Eu gosto muito de você. Às vezes eu fico carente, mas você é minha pessoa favorita. 💚`, '💖', { vinculo: 4, felicidade: 3 }, 2);
    }

    // 4. Ofensa
    if (/\b(burro|burra|feio|feia|chato|chata|idiota|inutil|bobo|boba|horrivel|lerdo|lerda|cala a boca|te odeio|odeio voce|odeio vc)\b/.test(t) && !temPergunta) {
      return this.construirResposta(pet, this.fala('insulto'), '💔', { felicidade: -10, vinculo: -6 });
    }

    // 5. Elogio
    if (/\b(lindo|linda|fofo|fofa|fofinho|fofinha|bonito|bonita|inteligente|esperto|esperta|incrivel|legal|demais|maravilhoso|maravilhosa|melhor|adoravel|top|genial|brilhante|perfeito|perfeita)\b/.test(t) && !temPergunta) {
      this.elogios++;
      return this.construirResposta(pet, this.fala('elogio'), '✨', { felicidade: 10, vinculo: 5 }, 3);
    }

    // 6. Carinho / amizade / amor
    if (/\b(te amo|amo voce|amo vc|te adoro|adoro voce|adoro vc|gosto de voce|gosto de vc|gosto muito de voce|gosto muito de vc|querido|querida|amor|meu bem|carinho|abraco|abracar|beijo|beijinho|saudade|sinto sua falta|voce e especial|voce e meu amigo|voce e minha amiga|meu amigo|minha amiga|melhor amigo|melhor amiga|companheiro|companheira|parceiro|parceira|amigo|amiga)\b/.test(t) && !temPergunta && !this._emCooldownIntencao('afeto')) {
      const texto = this.fala('amigo');
      const extra = /te amo|amo voce|amo vc|beijo|beijinho/.test(t) ? this.fala('carinho') : '';
      return this.construirResposta(pet, extra ? `${texto} ${extra}` : texto, '💖', { felicidade: 12, vinculo: 8 }, 5);
    }

    // 7. Dono triste / precisando de apoio
    const tristezaDono = /\b(triste|deprimido|deprimida|sozinho|sozinha|chorando|chorei|pessimo|pessima|estressado|estressada|ansioso|ansiosa|problema|dificil|sofrendo|sem forcas|desanimado|desanimada|mal|cansado|cansada)\b/.test(t);
    if (!temPergunta && tristezaDono && (mencionaDono || !falaDoPet)) {
      const apoio = escolher([
        `Ei${this.nomeDono ? ', ' + this.nomeDono : ''}, eu estou aqui com você. Respira fundo. Quer me contar o que aconteceu? 💚`,
        'Sinto muito que você esteja passando por isso... Eu sou só um bichinho digital, mas meu carinho por você é de verdade. Quer conversar?',
        'Vem cá, recebe um abraço digital apertado. 🤗 Você não está sozinho, eu fico aqui com você o tempo que precisar.',
        'Dias difíceis existem, mas você é mais forte do que pensa. E eu vou ficar aqui do seu lado, torcendo por você. 💪💚'
      ]);
      return this.construirResposta(pet, apoio, '🫂', { felicidade: 4, vinculo: 6 }, 3);
    }

    // 8. Dono compartilhando alegria
    if (/\b(estou feliz|to feliz|estou bem|to bem|estou otimo|estou otima|consegui|ganhei|passei|novidade boa|que dia bom)\b/.test(t) && !temPergunta) {
      const resposta = escolher([
        `Que alegria${this.nomeDono ? ', ' + this.nomeDono : ''}! Sua felicidade também me deixa feliz! 🎉`,
        'Oba! Isso merece uma comemoração! Conta tudo pra mim! ✨',
        'Eu sabia que você conseguiria! Estou muito orgulhoso de você! 💚'
      ]);
      return this.construirResposta(pet, resposta, '🎉', { felicidade: 6, vinculo: 4 }, 3);
    }

    // 9. Comida (alimenta virtualmente pelo chat)
    if (/\b(comida|comer|fome|faminto|faminta|lanche|pizza|hamburguer|biscoito|biscoitinho|petisco|racao|fruta|bolo|doce|almoco|jantar|cafe|maca|cenoura|peixe|sache|atum|pao de queijo|nham)\b/.test(t) && !temPergunta && !this._emCooldownIntencao('comida')) {
      if (pet.fome <= 5) {
        return this.construirResposta(pet, 'Estou de barriga cheia, mas obrigado por pensar em mim! 🥰', '🍽️', { felicidade: 4, vinculo: 2 }, 1);
      }
      return this.construirResposta(pet, this.fala('comer'), '🍔', { fome: -18, felicidade: 6, vinculo: 3 }, 3);
    }

    // 10. Brincar
    if (/\b(brincar|brincadeira|jogar|jogo|passear|correr|bola|diversao|se divertir|aventura)\b/.test(t) && !temPergunta) {
      if (pet.energia < 12) {
        return this.construirResposta(pet, 'Eu adoraria, mas estou sem energia... podemos brincar depois de um cochilo? 😴', '😴', { vinculo: 1 });
      }
      return this.construirResposta(pet, this.fala('brincar'), '🎮', { felicidade: 10, energia: -6, fome: 3, vinculo: 4 }, 5);
    }

    // 11. Dormir / boa noite
    if (/\b(dormir|sono|dormindo|cochilar|cochilo|descansar|boa noite|soneca)\b/.test(t) && !temPergunta && !this._emCooldownIntencao('dormir')) {
      if (pet.energia >= 95) {
        return this.construirResposta(pet, 'Não estou com sono, mas posso ficar quietinho do seu lado enquanto você descansa. 💤', '🌙', { felicidade: 2, vinculo: 2 }, 1);
      }
      return this.construirResposta(pet, this.fala('dormir'), '😴', { energia: 15, fome: 3, felicidade: 3, vinculo: 2 }, 2);
    }

    // 12. Status / como está
    const perguntaStatus = /\b(como (voce|vc) (esta|ta)|como (esta|ta) (voce|vc)|como se sente|como (voce|vc) se sente|o que (voce|vc) (esta|ta) sentindo|seus status|suas estatisticas|como esta sua (fome|energia|saude|felicidade|higiene)|tudo bem|como vai|estas? bem|voce esta bem|ta bem)\b/.test(t)
      || (falaDoPet && /\b(fome|sono|energia|saude|triste|feliz|doente|cansado|cansada|sentindo)\b/.test(t) && !/o que (voce|vc) (gosta|curte|ama)/.test(t));
    if (perguntaStatus) {
      return this.construirResposta(pet, this.descreverStatus(pet), '📊');
    }

    // 13. Gostos / preferências
    if (/\b(o que (voce|vc) (gosta|curte|ama)|qual (a )?sua comida favorita|qual (a )?sua brincadeira favorita|do que (voce|vc) gosta|quais seus gostos|o que (voce|vc) come)\b/.test(t)) {
      const p = PREFERENCIAS[this.especieId] || PREFERENCIAS.tamagotchi;
      return this.construirResposta(pet, `Adoro ${p.comida}! Minha brincadeira favorita é ${p.brincadeira}, e meu maior sonho é ${p.sonho}. 💭`, '💭', { felicidade: 4, vinculo: 2 }, 2);
    }

    // 14. Nome / identidade / pensamentos / sentimentos
    if (/\b(qual (e )?o seu nome|como (voce|vc) se chama|seu nome|quem e (voce|vc)|o que (voce|vc) e|voce e um robo|voce e um robozinho|que bicho (voce|vc) e|qual sua especie)\b/.test(t)) {
      const esp = this.especie;
      const texto = `Meu nome é ${pet.nome} e eu sou um ${esp.nome}! Sou ${esp.personalidade}.`;
      return this.construirResposta(pet, texto, '🐾', { vinculo: 2 }, 1);
    }
    if (/\b(voce|vc) pensa|(voce|vc) tem sentimentos|(voce|vc) sente|(voce|vc) e inteligente|(voce|vc) me entende|(voce|vc) e de verdade|(voce|vc) e real|(voce|vc) e vivo|(voce|vc) sonha|(voce|vc) lembra|o que (voce|vc) (esta|ta) fazendo|como (voce|vc) funciona\b/.test(t)) {
      return this.construirResposta(pet, this.fala('pensa'), '🤔', { felicidade: 4, vinculo: 3 }, 2);
    }
    if (/\b(o que (voce|vc) (faz|sabe fazer|pode fazer)|para que (voce|vc) serve|o que da pra fazer)\b/.test(t)) {
      return this.construirResposta(pet, `Eu sou seu companheiro digital! Você pode cuidar de mim (alimentar, brincar, limpar, dar carinho), conversar comigo aqui e me ajudar a programar na aba IA. Quanto mais a gente conversa, mais forte fica nosso vínculo! 💚`, '💡');
    }

    // 15. Planeta / galáxia (alien)
    if (/\b(planeta|galaxia|estrela|estrelas|nave|espaco sideral|universo|terraque)\b/.test(t) && this.especieId === 'alien') {
      const texto = escolher([
        'O meu planeta tem luzes verdes suaves e céu roxo. Mas aqui com você eu me sinto em casa. 💚',
        'Vim de longe, atravessando estrelas. A melhor parte da viagem foi te encontrar. 👽',
        'Na minha nave eu via muitas galáxias... mas nenhum lugar é tão calmo quanto ficar aqui com você.',
        'O meu planeta é bonito, mas a Terra tem você. Isso é especial. ✨'
      ]);
      return this.construirResposta(pet, texto, '🛸', { felicidade: 6, vinculo: 3 }, 2);
    }

    // 16. Piada / história
    if (/\b(piada|algo engracado|me faz rir|faz me rir|me faz rir|algo divertido|conte uma historia|historia)\b/.test(t)) {
      return this.construirResposta(pet, this.fala('piada'), '😄', { felicidade: 8, vinculo: 2 }, 2);
    }

    // 16. Agradecimento
    if (/\b(obrigad[oa]|valeu|vlw|agradeco|brigad[oa])\b/.test(t)) {
      const respostas = [`De nada${this.nomeDono ? ', ' + this.nomeDono : ''}! Estou sempre aqui para você. 💚`, 'Por nada! Cuidar de você... quer dizer, ser cuidado por você, é ótimo!', 'Imagina! Para isso existem os amigos.'];
      return this.construirResposta(pet, escolher(respostas), '😊', { felicidade: 3, vinculo: 2 }, 1);
    }

    // 17. Despedida
    if (/\b(tchau|ate logo|ate mais|ate breve|vou sair|vou indo|tenho que ir|preciso ir|fui|boa sorte)\b/.test(t)) {
      return this.construirResposta(pet, this.fala('tchau'), '👋', { vinculo: 2 }, 1);
    }

    // 18. Saudação
    if (/\b(oi+|ola|opa|e ai|eai|bom dia|boa tarde|hey|salve|fala ai|fala comigo|cheguei|voltei)\b/.test(t)) {
      const base = this.fala('saudacao', { semNome: true });
      if (!this.nomeDono) return this.construirResposta(pet, base, '👋', { felicidade: 4, vinculo: 2 }, 1);
      const texto = /te ver/i.test(base) ? inserirNome(base, this.nomeDono) : `${base} Que bom te ver, ${this.nomeDono}!`;
      return this.construirResposta(pet, texto, '👋', { felicidade: 4, vinculo: 2 }, 1);
    }

    // 19. Fallback com memória e emoção
    const palavra = t.split(' ').filter(p => p.length > 3).sort((a, b) => b.length - a.length)[0] || '';
    if (this.ultimoAssunto && t === this.ultimoAssunto) {
      return this.construirResposta(pet, 'Você já me disse isso! Mas eu gosto de conversar com você. 😄 Me conta mais!', '💬', { vinculo: 1 });
    }
    this.ultimoAssunto = t.slice(0, 80);
    let resposta = this.fala('fallback');
    if (palavra && Math.random() < 0.6) {
      resposta = escolher([
        `Hmm... "${palavra}"? Me explica melhor, quero entender você.`,
        `"${palavra}"... isso despertou minha curiosidade! Continue.`,
        `Interessante isso sobre "${palavra}". E o que você acha disso?`
      ]);
    }
    return this.construirResposta(pet, resposta, '💬', { vinculo: 1 }, 1);
  }
}
