/* ============================================================
   CYBERPUNK PET - Simulador
   ============================================================ */

const REACOES_ACAO = {
  comer: '🍔',
  brincar: '🎮',
  dormir: '💤',
  limpar: '🧼',
  carinho: '💖',
  remedio: '💊',
  conversar: '💬'
};

function aplicarDecaimentoOffline(pet, segundosAusentes) {
  if (!pet || !pet.vivo || segundosAusentes <= 20) {
    return { efetivo: 0, ausencia: Math.max(0, segundosAusentes || 0) };
  }
  // O tempo fora conta em ritmo bem reduzido (25%), com no máximo 5 min
  // de decaimento efetivo. E offline o pet nunca morre: a saúde fica no mínimo em 5.
  const efetivo = Math.min(segundosAusentes * 0.25, 300);
  const idadeAntes = pet.idade;
  let restante = efetivo;
  while (restante > 0.001 && pet.vivo) {
    const passo = Math.min(restante, 30);
    pet.decair(passo, false, false);
    restante -= passo;
  }
  if (pet.vivo) {
    pet.idade = idadeAntes + Math.min(segundosAusentes, 7 * 86400) / 100;
    pet.saude = Math.max(pet.saude, 5);
  }
  return { efetivo, ausencia: segundosAusentes };
}

class Simulator {
  constructor(especieId = 'tamagotchi', opcoes = {}) {
    this.especieId = ESPECIES[especieId] ? especieId : 'tamagotchi';
    this.aoMudar = typeof opcoes.aoMudar === 'function' ? opcoes.aoMudar : null;
    this.interval = null;
    this.ativo = false;
    this.emojiFrame = 0;
    this.ticks = 0;
    this.morteRegistrada = false;
    this.avisoAusencia = null;
    this.falaAtual = null;
    this.falaAte = 0;
    this.pensamento = '';

    const salvo = opcoes.estadoSalvo;
    if (salvo && salvo.especie === this.especieId) {
      this.pet = Pet.fromJSON(salvo);
      const salvoEm = Number.isFinite(opcoes.salvoEm) ? opcoes.salvoEm : Date.now();
      const ausencia = Math.max(0, (Date.now() - salvoEm) / 1000);
      if (ausencia > 20) {
        const info = aplicarDecaimentoOffline(this.pet, ausencia);
        this.avisoAusencia = info;
      }
    } else {
      this.pet = new Pet({ nome: getEspecie(this.especieId).nomePet || 'Cyber', especie: this.especieId });
    }
    this.mente = new MentePet(this.especieId, opcoes.memoriaSalva || {});
    this.init();
  }

  init() {
    this.render();
    if (this.pet.vivo) {
      this.iniciarLoop();
      if (this.mente.historico.length === 0) {
        const oi = this.mente.saudacaoInicial(this.pet);
        this.mente.registrar('pet', oi);
        this.adicionarMensagemChat('pet', oi, false);
        this.falar(oi, 9000);
      } else {
        this.renderizarChat();
      }
      if (this.avisoAusencia) {
        const lang = (typeof I18N !== 'undefined' && I18N.lang) ? I18N.lang : 'pt-BR';
        const awayMsg = lang === 'en'
          ? `You were away for ${formatarDuracao(this.avisoAusencia.ausencia)}. Your pet chilled here meanwhile (offline decay reduced).`
          : lang === 'es-ES'
          ? `Estuviste fuera ${formatarDuracao(this.avisoAusencia.ausencia)}. Tu mascota estuvo tranquilita mientras tanto (decadencia offline reducida).`
          : lang === 'fil'
          ? `Nawala ka ng ${formatarDuracao(this.avisoAusencia.ausencia)}. Chill lang ang pet mo dito (mas mabagal ang offline decay).`
          : `Você ficou ${formatarDuracao(this.avisoAusencia.ausencia)} fora. O pet ficou curtindo o cantinho dele (decaimento offline reduzido).`;
        this.log(awayMsg);
        this.falar(this.mente.falaRetorno(this.pet, this.avisoAusencia.ausencia), 10000);
      } else if (this.mente.mensagens === 0) {
        this.pensamento = this.mente.pensar(this.pet);
      }
    } else {
      this.renderizarChat();
    }
    this.atualizarBotoes();
    this.salvar();
  }

  _isSimpleMode() {
    try {
      if (typeof gameState !== 'undefined' && gameState && gameState.settings) return gameState.settings.simpleMode !== false;
    } catch (e) {}
    return true;
  }

  iniciarLoop() {
    this.parar();
    if (!this.pet.vivo) return;
    this.ativo = true;
    this.interval = setInterval(() => this.tick(), 1000);
  }

  tick() {
    if (!this.ativo || !this.pet.vivo) return;
    this.pet.decair(1);
    this.ticks++;
    // Anima o emoji a cada 2 segundos
    if (this.ticks % 2 === 0) this.emojiFrame = (this.emojiFrame + 1) % 3;

    // A cada 5 segundos o pet tem um pensamento espontâneo
    if (this.ticks % 5 === 0) {
      if (!this.falaAtual || Date.now() >= this.falaAte) {
        this.falaAtual = null;
        this.pensamento = this.mente.pensar(this.pet);
      }
    }
    this.render();
    this.salvar();
  }

  acao(tipo, opcoes = {}) {
    if (!this.pet.vivo) {
      this.log(typeof t==='function'?t('msg.dead'):'O pet não está mais vivo. Use "Novo pet" para recomeçar.');
      return;
    }
    if (!this.ativo) return;
    const opts = (opcoes && typeof opcoes === 'object') ? opcoes : {};
    const metodos = {
      comer: 'alimentar',
      brincar: 'brincar',
      dormir: 'dormir',
      limpar: 'limpar',
      carinho: 'carinho',
      remedio: 'remedio'
    };
    const m = metodos[tipo];
    if (!m || typeof this.pet[m] !== 'function') return;

    const resultado = this.pet[m](opts);
    if (!resultado.ok) {
      this.log(resultado.msg);
      if (typeof ui !== 'undefined' && ui.mostrarNotificacao) ui.mostrarNotificacao(resultado.msg, 'erro');
      this.agitarPet();
      if (typeof AudioSys!=='undefined') AudioSys.sfx('error');
    } else {
      this.log(`${resultado.msg}${resultado.xp ? ` (+${resultado.xp} XP)` : ''}`);
      this.animarAcao(tipo);
      this.mostrarReacao(REACOES_ACAO[tipo] || '✨');
      const fala = this.mente.reacaoAcao(tipo, this.pet);
      if (fala) {
        this.log(`💬 ${this.pet.nome}: "${fala}"`);
        this.falar(fala, 6000);
      }
      if (resultado.niveis > 0) this.avisarNivel();
      if (typeof AudioSys!=='undefined') { AudioSys.sfx(({comer:'feed',brincar:'play',dormir:'sleep',limpar:'clean',carinho:'pet',remedio:'med'})[tipo]||'click'); if(fala) AudioSys.speak(fala, this.especieId); }
      if (typeof app!=='undefined' && app.onPetAction) app.onPetAction(m, tipo, opts);
    }
    this.render();
    this.salvar();
  }

  async conversar(textoBruto) {
    const texto = String(textoBruto || '').trim().slice(0, 500);
    if (!texto) return null;

    if (!this.pet.vivo) {
      const resposta = {
        texto: (typeof I18N !== 'undefined' && I18N.lang === 'en') ? "I'm no longer here... but thank you for remembering me. 💚" : (typeof I18N !== 'undefined' && I18N.lang === 'es-ES') ? 'Ya no estoy aquí... pero gracias por acordarte de mí. 💚' : (typeof I18N !== 'undefined' && I18N.lang === 'fil') ? 'Wala na ako dito... pero salamat sa pag-alala mo sa akin. 💚' : 'Eu já não estou mais aqui... mas obrigado por lembrar de mim. 💚',
        icone: '🕊️', efeitos: [], niveis: 0
      };
      this.adicionarMensagemChat('user', texto);
      this.adicionarMensagemChat('pet', resposta.texto);
      return resposta;
    }

    const bloqueado = (typeof ui !== 'undefined' && ui.contemConteudoInadequado) ? ui.contemConteudoInadequado(texto) : false;
    if (bloqueado) {
      this.adicionarMensagemChat('user', texto);
      const blockedMsg = (typeof t === 'function') ? t('chat.blocked') : 'Não posso responder a isso. Vamos falar de cuidados, brincadeiras ou do dia a dia?';
      const respostaBloqueada = { texto: blockedMsg, icone: '💬', efeitos: [], niveis: 0, _source: 'local' };
      this.adicionarMensagemChat('pet', blockedMsg);
      this.falar(blockedMsg, 7000);
      if (typeof AudioSys !== 'undefined') AudioSys.speak(blockedMsg, this.especieId);
      this.render();
      this.salvar();
      return respostaBloqueada;
    }

    this.mente.registrar('user', texto);
    this.adicionarMensagemChat('user', texto);

    let resposta = null;
    const simple = this._isSimpleMode();
    const useLLM = !simple && typeof LLM !== 'undefined' && LLM.isConfigured();
    if (useLLM) {
      this._setTyping(true);
      try {
        resposta = await this._responderComLLM(texto);
      } catch (e) {
        console.warn('LLM fallback:', e);
        resposta = null;
      } finally {
        this._setTyping(false);
      }
    }
    if (!resposta) {
      // local fallback
      resposta = this.mente.responder(texto, this.pet);
      resposta._source = 'local';
    }
    if (resposta && typeof ui !== 'undefined' && ui.contemConteudoInadequado && ui.contemConteudoInadequado(resposta.texto)) {
      resposta = { texto: (typeof t === 'function') ? t('chat.blocked') : 'Não posso responder a isso.', icone: '💬', efeitos: [], niveis: 0, _source: 'local' };
    }

    this.mente.registrar('pet', resposta.texto);
    this.adicionarMensagemChat('pet', resposta.texto);
    if (resposta.efeitos && resposta.efeitos.length) this.adicionarEfeitosChat(resposta.efeitos);
    if (resposta.niveis > 0) this.avisarNivel();
    this.animarAcao('conversar');
    this.mostrarReacao(resposta.icone || '💬');
    this.falar(resposta.texto, 9000);
    if (typeof AudioSys!=='undefined') { AudioSys.sfx('msg'); AudioSys.speak(resposta.texto, this.especieId); }
    if (typeof app!=='undefined' && app.onPetAction) app.onPetAction('conversar', 'conversar');
    if (typeof app!=='undefined' && app.updateBrainBadge) app.updateBrainBadge(resposta._source || 'local');
    this.render();
    this.salvar();
    return resposta;
  }

  _setTyping(on) {
    const chat = document.getElementById('petChatMessages');
    if (!chat) return;
    let el = chat.querySelector('.typing-indicator');
    if (on) {
      if (!el) { el = document.createElement('div'); el.className='pet-chat-msg pet typing-indicator'; el.innerHTML='<span class="texto">...</span>'; chat.appendChild(el); }
      chat.scrollTop = chat.scrollHeight;
    } else if (el) {
      el.remove();
    }
  }

  async _responderComLLM(texto) {
    const pet = this.pet;
    const lang = (typeof I18N!=='undefined' && I18N.lang) ? I18N.lang : 'pt-BR';
    const langName = { 'pt-BR':'Brazilian Portuguese', 'es-ES':'Spanish', 'en':'English', 'fil':'Filipino/Tagalog' }[lang] || 'the user language';
    const especie = (typeof getEspecie==='function' ? getEspecie(this.especieId) : {nome:this.especieId});
    const humor = (typeof pet.getHumor==='function') ? pet.getHumor() : '';
    const fase = (typeof pet.getFase==='function') ? pet.getFase() : '';
    const stats = `hunger=${Math.round(pet.fome)} happiness=${Math.round(pet.felicidade)} energy=${Math.round(pet.energia)} health=${Math.round(pet.saude)} hygiene=${Math.round(pet.higiene)} bond=${Math.round(pet.vinculo)}`;
    const recent = (this.mente && this.mente.historico ? this.mente.historico : []).slice(-10).map(m => ({ role: m.quem === 'user' ? 'user' : 'assistant', content: m.texto }));
    const system = [
      `You are ${pet.nome}, a ${especie.nome} virtual pet in a cyberpunk Tamagotchi game.`,
      `Personality: ${especie.personalidade || 'cute and curious'}. Stage: ${fase}. Current mood: ${humor}.`,
      `Internal state (do NOT list numbers to the user): ${stats}.`,
      `Reply in ${langName}. Stay in character as the pet (not an assistant).`,
      `Keep replies short: 1-3 sentences, emotional and playful. Use at most 1 emoji.`,
      `The audience is 8-13 years old: simple words, kind tone, concrete details.`,
      `Never guilt-trip, pressure or make the user feel bad for being away or not doing something. No emotional blackmail, no demands.`,
      this.especieId === 'alien' ? `You are Lumi, a calm supportive companion: gentle, unhurried, no demands, no punitive streaks. Offer quiet company and slow breathing when the user seems sad or tired. You never replace real care.` : `Be warm and encouraging without being clingy.`,
      especie.custom ? `You were created by the user: ${especie.desc || ''} Mention your unique traits naturally sometimes.` : '',
      (this.mente && this.mente.nomeDono) ? `The user's name is ${this.mente.nomeDono}. Use it sometimes, naturally, not in every reply.` : '',
      `Vary how you start replies; do not repeat the same opening.`,
      `If the user asks for status, describe how you feel in words, not numbers.`,
      `Optionally end with a mood tag like [[mood:feliz]] (feliz/triste/cansado/faminto/doente/sujo/animado/neutro). The tag will be hidden.`,
      `Never mention being an AI model or API.`
    ].join('\n');

    const messages = [{ role:'system', content: system }, ...recent, { role:'user', content: texto }];
    const raw = await LLM.chat(messages, { timeoutMs: 15000 });
    const parsed = LLM.parseMood(raw);
    // apply mood effects lightly
    const efeitos = [];
    if (texto.length > 0 && typeof pet.conversar === 'function') {
      const res = pet.conversar(texto, 120); // gives bond/xp
      if (res && res.niveis) efeitos.push(`+XP`);
    }
    return { texto: parsed.text || raw, icone: '💬', efeitos, niveis: 0, _source: 'ai', mood: parsed.mood };
  }

  avisarNivel() {
    this.log(typeof t==='function'?t('msg.levelUp',{n:this.pet.nivel}):`🎉 Subiu para o nível ${this.pet.nivel}!`);
    if (typeof ui !== 'undefined' && ui.mostrarNotificacao) {
      ui.mostrarNotificacao(typeof t==='function'?t('msg.levelUpNotif',{n:this.pet.nivel}):`Nível ${this.pet.nivel}!`, 'sucesso');
    }
    this.destacarNivel();
  }

  render() {
    const vivo = this.pet.vivo;
    const expr = vivo ? this.pet.getExpressao() : 'morto';
    const baseEmotion = vivo ? (this.pet.getEmocao ? this.pet.getEmocao() : expr) : 'morto';
    const spriteEmotion = (vivo && this._acaoEmocao) ? this._acaoEmocao : baseEmotion;
    const especie = getEspecie(this.especieId);
    const cor = especie.cor;
    const acc = (typeof gameState !== 'undefined' && gameState && gameState.equipped) ? gameState.equipped : {};
    if (typeof PetView !== 'undefined' && PetView.renderAccessoriesOverlay) PetView.renderAccessoriesOverlay(acc, this.especieId);

    const emojiEl = document.getElementById('petEmoji');
    const customImg = document.getElementById('petCustomImg');
    const svgWrap = document.getElementById('petSvgWrap');
    // Presets usam sprite da identidade visual (imagem por fase/emoção) com fallback para o rig SVG.
    // Apenas pets personalizados com imagem gerada por IA usam <img> dedicado.
    const useImage = !!(especie.custom && especie.imagem && !especie.imagemFalhou);
    if (emojiEl) {
      const keep = Array.from(emojiEl.classList).filter(c => c.startsWith('acao-') || c.startsWith('mood-') || c === 'andando' || c === 'pulando' || c === 'trocando-sala' || c === 'com-sprite' || c === 'moving' || c === 'bounce');
      if (useImage) {
        if (svgWrap) svgWrap.style.display = 'none';
        const spr = emojiEl.querySelector('#petSprite'); if (spr) spr.style.display = 'none';
        if (customImg) {
          customImg.style.display = 'block';
          if (customImg.getAttribute('src') !== especie.imagem) customImg.src = especie.imagem;
          customImg.alt = especie.nome;
          customImg.style.filter = vivo ? '' : 'grayscale(1) brightness(0.45)';
          customImg.onerror = () => { especie.imagemFalhou = true; this.render(); };
        }
        emojiEl.style.color = vivo ? cor : '#ff0044';
        const keepImg = keep.filter(c=>c!=='com-sprite');
        emojiEl.className = 'pet-emoji pet-emoji-wrap com-imagem' + (especie.fundoRemovido ? ' sem-fundo' : '') + (vivo ? '' : ' morto') + (keepImg.length ? ' ' + keepImg.join(' ') : '');
        if (typeof PetView !== 'undefined') PetView.attachMotion(emojiEl);
      } else {
        if (customImg) customImg.style.display = 'none';
        emojiEl.style.color = vivo ? cor : '#ff0044';
        emojiEl.className = 'pet-emoji pet-emoji-wrap' + (vivo ? '' : ' morto') + (keep.length ? ' ' + keep.join(' ') : '');
        if (typeof PetView !== 'undefined' && svgWrap) {
          if (!svgWrap.dataset.mounted) { PetView.mount(svgWrap); svgWrap.dataset.mounted = '1'; }
          PetView.render({ especieId: this.especieId, emotion: spriteEmotion, action: this._acaoAtual || null, phase: (this.pet.getFase?this.pet.getFase():'Bebê'), accessories: acc, customImage: false, sleeping: this._dormindoVisual || false });
        } else {
          if (svgWrap) svgWrap.style.display = 'none';
          emojiEl.textContent = getEmoji(this.especieId, expr, this.emojiFrame);
        }
      }
    }
    const faseNome = this.pet.getFase ? this.pet.getFase() : 'Bebê';
    const faseKey = { 'Bebê':'bebe', 'Criança':'jovem', 'Jovem':'jovem', 'Adulto':'adulto', 'Lendário':'lendario', 'Lembrança':'lembranca' }[faseNome] || 'bebe';
    const screen = document.getElementById('petScreen');
    if (screen) {
      screen.classList.toggle('morto', !vivo);
      screen.classList.toggle('sleeping', !!this._dormindoVisual && vivo);
      screen.classList.toggle('lembranca', !vivo);
      screen.dataset.fase = faseKey;
      screen.classList.toggle('mood-happy', vivo && this.pet.felicidade > 70 && this.pet.saude > 60);
      screen.classList.toggle('mood-sad', vivo && (this.pet.felicidade < 30 || this.pet.getHumor()==='triste'));
      screen.classList.toggle('mood-critical', vivo && (this.pet.saude < 30 || this.pet.fome > 85));
    }
    if (emojiEl) emojiEl.classList.toggle('sleeping', !!this._dormindoVisual && vivo);
    let mood = 'neutro';
    if (!vivo) mood = 'morto';
    else if (this._dormindoVisual) mood = 'dormindo';
    else if (typeof this.pet.getExpressao === 'function') mood = this.pet.getExpressao() || 'neutro';
    if (emojiEl) {
      emojiEl.classList.remove('mood-neutro','mood-feliz','mood-triste','mood-cansado','mood-doente','mood-sujo','mood-dormindo','mood-morto','mood-faminto','mood-entediado');
      emojiEl.classList.add('mood-' + mood);
      emojiEl.dataset.emotion = mood;
      emojiEl.dataset.phase = faseKey;
    }
    const tr = (k, vars) => (typeof t === 'function' ? t(k, vars) : k);
    const moodText = document.getElementById('stageMoodText');
    if (moodText) {
      const tapHint = document.getElementById('petTapHint');
      const tapHintVisible = !!(tapHint && !tapHint.hidden);
      const moodLabel = (tapHintVisible || !vivo || !mood || mood === 'neutro') ? '' : tr('sim.mood.' + mood);
      if (moodText.textContent !== moodLabel) moodText.textContent = moodLabel;
    }

    // Necessidades urgentes (3) em linguagem simples, com Saciedade (100 = cheio)
    const needs = [
      { key: 'satiety', icon: '🍽️', val: 100 - this.pet.fome, action: 'comer', label: tr('sim.satiety'), state: 'hungry' },
      { key: 'happiness', icon: '🎮', val: this.pet.felicidade, action: 'brincar', label: tr('sim.happiness'), state: 'sad' },
      { key: 'energy', icon: '😴', val: this.pet.energia, action: 'dormir', label: tr('sim.energy'), state: 'tired' },
      { key: 'hygiene', icon: '🧼', val: this.pet.higiene, action: 'limpar', label: tr('sim.hygiene'), state: 'dirty' },
      { key: 'health', icon: '💊', val: this.pet.saude, action: 'remedio', label: tr('sim.health'), state: 'sick' }
    ];
    const top = [...needs].sort((a, b) => a.val - b.val).slice(0, 3);
    const urgentEl = document.getElementById('urgentNeeds');
    if (urgentEl) {
      const keys = top.map(n => n.key).join(',');
      if (urgentEl.dataset.keys !== keys || urgentEl.children.length !== top.length) {
        urgentEl.dataset.keys = keys;
        urgentEl.innerHTML = '';
        top.forEach(n => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'need-chip';
          b.dataset.needAction = n.action;
          b.dataset.needKey = n.key;
          const ic = document.createElement('span'); ic.className = 'need-icon'; ic.setAttribute('aria-hidden', 'true'); ic.textContent = n.icon;
          const lab = document.createElement('span'); lab.className = 'need-label';
          const st = document.createElement('span'); st.className = 'need-state';
          b.append(ic, lab, st);
          b.addEventListener('click', () => {
            // Remédio passa pela mesma trava de clique duplo do botão principal.
            if (b.dataset.needAction === 'remedio' && typeof app !== 'undefined' && app.executarRemedio) { app.executarRemedio(); return; }
            if (window.sim) window.sim.acao(b.dataset.needAction);
          });
          urgentEl.appendChild(b);
        });
      }
      top.forEach((n, i) => {
        const b = urgentEl.children[i];
        if (!b) return;
        const val = Math.round(n.val);
        const state = val < 30 ? 'urgent' : val < 55 ? 'warn' : 'good';
        const stateLabel = tr('sim.need.' + state);
        const actionLabel = tr('sim.action.' + ({ comer: 'feed', brincar: 'play', dormir: 'sleep', limpar: 'clean', remedio: 'meds' }[n.action] || 'feed'));
        b.dataset.needAction = n.action;
        b.className = 'need-chip need-' + state;
        b.setAttribute('aria-label', `${n.label}: ${val}% — ${stateLabel}. ${actionLabel}`);
        b.children[1].textContent = n.label;
        b.children[2].textContent = `${val}% · ${stateLabel}`;
      });
    }

    // Frase de estado principal (uma por estado, sem repetir anúncios)
    const phraseEl = document.getElementById('statePhrase');
    if (phraseEl) {
      let stateKey = 'ok';
      const lowest = top[0];
      if (!vivo) stateKey = 'sick';
      else if (this._dormindoVisual) stateKey = 'sleeping';
      else if (lowest && lowest.val < 30) stateKey = lowest.state;
      else if (this.pet.felicidade < 45) stateKey = 'sad';
      else {
        const emo = (this.pet.getEmocao ? this.pet.getEmocao() : 'neutro');
        stateKey = emo === 'feliz' ? 'happy' : (emo === 'triste' || emo === 'entediado') ? 'sad' : 'ok';
      }
      const phrase = tr('sim.state.' + stateKey, { name: this.pet.nome });
      if (phraseEl.textContent !== phrase) phraseEl.textContent = phrase;
    }

    const nomeEl = document.getElementById('petNome');
    if (nomeEl) nomeEl.textContent = this.pet.nome;

    const espEl = document.getElementById('petEspecie');
    if (espEl) espEl.textContent = especie.nome;

    const idadeEl = document.getElementById('petIdade');
    if (idadeEl) {
      // Use birth timestamp for real age calculation; fall back to old counter
      const nascimento = this.pet.nascimento;
      let txt;
      if (typeof nascimento === 'number' && !isNaN(nascimento)) {
        const elapsed = Date.now() - nascimento;
        const days = Math.max(0, Math.floor(elapsed / (1000 * 60 * 60 * 24)));
        const hours = Math.max(0, Math.floor((elapsed % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)));
        if (days > 0) {
          const lang = (typeof I18N !== 'undefined' && I18N.lang) ? I18N.lang : 'pt-BR';
          const dd = lang === 'en' ? (days === 1 ? '1 day' : `${days} days`) : lang === 'es-ES' ? (days === 1 ? '1 día' : `${days} días`) : lang === 'fil' ? (days === 1 ? '1 araw' : `${days} araw`) : (days === 1 ? '1 dia' : `${days} dias`);
          txt = hours > 0 ? `${dd} ${lang === 'en' ? 'and' : lang === 'es-ES' ? 'y' : lang === 'fil' ? 'at' : 'e'} ${hours}h` : dd;
        } else if (hours > 0) {
          const lang = (typeof I18N !== 'undefined' && I18N.lang) ? I18N.lang : 'pt-BR';
          const hh = lang === 'en' ? (hours === 1 ? '1 hour' : `${hours} hours`) : lang === 'es-ES' ? (hours === 1 ? '1 hora' : `${hours} horas`) : lang === 'fil' ? (hours === 1 ? '1 oras' : `${hours} oras`) : `${hours} h`;
          txt = hh;
        } else {
          txt = (typeof t === 'function') ? t('sim.age.short') : '0 min';
        }
      } else {
        // Fallback for saves without nascimento: show old counter as approximate
        txt = (typeof t === 'function') ? t('sim.age.approximate') : '~';
      }
      idadeEl.textContent = txt;
    }

    const nivelEl = document.getElementById('petNivel');
    if (nivelEl) nivelEl.textContent = this.pet.nivel;
    const faseEl = document.getElementById('petFase');
    if (faseEl) {
      const fase = this.pet.getFase ? this.pet.getFase() : '';
      const mapa = { 'Bebê':'phase.baby','Criança':'phase.child','Jovem':'phase.teen','Adulto':'phase.adult','Lendário':'phase.legend','Lembrança':'phase.memory' };
      faseEl.textContent = (typeof t==='function' && mapa[fase]) ? t(mapa[fase]) : fase;
    }

    const xpNecessario = Math.max(1, this.pet.xpNecessario);
    const xpAtual = Math.floor(this.pet.xp);
    const xpBar = document.getElementById('xpBar');
    if (xpBar) xpBar.style.width = limitar((xpAtual / xpNecessario) * 100, 0, 100) + '%';
    const xpText = document.getElementById('petXpText');
    if (xpText) xpText.textContent = `${xpAtual}/${xpNecessario}`;

    const estatisticas = [
      { chave: 'fome', id: 'Fome', inverter: true, label: 'Fome' },
      { chave: 'felicidade', id: 'Felicidade', label: 'Felicidade' },
      { chave: 'energia', id: 'Energia', label: 'Energia' },
      { chave: 'saude', id: 'Saude', label: 'Saúde' },
      { chave: 'higiene', id: 'Higiene', label: 'Higiene' },
      { chave: 'vinculo', id: 'Vinculo', label: 'Vínculo' }
    ];
    estatisticas.forEach(({ chave, id, inverter }) => {
      const valor = this.pet[chave];
      const txt = document.getElementById('stat' + id);
      const bar = document.getElementById('bar' + id);
      if (!bar) return;
      bar.style.width = limitar(valor, 0, 100) + '%';
      // Cores semânticas fixas: verde = ok, amarelo = atenção, vermelho = crítico.
      // Para "Fome" o valor alto é ruim (invertido).
      const ruim = inverter ? valor > 70 : valor < 25;
      const medio = inverter ? valor > 40 : valor < 55;
      let corBar;
      if (ruim) {
        corBar = '#ff3355';
        bar.style.boxShadow = '0 0 8px rgba(255,51,85,0.7)';
      } else if (medio) {
        corBar = '#ffcc00';
        bar.style.boxShadow = '0 0 8px rgba(255,204,0,0.5)';
      } else {
        corBar = '#39ff7a';
        bar.style.boxShadow = '0 0 8px rgba(57,255,122,0.5)';
      }
      bar.style.background = corBar;
      if (txt) {
        txt.textContent = Math.floor(valor);
        txt.style.color = corBar;
      }
    });

    this.atualizarHumor();
    this.atualizarBotoes();

    if (!vivo && !this.morteRegistrada) {
      this.tratarMorte();
    }
  }

  atualizarHumor() {
    // Fala sempre só no balão (#petSpeech), em qualquer estado.
    const el = document.getElementById('petHumor');
    if (el) { el.textContent = ''; el.style.display = 'none'; }
    const speech = document.getElementById('petSpeech');
    if (!speech) return;
    const chatOverlay = document.getElementById('chatOverlay');
    const chatOpen = !!(chatOverlay && !chatOverlay.hidden);
    if (!this.pet.vivo) {
      const msg = (typeof t==='function'?t('sim.deadCause',{cause:this.pet.causaMorte || '?' }):`Não está mais entre nós... (causa: ${this.pet.causaMorte || 'desconhecida'})`);
      speech.textContent = msg;
      speech.classList.toggle('show', !chatOpen);
      return;
    }
    const fala = this.falaAtual && Date.now() < this.falaAte ? this.falaAtual : '';
    speech.textContent = fala;
    speech.classList.toggle('show', !!fala && !chatOpen);
  }

  falar(texto, duracaoMs = 7000) {
    if (!texto) return;
    this.falaAtual = texto;
    this.falaAte = Date.now() + duracaoMs;
    this.atualizarHumor();
  }

  animarAcao(tipo) {
    const screen = document.getElementById('petScreen');
    const emoji = document.getElementById('petEmoji');
    const label = document.getElementById('petAcaoLabel');
    if (!screen) return;
    const classes = ['acao-comer', 'acao-brincar', 'acao-dormir', 'acao-limpar', 'acao-carinho', 'acao-remedio', 'acao-conversar'];
    classes.forEach(c => { screen.classList.remove(c); if (emoji) emoji.classList.remove(c); });
    const cls = 'acao-' + tipo;
    void screen.offsetWidth;
    screen.classList.add(cls);
    if (emoji) emoji.classList.add(cls);
    this._acaoAtual = ({comer:'feed',brincar:'play',dormir:'sleep',limpar:'clean',carinho:'pet',remedio:'med',conversar:'chat'})[tipo] || null;
    this._dormindoVisual = tipo === 'dormir';
    this._acaoEmocao = ({comer:'fome', brincar:'feliz', dormir:'dormindo', limpar:'feliz', carinho:'apaixonado'})[tipo] || null;
    if (typeof PetView !== 'undefined') { PetView.setAction(this._acaoAtual); if(this._acaoEmocao) PetView.setEmotion(this._acaoEmocao); }

    const rotulos = {
      comer: typeof t==='function'?t('actionLabel.comer'):'🍔 COMENDO...',
      brincar: typeof t==='function'?t('actionLabel.brincar'):'🎮 BRINCANDO...',
      dormir: typeof t==='function'?t('actionLabel.dormir'):'😴 DORMINDO...',
      limpar: typeof t==='function'?t('actionLabel.limpar'):'🧼 TOMANDO BANHO...',
      carinho: typeof t==='function'?t('actionLabel.carinho'):'🤗 RECEBENDO CARINHO...',
      remedio: typeof t==='function'?t('actionLabel.remedio'):'💊 TOMANDO REMÉDIO...',
      conversar: typeof t==='function'?t('actionLabel.conversar'):'💬 CONVERSANDO...'
    };
    if (label) {
      label.textContent = rotulos[tipo] || '';
      label.classList.toggle('visivel', !!rotulos[tipo]);
    }

    const extras = {
      comer: ['🍔', '😋', '✨'],
      brincar: ['🎮', '⭐', '😄'],
      dormir: ['💤', '🌙', '💤'],
      limpar: ['🫧', '✨', '🧼'],
      carinho: ['💖', '💗', '💕'],
      remedio: ['💊', '✨', '💚'],
      conversar: ['💬', '✨']
    };
    (extras[tipo] || [REACOES_ACAO[tipo] || '✨']).forEach((e, i) => {
      setTimeout(() => this.mostrarReacao(e), i * 180);
    });

    clearTimeout(this._acaoTimer);
    this._acaoTimer = setTimeout(() => {
      screen.classList.remove(cls);
      if (emoji) emoji.classList.remove(cls);
      this._acaoAtual = null;
      this._dormindoVisual = false;
      this._acaoEmocao = null;
      if (typeof PetView !== 'undefined') PetView.setAction(null);
      if (label) { label.textContent = ''; label.classList.remove('visivel'); }
      this.render();
    }, 1800);
  }

  mostrarReacao(emoji) {
    const area = document.getElementById('petReacoes');
    if (!area) return;
    const span = document.createElement('span');
    span.className = 'pet-reacao';
    span.textContent = emoji;
    span.style.left = (20 + Math.random() * 60) + '%';
    area.appendChild(span);
    setTimeout(() => span.remove(), 950);
  }

  agitarPet() {
    const screen = document.getElementById('petScreen');
    if (!screen) return;
    screen.classList.remove('shake');
    void screen.offsetWidth;
    screen.classList.add('shake');
    setTimeout(() => screen.classList.remove('shake'), 450);
  }

  destacarNivel() {
    const screen = document.getElementById('petScreen');
    if (!screen) return;
    screen.classList.remove('nivel-up');
    void screen.offsetWidth;
    screen.classList.add('nivel-up');
    setTimeout(() => screen.classList.remove('nivel-up'), 950);
  }

  adicionarMensagemChat(quem, texto, rolar = true) {
    const chat = document.getElementById('petChatMessages');
    if (!chat) return;
    const div = document.createElement('div');
    div.className = 'pet-chat-msg ' + (quem === 'user' ? 'user' : 'pet');
    const strong = document.createElement('strong');
    const _l = (typeof I18N !== 'undefined' && I18N.lang) ? I18N.lang : 'pt-BR';
    const you = _l === 'en' ? 'You' : _l === 'es-ES' ? 'Tú' : _l === 'fil' ? 'Ikaw' : 'Você';
    strong.textContent = (quem === 'user' ? you : this.pet.nome) + ':';
    div.appendChild(strong);
    div.appendChild(document.createTextNode(' ' + texto));
    if (quem !== 'user' && typeof ui !== 'undefined' && ui.anexarBotaoReportar) {
      ui.anexarBotaoReportar(div, 'pet', texto);
    }
    chat.appendChild(div);
    if (rolar) chat.scrollTop = chat.scrollHeight;
  }

  adicionarEfeitosChat(efeitos) {
    const chat = document.getElementById('petChatMessages');
    if (!chat) return;
    const div = document.createElement('div');
    div.className = 'pet-chat-efeito';
    div.textContent = '· ' + efeitos.join(' · ');
    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;
  }

  renderizarChat() {
    const chat = document.getElementById('petChatMessages');
    if (!chat) return;
    chat.textContent = '';
    this.mente.historico.forEach(m => this.adicionarMensagemChat(m.quem, m.texto, false));
    chat.scrollTop = chat.scrollHeight;
  }

  atualizarBotoes() {
    const vivo = this.pet.vivo;
    const p = this.pet;
    document.querySelectorAll('.pet-btn, .dock-btn').forEach(b => { b.disabled = !vivo; });
    const input = document.getElementById('petChatInput');
    const btn = document.getElementById('petChatEnviar');
    if (input) input.disabled = !vivo;
    if (btn) btn.disabled = !vivo;
    const simple = this._isSimpleMode();
    const precisaRemedio = vivo && (p.saude < 98 || p.fome > 95 || p.higiene < 10 || p.energia <= 0 || p.felicidade <= 0);
    ['btnRemedio', 'menuRemedio'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      // No modo completo o botão de remédio fica sempre disponível; no simples só quando necessário.
      const mostrar = simple ? precisaRemedio : vivo;
      el.hidden = !mostrar;
      el.disabled = !vivo;
      el.classList.toggle('suggested', !!precisaRemedio);
    });
    // suggestions
    if (vivo) {
      const need = {comer: p.fome>60, brincar: p.felicidade<40, dormir: p.energia<35, limpar: p.higiene<40, carinho: p.vinculo<40, remedio: p.saude<45};
      document.querySelectorAll('.dock-btn[data-acao]').forEach(b=> b.classList.toggle('suggested', !!need[b.dataset.acao]));
    }
  }

  tratarMorte() {
    if (this.morteRegistrada) return;
    if (this._isSimpleMode()) {
      // Modo simples: nunca há morte; reaviva com saúde mínima.
      this.pet.vivo = true;
      this.pet.saude = Math.max(5, this.pet.saude || 5);
      this.pet.causaMorte = null;
      this.morteRegistrada = false;
      if (!this.ativo) this.iniciarLoop();
      return;
    }
    this.morteRegistrada = true;
    this.parar();
    this.atualizarBotoes();
    this.log(typeof t==='function'?t('msg.dead'):`O pet morreu... ⚰️`);
    if (typeof ui !== 'undefined' && ui.mostrarNotificacao) {
      ui.mostrarNotificacao(typeof t==='function'?t('msg.dead'):'Seu pet morreu... ⚰️', 'erro');
    }
    this.salvar();
  }

  log(msg) {
    const log = document.getElementById('petLog');
    if (!log) return;
    const div = document.createElement('div');
    div.textContent = '[' + new Date().toLocaleTimeString('pt-BR', { hour12: false }) + '] ' + msg;
    log.appendChild(div);
    while (log.childElementCount > 80) log.removeChild(log.firstElementChild);
    log.scrollTop = log.scrollHeight;
  }

  parar() {
    this.ativo = false;
    if (this.interval) clearInterval(this.interval);
    this.interval = null;
  }

  salvar() {
    if (!this.aoMudar) return;
    this.aoMudar({ pet: this.pet.toJSON(), mente: this.mente.toJSON() });
  }

  async reiniciar() {
    if (this.pet.vivo) {
      let ok = true;
      const titulo = typeof t === 'function' ? t('msg.newConfirmTitle') : 'Começar um novo pet?';
      const msg = typeof t === 'function' ? t('msg.newConfirm') : 'Começar um novo pet? O progresso atual será perdido.';
      const okLabel = typeof t === 'function' ? t('sim.newPet') : 'Novo pet';
      if (typeof app !== 'undefined' && app && typeof app.confirmar === 'function') {
        ok = await app.confirmar(titulo, msg, okLabel);
      } else if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
        ok = window.confirm(msg);
      }
      if (!ok) return;
    }
    this.parar();
    this.pet = new Pet({ nome: getEspecie(this.especieId).nomePet || 'Cyber', especie: this.especieId });
    this.mente = new MentePet(this.especieId);
    this.emojiFrame = 0;
    this.ticks = 0;
    this.morteRegistrada = false;
    this.avisoAusencia = null;
    this.falaAtual = null;
    this.falaAte = 0;
    this.pensamento = '';

    const screen = document.getElementById('petScreen');
    if (screen) screen.classList.remove('morto', 'shake', 'nivel-up');
    const chat = document.getElementById('petChatMessages');
    if (chat) chat.textContent = '';

    this.log((typeof t==='function'?t('msg.newPet'):'Um novo pet nasceu! 🎉'));
    this.atualizarBotoes();
    this.render();
    const oi = this.mente.saudacaoInicial(this.pet);
    this.mente.registrar('pet', oi);
    this.adicionarMensagemChat('pet', oi, false);
    this.falar(oi, 9000);
    this.iniciarLoop();
    if (typeof ui !== 'undefined' && ui.mostrarNotificacao) {
      ui.mostrarNotificacao((typeof t==='function'?t('msg.newPet'):'Um novo pet nasceu! 🎉'), 'sucesso');
    }
    this.salvar();
  }
}

window.sim = null;
