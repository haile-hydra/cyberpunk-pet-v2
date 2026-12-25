/* ============================================================
   CYBERPUNK PET - Lógica da Aplicação
   ============================================================ */

// v2 paralela: chaves prefixadas para não colidir com os saves da v1 no mesmo domínio.
const STORAGE_KEY = 'cp2:cyberpunkpet.v1';
const CUSTOM_STORAGE_KEY = 'cp2:cyberpunkpet.custom.v1';
const CUSTOM_MAX = 12;
const CUSTOM_COOLDOWN_MS = 45000;

const ESTILOS_PET = {
  cyberpunk: 'cyberpunk neon digital art, glowing neon lights, highly detailed, vibrant colors',
  pixel: '16-bit pixel art, retro game sprite, crisp pixels, limited palette',
  cartoon: 'cute cartoon mascot, thick outlines, vibrant colors, sticker style',
  anime: 'anime style, studio quality, vibrant colors, detailed',
  realista: 'photorealistic, cinematic lighting, highly detailed'
};

// Fundo sólido de cor contrastante com a cor do pet, para recortar (chroma-key)
// no navegador e virar sticker transparente, igual aos sprites principais.
function corFundoPet(cor) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(cor || '').trim());
  let r = 255, g = 0, b = 255;
  if (m) { const n = parseInt(m[1], 16); r = (n >> 16) & 255; g = (n >> 8) & 255; b = n & 255; }
  const candidatos = [
    { nome: 'magenta', hex: '#FF00FF', rgb: [255, 0, 255] },
    { nome: 'lime green', hex: '#00FF00', rgb: [0, 255, 0] },
    { nome: 'pure blue', hex: '#0000FF', rgb: [0, 0, 255] }
  ];
  let melhor = candidatos[0], maior = -1;
  candidatos.forEach(c => {
    const d = (r - c.rgb[0]) ** 2 + (g - c.rgb[1]) ** 2 + (b - c.rgb[2]) ** 2;
    if (d > maior) { maior = d; melhor = c; }
  });
  return melhor;
}

function montarPromptPet(descricao, estilo, cor) {
  const estiloTxt = ESTILOS_PET[estilo] || ESTILOS_PET.cyberpunk;
  const fundo = corFundoPet(cor);
  return `A virtual pet creature: ${descricao}. Main color ${cor}. ${estiloTxt}. ` +
    `Isolated sticker on a solid plain ${fundo.nome} background (${fundo.hex}), flat uniform background color filling the whole image, ` +
    'full body, centered, front view, game character, high quality, clean silhouette, square composition, ' +
    'no scenery, no floor, no shadow, no gradient, no text, no watermark, no logo.';
}

// Remove o fundo sólido via canvas: flood-fill a partir das bordas
// (processado em no máx. 384px, pilha tipada sem pushes duplicados),
// feather + despill só nos pixels vizinhos do fundo removido (o interior
// do pet nunca perde alpha), recorte da caixa do personagem e saída em
// no máx. 256px como dataURL (quota do localStorage; persiste offline).
// Retorna null se falhar.
async function removerFundoImagem(blob, fundoHex) {
  try {
    const bmp = await createImageBitmap(blob);
    const escala = Math.min(1, 384 / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * escala));
    const h = Math.max(1, Math.round(bmp.height * escala));
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(bmp, 0, 0, w, h);
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    const m = /^#?([0-9a-f]{6})$/i.exec(String(fundoHex || ''));
    const alvo = m ? [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)] : null;
    // Cor de fundo real: média dos cantos (o gerador nem sempre acerta o hex).
    const cantos = [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]];
    const fundo = [0, 0, 0];
    cantos.forEach(([x, y]) => { const i = (y * w + x) * 4; fundo[0] += d[i] / 4; fundo[1] += d[i + 1] / 4; fundo[2] += d[i + 2] / 4; });
    if (alvo) { fundo[0] = (fundo[0] + alvo[0]) / 2; fundo[1] = (fundo[1] + alvo[1]) / 2; fundo[2] = (fundo[2] + alvo[2]) / 2; }
    const dist = (i) => Math.hypot(d[i] - fundo[0], d[i + 1] - fundo[1], d[i + 2] - fundo[2]);
    const TOL = 90, FEATHER = 70;
    // estado: 0 = não visto, 1 = na pilha/visitado, 2 = fundo removido.
    const estado = new Uint8Array(w * h);
    const pilha = new Int32Array(w * h);
    let sp = 0;
    const empurrar = (pos) => { if (!estado[pos]) { estado[pos] = 1; pilha[sp++] = pos; } };
    for (let x = 0; x < w; x++) { empurrar(x); empurrar((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { empurrar(y * w); empurrar(y * w + w - 1); }
    let removidos = 0;
    while (sp > 0) {
      const pos = pilha[--sp];
      const i = pos * 4;
      if (dist(i) > TOL) continue;
      estado[pos] = 2;
      d[i + 3] = 0; removidos++;
      const x = pos % w, y = (pos / w) | 0;
      if (x > 0) empurrar(pos - 1);
      if (x < w - 1) empurrar(pos + 1);
      if (y > 0) empurrar(pos - w);
      if (y < h - 1) empurrar(pos + w);
    }
    if (removidos < w * h * 0.05 || removidos > w * h * 0.97) return null;
    // Feather + despill apenas na borda: pixel do pet vizinho de fundo
    // removido. Interior com cor parecida com o fundo fica intacto.
    const minFundo = Math.min(fundo[0], fundo[1], fundo[2]);
    let minX = w, minY = h, maxX = -1, maxY = -1;
    for (let pos = 0; pos < w * h; pos++) {
      if (estado[pos] === 2) continue;
      const i = pos * 4;
      const x = pos % w, y = (pos / w) | 0;
      const naBorda = (x > 0 && estado[pos - 1] === 2) || (x < w - 1 && estado[pos + 1] === 2)
        || (y > 0 && estado[pos - w] === 2) || (y < h - 1 && estado[pos + w] === 2);
      if (naBorda) {
        const dd = dist(i);
        if (dd < TOL + FEATHER) {
          const t = Math.max(0, (dd - TOL) / FEATHER);
          d[i + 3] = Math.round(d[i + 3] * t);
          const spill = 1 - t;
          for (let c = 0; c < 3; c++) {
            const excesso = fundo[c] - minFundo;
            if (excesso > 40) d[i + c] = Math.max(0, Math.round(d[i + c] - excesso * spill * 0.6 * (d[i + c] / 255)));
          }
        }
      }
      if (d[i + 3] > 12) {
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
    if (maxX < 0) return null;
    ctx.putImageData(img, 0, 0);
    const cw = maxX - minX + 1, ch = maxY - minY + 1;
    const saida = document.createElement('canvas');
    const f = Math.min(1, 256 / Math.max(cw, ch));
    saida.width = Math.max(1, Math.round(cw * f));
    saida.height = Math.max(1, Math.round(ch * f));
    saida.getContext('2d').drawImage(canvas, minX, minY, cw, ch, 0, 0, saida.width, saida.height);
    const webp = saida.toDataURL('image/webp', 0.88);
    return webp.startsWith('data:image/webp') ? webp : saida.toDataURL('image/png');
  } catch (e) {
    return null;
  }
}

// Converte a imagem original para dataURL reduzida (máx. 256px). Usado
// quando o recorte falha e não há URL persistente (ex.: Nano Banana,
// cujo blob: URL morre no reload).
async function imagemParaDataURL(blob) {
  try {
    const bmp = await createImageBitmap(blob);
    const f = Math.min(1, 256 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bmp.width * f));
    canvas.height = Math.max(1, Math.round(bmp.height * f));
    canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const webp = canvas.toDataURL('image/webp', 0.85);
    return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.85);
  } catch (e) {
    return null;
  }
}

const app = {
  sim: null,
  especieSelecionada: 'tamagotchi',
  dados: null,
  codigoPadrao: '',
  compilando: false,
  _timerCodigo: null,
  customPets: [],
  _petGerado: null,
  _previewUrl: null,
  _gerandoPet: false,
  _cooldownAte: 0,
  _cooldownTimer: null,

  init() {
    if (typeof initI18n === 'function') initI18n();
    this.customPets = this.carregarPetsCustom();
    this.customPets.forEach(registrarEspecieCustom);

    this.dados = this.carregarDados();
    this.especieSelecionada = this.dados.especieSelecionada;
    this.game = (typeof GameState !== 'undefined') ? GameState.load() : null;
    window.gameState = this.game;
    if (this.game && typeof AudioSys !== 'undefined') AudioSys.init(this.game.settings);
    if (typeof LLM !== 'undefined') LLM.load();

    const codeInput = document.getElementById('codeInput');
    if (codeInput) {
      this.codigoPadrao = codeInput.value;
      if (typeof this.dados.codigo === 'string') codeInput.value = this.dados.codigo;
      this.atualizarEstatisticasCodigo();
    }

    this.setupNavegacao();
    this.setupSelecaoEspecie();
    this.setupSimulador();
    this.setupEditor();
    this.setupChat();
    this.setupGeradorPet();
    this.setupAtalhos();
    this.setupIdioma();
    this.setupGameUI();
    if (typeof applyI18n === 'function') applyI18n();
    this.setRoom((document.getElementById('petScreen') || { dataset: {} }).dataset.room || 'quarto');
    window.sim = null;
    this.renderHUD();
    this.renderQuests();
    this.applySettings();
    this.registerSW();
    // Auto-start on the stage
    this.iniciarSimulador(this.especieSelecionada);
  },

  /* ---------- Persistência ---------- */
  carregarDados() {
    const padrao = { versao: 1, especieSelecionada: 'tamagotchi', codigo: null, pet: null, mente: null, salvoEm: null };
    try {
      const bruto = localStorage.getItem(STORAGE_KEY);
      if (!bruto) return padrao;
      const salvo = JSON.parse(bruto);
      if (!salvo || typeof salvo !== 'object') return padrao;
      const dados = { ...padrao, ...salvo };
      if (!ESPECIES[dados.especieSelecionada]) dados.especieSelecionada = 'tamagotchi';
      if (dados.pet && !ESPECIES[dados.pet.especie]) {
        dados.pet = null;
        dados.mente = null;
      }
      return dados;
    } catch (e) {
      return padrao;
    }
  },

  persistir() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.dados));
    } catch (e) {
      /* localStorage indisponível (modo privado etc.) */
    }
  },

  setupIdioma() {
    const sel = document.getElementById('langSelect');
    if (!sel) return;
    sel.value = (typeof I18N !== 'undefined' && I18N.lang) ? I18N.lang : 'pt-BR';
    sel.addEventListener('change', () => {
      if (typeof setLanguage === 'function') setLanguage(sel.value);
      this.closeModal();
      this.setupSelecaoEspecie();
      if (window.sim && typeof window.sim.render === 'function') window.sim.render();
      this.renderQuests();
      this.renderHUD();
      this.updateBrainBadge();
      this._syncTtsToggle();
      const room = (document.getElementById('petScreen') || {}).dataset ? document.getElementById('petScreen').dataset.room : 'quarto';
      this.setRoom(room || 'quarto');
      this.atualizarCooldownPet();
      this.renderPetSuggestions();
    });
  },

  /* ---------- Pets personalizados ---------- */
  carregarPetsCustom() {
    try {
      const bruto = localStorage.getItem(CUSTOM_STORAGE_KEY);
      if (!bruto) return [];
      const lista = JSON.parse(bruto);
      if (!Array.isArray(lista)) return [];
      return lista
        .filter(e => e && typeof e.id === 'string' && e.id.startsWith('custom_') && typeof e.imagem === 'string' && e.imagem)
        .slice(-CUSTOM_MAX);
    } catch (e) {
      return [];
    }
  },

  persistirPetsCustom() {
    try {
      localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(this.customPets));
    } catch (e) {
      // Quota estourada: tenta de novo sem os prompts (imagens já são 256px).
      try {
        const enxutos = this.customPets.map(({ prompt, ...resto }) => resto);
        localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(enxutos));
      } catch (e2) {
        ui.mostrarNotificacao(typeof t==='function'?t('msg.saveFail'):'Não foi possível salvar o pet no navegador.', 'erro');
      }
    }
  },

  salvarSimulador(estado) {
    if (!this.dados) return;
    this.dados.pet = estado.pet;
    this.dados.mente = estado.mente || null;
    this.dados.salvoEm = Date.now();
    this.dados.especieSelecionada = this.especieSelecionada;
    this.persistir();
  },

  /* ---------- Navegação ---------- */
  setupNavegacao() {
    document.querySelectorAll('[data-show]').forEach(el => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        this.show(el.dataset.show);
        if (el.hasAttribute('data-close-menu') || el.closest('#menuOverlay')) this.closeMenu();
      });
    });
  },

  show(id) {
    const sec = document.getElementById(id);
    if (!sec) return;
    document.querySelectorAll('section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-link').forEach(a => a.classList.remove('active'));
    sec.classList.add('active');
    const nav = document.getElementById('nav-' + id);
    if (nav) nav.classList.add('active');
    document.querySelectorAll('.bottom-nav-btn').forEach(b => { b.classList.remove('active'); b.removeAttribute('aria-current'); });
    const navPet = document.getElementById('nav-pet');
    if (navPet) {
      const isStage = id === 'simulador';
      navPet.classList.toggle('active', isStage);
      if (isStage) navPet.setAttribute('aria-current', 'page');
    }
    if (typeof ui !== 'undefined' && ui.limparNotificacao) ui.limparNotificacao();
    this.closeMenu();
    this.closeChat();
    this.closeModal();
    window.scrollTo(0, 0);
    if (id === 'simulador' && window.sim === null) {
      this.iniciarSimulador(this.especieSelecionada);
    }
  },

  isSimpleMode() {
    return !!(this.game && this.game.settings && this.game.settings.simpleMode !== false);
  },

  _isOpen(id) {
    const el = document.getElementById(id);
    return !!(el && !el.hidden);
  },

  _syncBodyLock() {
    const anyOpen = !!document.querySelector('.modal-overlay:not([hidden]), .drawer-overlay:not([hidden])');
    document.body.classList.toggle('modal-open', anyOpen);
  },

  _focusables(root) {
    if (!root) return [];
    return Array.from(root.querySelectorAll('button:not([disabled]):not([hidden]), [href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
      .filter(el => el.offsetParent !== null || el === document.activeElement);
  },

  _trapTab(e, root) {
    if (e.key !== 'Tab') return;
    const list = this._focusables(root);
    if (!list.length) return;
    const first = list[0], last = list[list.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  },

  confirmar(titulo, mensagem, okLabel) {
    return new Promise((resolve) => {
      const overlay = document.getElementById('confirmOverlay');
      const titleEl = document.getElementById('confirmTitle');
      const msgEl = document.getElementById('confirmMessage');
      const okBtn = document.getElementById('confirmOk');
      const cancelBtn = document.getElementById('confirmCancel');
      if (!overlay || !titleEl || !msgEl || !okBtn || !cancelBtn) {
        if (typeof window !== 'undefined' && typeof window.confirm === 'function') resolve(window.confirm(mensagem));
        else resolve(false);
        return;
      }
      // prev(false) limpa os listeners antigos e resolve a promessa; anular antes fazia done() desistir e vazar o keydown.
      if (this._confirmResolve) { const prev = this._confirmResolve; prev(false); }
      this._confirmReturnFocus = document.activeElement;
      titleEl.textContent = titulo || (typeof t === 'function' ? t('common.confirm') : 'Confirmar');
      msgEl.textContent = mensagem || '';
      okBtn.textContent = okLabel || (typeof t === 'function' ? t('common.confirm') : 'Confirmar');
      cancelBtn.textContent = (typeof t === 'function' ? t('common.cancel') : 'Cancelar');
      overlay.hidden = false;
      this._syncBodyLock();
      const dialog = overlay.querySelector('.confirm-dialog') || overlay;
      const done = (val) => {
        if (this._confirmResolve !== done) return;
        this._confirmResolve = null;
        okBtn.removeEventListener('click', onOk);
        cancelBtn.removeEventListener('click', onCancel);
        overlay.removeEventListener('click', onBackdrop);
        document.removeEventListener('keydown', onKey, true);
        overlay.hidden = true;
        this._syncBodyLock();
        const rf = this._confirmReturnFocus;
        this._confirmReturnFocus = null;
        if (rf && document.contains(rf) && typeof rf.focus === 'function') { try { rf.focus(); } catch (e) {} }
        resolve(val);
      };
      const onOk = () => done(true);
      const onCancel = () => done(false);
      const onBackdrop = (e) => { if (e.target === overlay) done(false); };
      const onKey = (e) => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(false); }
        else if (e.key === 'Tab') this._trapTab(e, dialog);
      };
      this._confirmResolve = done;
      okBtn.addEventListener('click', onOk);
      cancelBtn.addEventListener('click', onCancel);
      overlay.addEventListener('click', onBackdrop);
      document.addEventListener('keydown', onKey, true);
      setTimeout(() => { try { cancelBtn.focus(); } catch (e) {} }, 30);
    });
  },

  openMenu() {
    const o = document.getElementById('menuOverlay');
    if (!o || !o.hidden) return;
    this._menuReturnFocus = document.activeElement;
    o.hidden = false;
    this._syncBodyLock();
    const drawer = o.querySelector('.drawer');
    const first = drawer ? drawer.querySelector('button, a, select') : null;
    setTimeout(() => { try { (first || drawer).focus(); } catch (e) {} }, 30);
  },
  closeMenu() {
    const o = document.getElementById('menuOverlay');
    if (!o || o.hidden) return;
    o.hidden = true;
    this._syncBodyLock();
    const rf = this._menuReturnFocus;
    this._menuReturnFocus = null;
    if (rf && document.contains(rf) && typeof rf.focus === 'function') { try { rf.focus(); } catch (e) {} }
  },
  _rolarChatAoFim() {
    const chat = document.getElementById('petChatMessages');
    if (chat) chat.scrollTop = chat.scrollHeight;
  },
  openChat() {
    const o = document.getElementById('chatOverlay'); if (!o) return;
    this._chatReturnFocus = document.activeElement;
    o.hidden = false;
    this._rolarChatAoFim();
    this._syncBodyLock();
    const name = (window.sim && window.sim.pet && window.sim.pet.nome) ? window.sim.pet.nome : 'Pet';
    const n = document.getElementById('chatPetName'); if (n) n.textContent = name;
    this.updateBrainBadge();
    this._syncTtsToggle();
    const simple = this.isSimpleMode();
    const inputArea = document.getElementById('petChatInputArea');
    if (inputArea) inputArea.hidden = simple;
    if (window.sim && typeof window.sim.atualizarHumor === 'function') window.sim.atualizarHumor();
    setTimeout(() => {
      const target = simple ? (document.querySelector('#petChatSugestoes .chip') || document.getElementById('chatClose')) : (document.getElementById('petChatInput') || document.getElementById('chatClose'));
      if (target) { try { target.focus(); } catch (e) {} }
    }, 100);
  },
  closeChat() {
    const o = document.getElementById('chatOverlay');
    if (!o || o.hidden) return;
    o.hidden = true;
    this._syncBodyLock();
    const rf = this._chatReturnFocus;
    this._chatReturnFocus = null;
    if (rf && document.contains(rf) && typeof rf.focus === 'function') { try { rf.focus(); } catch (e) {} }
    if (typeof ui !== 'undefined' && ui.limparNotificacao) ui.limparNotificacao();
    if (window.sim && typeof window.sim.atualizarHumor === 'function') window.sim.atualizarHumor();
  },
  _syncTtsToggle() {
    const btn = document.getElementById('chatTtsToggle');
    if (!btn) return;
    const on = !!(this.game && this.game.settings && this.game.settings.tts);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.classList.toggle('active', on);
  },
  updateBrainBadge(source) {
    const badge = document.getElementById('brainBadge');
    if (!badge) return;
    const simple = this.isSimpleMode();
    const st = (!simple && typeof LLM !== 'undefined') ? LLM.status() : {mode:'local'};
    const ai = st.mode === 'ai';
    let label = ai ? ((typeof t==='function'?t('brain.ai'):'IA') + (source==='local' ? '·fallback' : '')) : (typeof t==='function'?t('brain.local'):'local');
    if (st.reason === 'endpoint_confirmation') {
      label += '·' + (typeof t==='function'?t('brain.reconfigure'):'reconfigurar endpoint');
      badge.title = typeof t==='function'?t('settings.ai.reconfigure'):'Endpoint de IA por confirmar ou inválido: volta a guardar as definições de IA com um endereço HTTPS (ou localhost/127.0.0.1); até lá o pet usa a mente local.';
    } else badge.title = '';
    badge.textContent = label;
    badge.classList.toggle('ai', ai && source !== 'local');
  },

  /* ---------- Seleção de espécie ---------- */
  setupSelecaoEspecie() {
    const container = document.getElementById('especieGrid');
    if (!container) return;
    container.innerHTML = '';
    for (const [id] of Object.entries(ESPECIES)) {
      const esp = getEspecie(id);
      const selecionado = id === this.especieSelecionada;
      const card = document.createElement('div');
      card.className = 'especie-card' + (selecionado ? ' selecionado' : '') + (esp.custom ? ' custom' : '');
      card.style.borderColor = selecionado ? esp.cor : '#333';
      card.style.setProperty('--esp-cor', esp.cor);
      card.dataset.especie = id;

      const emoji = document.createElement('div');
      emoji.className = 'especie-emoji';
      emoji.style.color = esp.cor;
      const fallbackPreview = () => {
        const previewSvg = (typeof PetView !== 'undefined' && PetView.buildPreview) ? PetView.buildPreview(id) : null;
        if (previewSvg) {
          const preview = document.createElement('div');
          preview.className = 'especie-preview';
          preview.appendChild(previewSvg);
          emoji.appendChild(preview);
        } else {
          const icones = { tamagotchi: '👾', dragao: '🐲', robo: '🤖', gato: '🐱' };
          const icone = document.createElement('span');
          icone.className = 'especie-icone';
          icone.textContent = icones[id] || getEmoji(id, 'neutro');
          emoji.appendChild(icone);
        }
      };
      if (esp.custom && esp.imagem) {
        const img = document.createElement('img');
        img.className = 'especie-img';
        img.src = esp.imagem;
        img.alt = esp.nome;
        img.loading = 'lazy';
        img.onerror = () => {
          img.remove();
          emoji.textContent = getEmoji(id, 'neutro');
        };
        emoji.appendChild(img);
      } else if (!esp.custom) {
        const img = document.createElement('img');
        img.className = 'especie-img';
        img.src = `assets/images/pets/${id}/bebe-neutro.webp`;
        img.alt = typeof t==='function' ? t('home.speciesAlt', { name: esp.nome }) : (esp.nome + ' bebê');
        img.loading = 'lazy';
        img.width = 120; img.height = 120;
        img.onerror = () => { img.remove(); fallbackPreview(); };
        emoji.appendChild(img);
      } else {
        fallbackPreview();
      }

      const nome = document.createElement('div');
      nome.className = 'especie-nome';
      nome.style.color = esp.cor;
      nome.textContent = esp.nome;

      const desc = document.createElement('div');
      desc.className = 'especie-desc';
      desc.textContent = esp.desc;

      const perso = document.createElement('div');
      perso.className = 'especie-perso';
      const persoLabel = (typeof t === 'function') ? t('home.persoLabel') : 'Personalidade: ';
      perso.textContent = persoLabel + esp.personalidade;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn escolher-btn' + (selecionado ? ' green' : '');
      btn.textContent = selecionado ? (typeof t==='function'?t('common.selected'):'✔ Selecionado') : (typeof t==='function'?t('common.select',{name:esp.nome}):('Escolher ' + esp.nome));
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.escolherEspecie(id);
      });
      card.addEventListener('click', () => this.escolherEspecie(id));

      card.append(emoji, nome, desc, perso, btn);

      if (esp.custom) {
        const badge = document.createElement('div');
        badge.className = 'especie-badge';
        badge.textContent = typeof t==='function'?t('common.yourPet'):'SEU PET';
        card.appendChild(badge);

        const remover = document.createElement('button');
        remover.type = 'button';
        remover.className = 'especie-remover';
        remover.title = typeof t==='function'?t('common.remove'):'Remover';
        remover.setAttribute('aria-label', (typeof t==='function'?t('common.remove'):'Remover') + ' ' + esp.nome);
        remover.textContent = '✕';
        remover.addEventListener('click', (e) => {
          e.stopPropagation();
          this.removerPetCustom(id);
        });
        card.appendChild(remover);
      }

      container.appendChild(card);
    }
  },

  async escolherEspecie(id) {
    if (!ESPECIES[id]) return;
    if (id === this.especieSelecionada) {
      const nomeAtual = getEspecie(id).nome;
      ui.mostrarNotificacao(typeof t === 'function' ? t('msg.alreadySelected', { name: nomeAtual }) : (nomeAtual + ' já está selecionado.'));
      if (document.getElementById('simulador').classList.contains('active') && !window.sim) {
        this.iniciarSimulador(id);
      }
      return;
    }
    const petAtual = window.sim ? window.sim.pet : (this.dados.pet ? Pet.fromJSON(this.dados.pet) : null);
    if (petAtual && petAtual.vivo) {
      const nomeNovo = getEspecie(id).nome;
      const ok = await this.confirmar(
        typeof t === 'function' ? t('home.changeTitle') : 'Trocar de pet?',
        typeof t === 'function' ? t('home.changeConfirm', { name: nomeNovo }) : `Trocar para ${nomeNovo} vai começar um novo pet e perder o progresso atual. Continuar?`,
        typeof t === 'function' ? t('home.changeOk') : 'Trocar de pet'
      );
      if (!ok) return;
    }
    if (window.sim) {
      window.sim.parar();
      window.sim = null;
      this.sim = null;
    }
    this.especieSelecionada = id;
    this.dados.especieSelecionada = id;
    this.dados.pet = null;
    this.dados.mente = null;
    this.dados.salvoEm = null;
    this.persistir();
    this.setupSelecaoEspecie();
    const nomeSel = getEspecie(id).nome;
    ui.mostrarNotificacao(typeof t === 'function' ? t('msg.speciesSelected', { name: nomeSel }) : ('Espécie selecionada: ' + nomeSel), 'sucesso');
    this.show('simulador');
    if (!window.sim || window.sim.especieId !== id) this.iniciarSimulador(id);
  },

  /* ---------- Gerador de pet personalizado ---------- */
  setupGeradorPet() {
    const btnGerar = document.getElementById('btnGerarPet');
    const btnVariar = document.getElementById('btnVariarPet');
    const btnUsar = document.getElementById('btnUsarPet');
    const inputDesc = document.getElementById('customPetDesc');
    if (!btnGerar || !inputDesc) return;

    btnGerar.addEventListener('click', () => this.gerarImagemPet(false));
    if (btnVariar) btnVariar.addEventListener('click', () => this.gerarImagemPet(true));
    if (btnUsar) btnUsar.addEventListener('click', () => this.usarPetGerado());
    inputDesc.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        this.gerarImagemPet(false);
      }
    });
    this.atualizarCooldownPet();
  },

  async gerarImagemPet(variar = false) {
    if (this._gerandoPet) return;
    const inputDesc = document.getElementById('customPetDesc');
    const inputNome = document.getElementById('customPetNome');
    const selectEstilo = document.getElementById('customPetEstilo');
    const inputCor = document.getElementById('customPetCor');
    const img = document.getElementById('customPetImg');
    const placeholder = document.getElementById('customPetPlaceholder');
    const loading = document.getElementById('customPetLoading');
    const actions = document.getElementById('customPetActions');
    const status = document.getElementById('customPetStatus');
    if (!inputDesc || !img || !status) return;

    const descricao = inputDesc.value.trim();
    if (!descricao) {
      status.textContent = typeof t==='function'?t('msg.genNeedDesc'):'Descreva o pet antes de gerar.';
      inputDesc.focus();
      return;
    }

    const restante = Math.ceil((this._cooldownAte - Date.now()) / 1000);
    if (restante > 0) {
      status.textContent = typeof t==='function'?t('msg.genCooldown',{s:restante}):`Aguarde ${restante}s para gerar outra imagem.`;
      return;
    }

    const estilo = selectEstilo ? selectEstilo.value : 'cyberpunk';
    const cor = inputCor ? inputCor.value : '#ff00ff';
    const prompt = montarPromptPet(descricao, estilo, cor);
    const seed = Math.floor(Math.random() * 1000000000);

    // Bug 14: consentimento antes da geração
    const canNano = typeof LLM !== 'undefined' && LLM.config && LLM.config.key && (LLM.config.provider === 'gemini');
    let consentimentoOk = false;
    if (canNano) {
      consentimentoOk = await this.confirmar(
        typeof t === 'function' ? t('menu.privacy') : 'Privacidade',
        typeof t==='function'?t('msg.consentGemini'):'Privacidade: para gerar a imagem, a descrição que escreveu será enviada ao Google (Gemini/Nano Banana), usando a tua chave. Não incluas dados pessoais na descrição. Continuar?',
        typeof t=== 'function' ? t('common.continue') : 'Continuar'
      );
    } else {
      consentimentoOk = await this.confirmar(
        typeof t === 'function' ? t('menu.privacy') : 'Privacidade',
        typeof t==='function'?t('msg.consentPollinations'):'Privacidade: para gerar a imagem, a descrição que escreveu será enviada ao serviço externo Pollinations (image.pollinations.ai). Não inclua dados pessoais na descrição. Continuar?',
        typeof t=== 'function' ? t('common.continue') : 'Continuar'
      );
    }
    if (!consentimentoOk) return;

    this._gerandoPet = true;
    this._petGerado = null;
    if (actions) actions.hidden = true;
    if (placeholder) placeholder.hidden = true;
    if (loading) loading.hidden = false;
    img.hidden = true;
    status.className = 'custom-pet-status';
    status.textContent = variar ? (typeof t==='function'?t('msg.genVarying'):'Variando a imagem...') : (typeof t==='function'?t('msg.genBusy'):'Gerando imagem...');
    this.iniciarCooldownPet();

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeout = controller ? setTimeout(() => controller.abort(), 120000) : null;

    try {
      let blob = null;
      let finalUrl = '';
      // Serviços externos de imagem exigem consentimento na 1.ª vez; o
      // consentimento só é gravado depois de a geração ter sucesso.
      const pedirConsentimento = async (chave, texto) => {
        try { if (localStorage.getItem(chave) === '1') return true; } catch (e) {}
        return await this.confirmar(
          typeof t === 'function' ? t('menu.privacy') : 'Privacidade',
          texto,
          typeof t === 'function' ? t('common.continue') : 'Continuar'
        );
      };
      const gravarConsentimento = (chave) => { try { localStorage.setItem(chave, '1'); } catch (e) {} };
      // Prefer Nano Banana (Gemini image generation) when Gemini key is configured
      const canNano = typeof LLM !== 'undefined' && LLM.config && LLM.config.key && (LLM.config.provider === 'gemini');
      if (canNano) {
        const ok = await pedirConsentimento('cp2:gemini-image-consent.v1',
          typeof t==='function'?t('msg.consentGemini'):'Privacidade: para gerar a imagem, a descrição que escreveu será enviada ao Google (Gemini/Nano Banana), usando a tua chave. Não incluas dados pessoais na descrição. Continuar?');
        if (!ok) throw new Error(typeof t==='function'?t('msg.genCancelled'):'Geração cancelada: a descrição não foi enviada.');
        status.textContent = (typeof t==='function'?t('msg.genNano'):'Gerando com Nano Banana (Gemini)...');
        blob = await this.gerarImagemNanoBanana(prompt, controller ? controller.signal : undefined);
        if (blob) gravarConsentimento('cp2:gemini-image-consent.v1');
      }
      // Fallback to Pollinations (serviço externo: exige consentimento na 1.ª vez)
      if (!blob) {
        const ok = await pedirConsentimento('cp2:pollinations-consent.v1',
          typeof t==='function'?t('msg.consentPollinations'):'Privacidade: para gerar a imagem, a descrição que escreveu será enviada ao serviço externo Pollinations (image.pollinations.ai). Não inclua dados pessoais na descrição. Continuar?');
        if (!ok) throw new Error(typeof t==='function'?t('msg.genCancelled'):'Geração cancelada: a descrição não foi enviada.');
        const url = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(prompt) +
          `?width=512&height=512&nologo=true&safe=true&seed=${seed}`;
        const resposta = await fetch(url, { signal: controller ? controller.signal : undefined, cache: 'no-store', referrerPolicy: 'no-referrer' });
        if (!resposta.ok) {
          if (resposta.status === 429 || resposta.status === 402) {
            throw new Error(typeof t==='function'?t('msg.genLimit'):'O serviço gratuito limita 1 imagem a cada 45 segundos. Tente de novo em instantes.');
          }
          throw new Error(typeof t==='function'?t('msg.genHttp',{status:resposta.status}):`Não consegui gerar a imagem agora (HTTP ${resposta.status}).`);
        }
        blob = await resposta.blob();
        if (!blob.type || !blob.type.startsWith('image/')) {
          throw new Error(typeof t==='function'?t('msg.genUnexpected'):'O serviço devolveu uma resposta inesperada. Tente novamente.');
        }
        gravarConsentimento('cp2:pollinations-consent.v1');
        finalUrl = url;
      }

      if (this._previewUrl) URL.revokeObjectURL(this._previewUrl);
      this._previewUrl = URL.createObjectURL(blob);
      // Recorta o fundo sólido: sticker transparente salvo como dataURL.
      const fundo = corFundoPet(cor);
      const recortada = await removerFundoImagem(blob, fundo.hex);
      // Sem recorte e sem URL persistente (Nano Banana): guarda o original
      // como dataURL reduzida, senão o blob: URL morre no reload.
      const originalDataUrl = (!recortada && !finalUrl) ? await imagemParaDataURL(blob) : null;
      img.src = recortada || this._previewUrl;
      img.hidden = false;
      if (typeof img.decode === 'function') await img.decode().catch(() => {});
      if (placeholder) placeholder.hidden = true;
      if (actions) actions.hidden = false;
      this._petGerado = {
        imagem: recortada || finalUrl || originalDataUrl || this._previewUrl,
        imagemOriginal: finalUrl || originalDataUrl || this._previewUrl,
        fundoRemovido: !!recortada,
        prompt, seed, estilo, cor, descricao
      };
      // Prévia antes/depois acessível: clique, Enter ou Espaço alterna
      // original <-> recortada, com aria-label localizado.
      if (recortada) {
        let mostrandoOriginal = false;
        const alternar = () => {
          mostrandoOriginal = !mostrandoOriginal;
          img.src = mostrandoOriginal ? this._previewUrl : recortada;
          const rotulo = typeof t==='function' ? t(mostrandoOriginal ? 'msg.viewCut' : 'msg.viewOriginal') : 'Toque para ver o original';
          img.title = rotulo;
          img.setAttribute('aria-label', rotulo);
          img.setAttribute('aria-pressed', String(mostrandoOriginal));
        };
        img.tabIndex = 0;
        img.setAttribute('role', 'button');
        img.setAttribute('aria-pressed', 'false');
        const rotuloInicial = typeof t==='function' ? t('msg.viewOriginal') : 'Toque para ver o original';
        img.title = rotuloInicial;
        img.setAttribute('aria-label', rotuloInicial);
        img.onclick = alternar;
        img.onkeydown = (ev) => {
          if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar') { ev.preventDefault(); alternar(); }
        };
      } else {
        img.title = '';
        img.onclick = null;
        img.onkeydown = null;
        img.removeAttribute('tabindex');
        img.removeAttribute('role');
        img.removeAttribute('aria-label');
        img.removeAttribute('aria-pressed');
      }
      status.textContent = recortada
        ? (typeof t==='function'?t('msg.genDoneCut'):'Imagem gerada e fundo removido! Toque nela para ver o original.')
        : (typeof t==='function'?t('msg.genDone'):'Imagem gerada!');
      status.className = 'custom-pet-status ok';
      if (inputNome && !inputNome.value.trim()) {
        const sugestao = descricao.split(/[,.;]/)[0].trim().split(/\s+/).slice(0, 2).join(' ');
        inputNome.placeholder = sugestao ? `Ex.: ${sugestao}` : 'Ex.: Neon, Pixel, Luna';
      }
    } catch (erro) {
      const mensagem = erro && erro.name === 'AbortError'
        ? (typeof t==='function'?t('msg.genSlow'):'A geração demorou demais. Tente novamente.')
        : (erro && erro.message ? erro.message : (typeof t==='function'?t('msg.genFail'):'Falha ao gerar a imagem.'));
      status.textContent = mensagem;
      status.className = 'custom-pet-status error';
      if (placeholder) placeholder.hidden = false;
      if (actions) actions.hidden = true;
      if (!/429|45 segundos|limita/i.test(mensagem)) {
        this._cooldownAte = 0;
        this.atualizarCooldownPet();
      }
    } finally {
      if (timeout) clearTimeout(timeout);
      this._gerandoPet = false;
      if (loading) loading.hidden = true;
      this.atualizarCooldownPet();
    }
  },

  async gerarImagemNanoBanana(prompt, signal) {
    if (typeof LLM === 'undefined' || !LLM.config || !LLM.config.key) return null;
    const key = LLM.config.key;
    // Nano Banana / Gemini image generation models to try
    const models = ['gemini-3.1-flash-image', 'gemini-3.1-flash-lite-image'];
    let lastErr = null;
    for (const model of models) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
        const body = {
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseModalities: ['TEXT', 'IMAGE'] }
        };
        const res = await fetch(url, { method:'POST', headers:{'Content-Type':'application/json', 'x-goog-api-key': key}, body: JSON.stringify(body), signal });
        if (!res.ok) {
          const txt = await res.text().catch(()=> '');
          lastErr = new Error(`Gemini image ${res.status}: ${txt.slice(0,120)}`);
          continue;
        }
        const data = await res.json();
        const parts = data?.candidates?.[0]?.content?.parts || [];
        const imgPart = parts.find(p => p.inlineData && p.inlineData.data);
        if (!imgPart) { lastErr = new Error('No image in response'); continue; }
        const mime = imgPart.inlineData.mimeType || 'image/png';
        const b64 = imgPart.inlineData.data;
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
        return new Blob([bytes], {type: mime});
      } catch (e) {
        lastErr = e;
      }
    }
    if (lastErr) console.warn('Nano Banana falhou:', lastErr);
    return null;
  },

  iniciarCooldownPet() {
    this._cooldownAte = Date.now() + CUSTOM_COOLDOWN_MS;
    if (this._cooldownTimer) clearInterval(this._cooldownTimer);
    this.atualizarCooldownPet();
    this._cooldownTimer = setInterval(() => {
      this.atualizarCooldownPet();
      if (Date.now() >= this._cooldownAte) {
        clearInterval(this._cooldownTimer);
        this._cooldownTimer = null;
      }
    }, 1000);
  },

  atualizarCooldownPet() {
    const btnGerar = document.getElementById('btnGerarPet');
    const btnVariar = document.getElementById('btnVariarPet');
    const hint = document.getElementById('customPetHint');
    const restante = Math.max(0, Math.ceil((this._cooldownAte - Date.now()) / 1000));
    const ocupado = this._gerandoPet || restante > 0;
    if (btnGerar) btnGerar.disabled = ocupado;
    if (btnVariar) btnVariar.disabled = ocupado;
    if (!hint) return;
    if (this._gerandoPet) {
      hint.textContent = typeof t==='function'?t('msg.genBusy'):'Gerando imagem...';
    } else if (restante > 0) {
      hint.textContent = typeof t==='function'?t('msg.genCooldown',{s:restante}):`Aguarde ${restante}s.`;
    } else {
      hint.textContent = typeof t==='function'?t('custom.hintIdle'):'Grátis, sem cadastro.';
    }
  },

  usarPetGerado() {
    const status = document.getElementById('customPetStatus');
    if (!this._petGerado) {
      if (status) status.textContent = typeof t==='function'?t('msg.genNeedFirst'):'Gere uma imagem primeiro.';
      return;
    }
    const inputNome = document.getElementById('customPetNome');
    const inputDesc = document.getElementById('customPetDesc');
    const inputCor = document.getElementById('customPetCor');
    const nome = ((inputNome && inputNome.value) || '').trim().slice(0, 24) || 'Meu Pet';
    const descricao = ((inputDesc && inputDesc.value) || '').trim().slice(0, 180) || 'Pet personalizado criado por você.';
    const cor = (inputCor && inputCor.value) || this._petGerado.cor || '#ff00ff';
    const id = 'custom_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const esp = {
      id,
      nome,
      nomePet: nome,
      cor,
      corSec: cor,
      desc: descricao,
      personalidade: ((typeof I18N!=='undefined' && I18N.lang==='en') ? 'unique, created by you: ' : (typeof I18N!=='undefined' && I18N.lang==='es-ES') ? 'único, creado por ti: ' : (typeof I18N!=='undefined' && I18N.lang==='fil') ? 'kakaiba, ginawa mo: ' : 'único, criado por você: ') + descricao.slice(0, 80),
      tracos: { fome: 1, felicidade: 1, energia: 1, higiene: 1, brincar: 1.1, dormir: 1 },
      imagem: this._petGerado.imagem,
      fundoRemovido: !!this._petGerado.fundoRemovido,
      prompt: this._petGerado.prompt,
      criadoEm: Date.now()
    };

    registrarEspecieCustom(esp);
    this.customPets.push(esp);
    if (this.customPets.length > CUSTOM_MAX) {
      const excedentes = this.customPets.splice(0, this.customPets.length - CUSTOM_MAX);
      excedentes.forEach(item => {
        if (item.id !== id) delete ESPECIES[item.id];
      });
    }
    this.persistirPetsCustom();
    this.setupSelecaoEspecie();

    // Se o usuário já tem um pet vivo, escolherEspecie pede confirmação.
    this.escolherEspecie(id);
    const criado = this.especieSelecionada === id;
    if (criado) {
      this.show('simulador');
      ui.mostrarNotificacao(typeof t==='function'?t('msg.created',{name:nome}):`Pet "${nome}" criado! 🎉`, 'sucesso');
    } else {
      ui.mostrarNotificacao(typeof t==='function'?t('msg.savedGallery',{name:nome}):`Pet "${nome}" salvo na galeria.`, 'sucesso');
    }

    this._petGerado = null;
    const actions = document.getElementById('customPetActions');
    if (actions) actions.hidden = true;
    if (status) status.textContent = typeof t==='function'?t('msg.createdGallery'):'Pet criado!';
  },

  async removerPetCustom(id) {
    const esp = ESPECIES[id];
    if (!esp || !esp.custom) return;
    const ok = await this.confirmar(
      typeof t === 'function' ? t('home.removeTitle') : 'Remover pet?',
      typeof t === 'function' ? t('msg.removeConfirm', { name: esp.nome }) : `Remover o pet "${esp.nome}"?`,
      typeof t === 'function' ? t('home.removeOk') : 'Remover'
    );
    if (!ok) return;

    if (window.sim && window.sim.especieId === id) {
      window.sim.parar();
      window.sim = null;
      this.sim = null;
    }
    if (this.dados.pet && this.dados.pet.especie === id) {
      this.dados.pet = null;
      this.dados.mente = null;
      this.dados.salvoEm = null;
    }
    delete ESPECIES[id];
    this.customPets = this.customPets.filter(item => item.id !== id);
    this.persistirPetsCustom();
    if (this.especieSelecionada === id) {
      this.especieSelecionada = 'tamagotchi';
      this.dados.especieSelecionada = 'tamagotchi';
    }
    this.persistir();
    this.setupSelecaoEspecie();
    ui.mostrarNotificacao(typeof t==='function'?t('msg.removed'):'Pet removido.', 'info');
    if (document.getElementById('simulador').classList.contains('active')) {
      this.iniciarSimulador(this.especieSelecionada);
    }
  },

  iniciarSimulador(especieId) {
    if (window.sim) window.sim.parar();
    const salvo = this.dados.pet;
    const opcoes = {
      aoMudar: (estado) => this.salvarSimulador(estado)
    };
    if (salvo && salvo.especie === especieId) {
      opcoes.estadoSalvo = salvo;
      opcoes.memoriaSalva = this.dados.mente || {};
      opcoes.salvoEm = this.dados.salvoEm || Date.now();
    }
    window.sim = new Simulator(especieId, opcoes);
    this.sim = window.sim;
    // Update topbar pet avatar
    try {
      const img = document.getElementById('topbarPetImg');
      if (img && window.sim && window.sim.pet) {
        const esp = window.sim.pet.especie || 'tamagotchi';
        const def = (typeof ESPECIES !== 'undefined') ? ESPECIES[esp] : null;
        if (def && def.custom && def.imagem) {
          img.src = def.imagem;
        } else {
          const fase = window.sim.pet.getFase ? window.sim.pet.getFase() : 'Bebê';
          const faseFile = ({'Bebê':'bebe','Criança':'jovem','Jovem':'jovem','Adulto':'adulto','Lendário':'lendario','Lembrança':'adulto'})[fase] || 'bebe';
          const sprite = (faseFile === 'bebe') ? 'bebe-neutro.webp' : `${faseFile}.webp`;
          img.src = `assets/images/pets/${esp}/${sprite}`;
        }
        // Alt acompanha o pet ativo (nome próprio), não o preview do criador.
        img.alt = window.sim.pet.nome || (def && def.nome) || '';
      }
    } catch(e) {}
    this.syncPetMotionClass();
    this.renderPetSuggestions();
  },

  renderPetSuggestions() {
    const chips = Array.from(document.querySelectorAll('[data-pet-sugestao]'));
    if (!chips.length) return;
    if (!this._defaultPetSuggestions) {
      this._defaultPetSuggestions = chips.map(chip => ({
        label: chip.textContent,
        msg: chip.dataset.petSugestao || chip.textContent,
        i18n: chip.getAttribute('data-i18n') || '',
        display: chip.style.display || ''
      }));
    }
    const especie = (window.sim && window.sim.especieId) || this.especieSelecionada || 'tamagotchi';
    const tr = (k, fb) => (typeof t === 'function' ? t(k, fb) : fb);
    if (especie === 'alien') {
      const alien = [
        { key:'sim.chat.suggestion.alien.planet', fb:'Me conta do seu planeta' },
        { key:'sim.chat.suggestion.alien.joke', fb:'Me faz rir' },
        { key:'sim.chat.suggestion.alien.ok', fb:'Você está bem?' },
        { key:'sim.chat.suggestion.alien.night', fb:'Boa noite' },
        null
      ];
      chips.forEach((chip, i) => {
        const def = alien[i];
        if (!def) { chip.style.display = 'none'; return; }
        chip.style.display = '';
        const label = tr(def.key, def.fb);
        chip.textContent = label;
        chip.dataset.petSugestao = label;
        chip.removeAttribute('data-i18n');
      });
    } else {
      chips.forEach((chip, i) => {
        const def = this._defaultPetSuggestions[i];
        if (!def) return;
        chip.style.display = def.display;
        if (def.i18n) {
          chip.setAttribute('data-i18n', def.i18n);
          chip.textContent = tr(def.i18n, def.label);
        } else {
          chip.removeAttribute('data-i18n');
          chip.textContent = def.label;
        }
        chip.dataset.petSugestao = def.msg;
      });
    }
  },

  /* Trava contra clique duplo no Remédio: dois cliques rápidos aplicavam duas doses. */
  executarRemedio() {
    const agora = Date.now();
    if (this._ultimoRemedioEm && agora - this._ultimoRemedioEm < 600) return;
    this._ultimoRemedioEm = agora;
    if (window.sim) window.sim.acao('remedio');
  },

  /* ---------- Simulador (botões e chat do pet) ---------- */
  setupSimulador() {
    document.querySelectorAll('.pet-btn[data-acao], .dock-btn[data-acao], #btnRemedio[data-acao]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.dataset.acao === 'remedio') { this.executarRemedio(); return; }
        if (window.sim) window.sim.acao(btn.dataset.acao);
      });
    });

    const input = document.getElementById('petChatInput');
    const btnEnviar = document.getElementById('petChatEnviar');
    const enviar = (textoForcado) => {
      if (!window.sim) return;
      const texto = (typeof textoForcado === 'string' ? textoForcado : (input ? input.value : '')).trim();
      if (!texto) return;
      if (input && typeof textoForcado !== 'string') input.value = '';
      window.sim.conversar(texto);
      if (input && !input.disabled) input.focus();
    };
    if (btnEnviar) btnEnviar.addEventListener('click', () => enviar());
    if (input) {
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          enviar();
        }
      });
    }
    document.querySelectorAll('[data-pet-sugestao]').forEach(chip => {
      chip.addEventListener('click', () => enviar(chip.dataset.petSugestao));
    });
  },

  setupAtalhos() {
    const acoes = ['comer', 'brincar', 'dormir', 'limpar', 'carinho', 'remedio'];
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const alvo = e.target || {};
      const tag = (alvo.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || alvo.isContentEditable) return;
      const sec = document.getElementById('simulador');
      if (!sec || !sec.classList.contains('active')) return;
      if (document.querySelector('.modal-overlay:not([hidden]), .drawer-overlay:not([hidden])')) return;
      const idx = parseInt(e.key, 10) - 1;
      if (idx >= 0 && idx < acoes.length && window.sim) {
        e.preventDefault();
        window.sim.acao(acoes[idx]);
      }
    });
  },

  /* ---------- Editor de código ---------- */
  setupEditor() {
    const codeInput = document.getElementById('codeInput');
    const btnUpload = document.getElementById('btnUpload');
    const btnLimpar = document.getElementById('btnLimpar');
    const btnExemplo = document.getElementById('btnExemplo');

    if (codeInput) {
      codeInput.addEventListener('input', () => {
        this.atualizarEstatisticasCodigo();
        clearTimeout(this._timerCodigo);
        this._timerCodigo = setTimeout(() => {
          this.dados.codigo = codeInput.value;
          this.persistir();
        }, 300);
      });
      codeInput.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') {
          e.preventDefault();
          const inicio = codeInput.selectionStart;
          const fim = codeInput.selectionEnd;
          codeInput.value = codeInput.value.slice(0, inicio) + '  ' + codeInput.value.slice(fim);
          codeInput.selectionStart = codeInput.selectionEnd = inicio + 2;
          codeInput.dispatchEvent(new Event('input'));
        }
      });
    }
    if (btnUpload) btnUpload.addEventListener('click', () => this.upload());
    if (btnLimpar) btnLimpar.addEventListener('click', () => this.limparCodigo());
    if (btnExemplo) btnExemplo.addEventListener('click', () => this.restaurarExemplo());
  },

  atualizarEstatisticasCodigo() {
    const codeInput = document.getElementById('codeInput');
    const stats = document.getElementById('codeStats');
    if (!codeInput || !stats) return;
    const texto = codeInput.value;
    const linhas = texto ? texto.split('\n').length : 0;
    stats.textContent = `${linhas} linha${linhas === 1 ? '' : 's'} • ${texto.length} caractere${texto.length === 1 ? '' : 's'}`;
  },

  async esperar(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  },

  validarCodigo(codigo) {
    const erros = [];
    const avisos = [];
    if (!codigo || !codigo.trim()) {
      erros.push('O editor está vazio. Escreva algum código antes do upload.');
      return { erros, avisos };
    }

    const pilha = [];
    let linha = 1;
    let i = 0;
    let modo = 'codigo'; // codigo | linha | bloco | aspas1 | aspas2
    while (i < codigo.length) {
      const c = codigo[i];
      const prox = codigo[i + 1];
      if (c === '\n') {
        linha++;
        if (modo === 'linha') modo = 'codigo';
        i++;
        continue;
      }
      if (modo === 'linha') { i++; continue; }
      if (modo === 'bloco') {
        if (c === '*' && prox === '/') { modo = 'codigo'; i += 2; continue; }
        i++;
        continue;
      }
      if (modo === 'aspas1' || modo === 'aspas2') {
        if (c === '\\') { i += 2; continue; }
        if ((modo === 'aspas1' && c === "'") || (modo === 'aspas2' && c === '"')) modo = 'codigo';
        i++;
        continue;
      }
      if (c === '/' && prox === '/') { modo = 'linha'; i += 2; continue; }
      if (c === '/' && prox === '*') { modo = 'bloco'; i += 2; continue; }
      if (c === "'") { modo = 'aspas1'; i++; continue; }
      if (c === '"') { modo = 'aspas2'; i++; continue; }
      if (c === '{' || c === '(' || c === '[') {
        pilha.push({ c, linha });
      } else if (c === '}' || c === ')' || c === ']') {
        const par = { '}': '{', ')': '(', ']': '[' }[c];
        const topo = pilha.pop();
        if (!topo) erros.push(`Linha ${linha}: '${c}' fechado sem abertura correspondente.`);
        else if (topo.c !== par) erros.push(`Linha ${linha}: '${c}' não corresponde a '${topo.c}' aberto na linha ${topo.linha}.`);
      }
      i++;
    }
    if (modo === 'bloco') erros.push('Comentário /* ... */ não foi fechado.');
    if (modo === 'aspas1' || modo === 'aspas2') erros.push('Há uma string sem aspas de fechamento.');
    pilha.forEach(item => erros.push(`Linha ${item.linha}: '${item.c}' aberto não foi fechado.`));

    if (!/\bvoid\s+setup\s*\(/.test(codigo)) avisos.push('Função setup() não encontrada — o Arduino chama setup() uma vez ao ligar.');
    if (!/\bvoid\s+loop\s*\(/.test(codigo)) avisos.push('Função loop() não encontrada — o Arduino repete loop() continuamente.');
    if (!/#\s*include\s*[<"]/.test(codigo)) avisos.push('Nenhum #include encontrado. Você vai precisar das bibliotecas do display?');
    return { erros, avisos };
  },

  async upload() {
    if (this.compilando) return;
    const codeInput = document.getElementById('codeInput');
    const out = document.getElementById('codeOutput');
    const btn = document.getElementById('btnUpload');
    if (!codeInput || !out) return;

    const codigo = codeInput.value;
    const { erros, avisos } = this.validarCodigo(codigo);

    const montarBloco = (titulo, cor, itens) => {
      const bloco = document.createElement('div');
      bloco.className = 'code-msg-bloco';
      const h = document.createElement('div');
      h.style.color = cor;
      h.textContent = titulo;
      bloco.appendChild(h);
      itens.forEach(item => {
        const l = document.createElement('div');
        l.style.color = cor;
        l.textContent = '• ' + item;
        bloco.appendChild(l);
      });
      return bloco;
    };

    if (erros.length) {
      out.textContent = '';
      out.appendChild(montarBloco((typeof I18N!=='undefined' && I18N.lang==='en') ? '✖ Compilation error:' : (typeof I18N!=='undefined' && I18N.lang==='es-ES') ? '✖ Error de compilación:' : (typeof I18N!=='undefined' && I18N.lang==='fil') ? '✖ Error sa pag-compile:' : '✖ Erro de compilação:', '#ff0044', erros));
      ui.logTerminal(((typeof I18N!=='undefined' && I18N.lang==='en') ? 'Compilation error: ' : (typeof I18N!=='undefined' && I18N.lang==='es-ES') ? 'Error de compilación: ' : (typeof I18N!=='undefined' && I18N.lang==='fil') ? 'Error sa pag-compile: ' : 'Erro de compilação: ') + erros[0], 'erro');
      ui.mostrarNotificacao((typeof I18N!=='undefined' && I18N.lang==='en') ? 'Compilation error. Check the output panel.' : (typeof I18N!=='undefined' && I18N.lang==='es-ES') ? 'Error de compilación. Revisa el panel de salida.' : (typeof I18N!=='undefined' && I18N.lang==='fil') ? 'May error sa pag-compile. Tingnan ang output panel.' : 'Erro de compilação. Confira o painel de saída.', 'erro');
      return;
    }

    this.compilando = true;
    if (btn) btn.disabled = true;
    out.textContent = '';
    const escrever = (texto, cor = '#0aff0a') => {
      const div = document.createElement('div');
      div.style.color = cor;
      div.textContent = texto;
      out.appendChild(div);
      out.scrollTop = out.scrollHeight;
    };

    try {
      escrever((typeof I18N!=='undefined' && I18N.lang==='en') ? '> Compiling code...' : (typeof I18N!=='undefined' && I18N.lang==='es-ES') ? '> Compilando código...' : (typeof I18N!=='undefined' && I18N.lang==='fil') ? '> Kino-compile ang code...' : '> Compilando código...', '#00f3ff');
      ui.logTerminal((typeof I18N!=='undefined' && I18N.lang==='en') ? 'Compiling code...' : (typeof I18N!=='undefined' && I18N.lang==='es-ES') ? 'Compilando código...' : (typeof I18N!=='undefined' && I18N.lang==='fil') ? 'Kino-compile ang code...' : 'Compilando código...');
      await this.esperar(700);
      if (avisos.length) out.appendChild(montarBloco((typeof I18N!=='undefined' && I18N.lang==='en') ? '⚠ Compiler warnings:' : (typeof I18N!=='undefined' && I18N.lang==='es-ES') ? '⚠ Avisos del compilador:' : (typeof I18N!=='undefined' && I18N.lang==='fil') ? '⚠ Mga babala ng compiler:' : '⚠ Avisos do compilador:', '#ffcc00', avisos));
      escrever((typeof I18N!=='undefined' && I18N.lang==='en') ? '✔ Compilation successful.' : (typeof I18N!=='undefined' && I18N.lang==='es-ES') ? '✔ Compilación completada con éxito.' : (typeof I18N!=='undefined' && I18N.lang==='fil') ? '✔ Matagumpay ang pag-compile.' : '✔ Compilação concluída com sucesso.', '#0aff0a');
      ui.logTerminal((typeof I18N!=='undefined' && I18N.lang==='en') ? 'Compilation successful.' : (typeof I18N!=='undefined' && I18N.lang==='es-ES') ? 'Compilación completada con éxito.' : (typeof I18N!=='undefined' && I18N.lang==='fil') ? 'Matagumpay ang pag-compile.' : 'Compilação concluída com sucesso.', 'ok');
      await this.esperar(600);
      escrever((typeof I18N!=='undefined' && I18N.lang==='en') ? '> Uploading to virtual keychain via OTA...' : (typeof I18N!=='undefined' && I18N.lang==='es-ES') ? '> Enviando al llavero virtual por OTA...' : (typeof I18N!=='undefined' && I18N.lang==='fil') ? '> Ina-upload sa virtual keychain via OTA...' : '> Enviando para chaveiro virtual via OTA...', '#00f3ff');
      ui.logTerminal((typeof I18N!=='undefined' && I18N.lang==='en') ? 'Uploading to virtual keychain via OTA...' : (typeof I18N!=='undefined' && I18N.lang==='es-ES') ? 'Enviando al llavero virtual por OTA...' : (typeof I18N!=='undefined' && I18N.lang==='fil') ? 'Ina-upload sa virtual keychain via OTA...' : 'Enviando para chaveiro virtual via OTA...');
      await this.esperar(800);
      escrever((typeof I18N!=='undefined' && I18N.lang==='en') ? '✔ Upload complete. Pet updated!' : (typeof I18N!=='undefined' && I18N.lang==='es-ES') ? '✔ Subida completada. ¡Mascota actualizada!' : (typeof I18N!=='undefined' && I18N.lang==='fil') ? '✔ Tapos na ang upload. Na-update ang pet!' : '✔ Upload concluído. Pet atualizado!', '#0aff0a');
      escrever((typeof I18N!=='undefined' && I18N.lang==='en') ? 'Your pet is now running the new behavior. Go to the SIMULATOR to interact.' : (typeof I18N!=='undefined' && I18N.lang==='es-ES') ? 'Tu mascota ahora ejecuta el nuevo comportamiento. Ve al SIMULADOR para interactuar.' : (typeof I18N!=='undefined' && I18N.lang==='fil') ? 'Tumatakbo na ang bagong ugali ng pet mo. Pumunta sa SIMULATOR para makipag-interact.' : 'O pet agora está rodando o novo comportamento. Vá para o SIMULADOR para interagir.', '#0aff0a');
      ui.logTerminal((typeof I18N!=='undefined' && I18N.lang==='en') ? 'Upload complete. Pet updated!' : (typeof I18N!=='undefined' && I18N.lang==='es-ES') ? 'Subida completada. ¡Mascota actualizada!' : (typeof I18N!=='undefined' && I18N.lang==='fil') ? 'Tapos na ang upload. Na-update ang pet!' : 'Upload concluído. Pet atualizado!', 'ok');
      ui.adicionarLogPet((typeof I18N!=='undefined' && I18N.lang==='en') ? 'New firmware installed! 🤖' : (typeof I18N!=='undefined' && I18N.lang==='es-ES') ? '¡Nuevo firmware instalado! 🤖' : (typeof I18N!=='undefined' && I18N.lang==='fil') ? 'Na-install ang bagong firmware! 🤖' : 'Novo firmware instalado! 🤖');
      ui.mostrarNotificacao((typeof I18N!=='undefined' && I18N.lang==='en') ? 'Code uploaded successfully!' : (typeof I18N!=='undefined' && I18N.lang==='es-ES') ? '¡Código enviado con éxito!' : (typeof I18N!=='undefined' && I18N.lang==='fil') ? 'Matagumpay na na-upload ang code!' : 'Código enviado com sucesso!', 'sucesso');
      this.dados.codigo = codigo;
      this.persistir();
    } finally {
      this.compilando = false;
      if (btn) btn.disabled = false;
    }
  },

  limparCodigo() {
    const codeInput = document.getElementById('codeInput');
    const out = document.getElementById('codeOutput');
    if (codeInput) codeInput.value = '';
    if (out) {
      out.textContent = '';
      const div = document.createElement('div');
      div.style.color = '#00f3ff';
      div.textContent = (typeof I18N!=='undefined' && I18N.lang==='en') ? '> Editor cleared.' : (typeof I18N!=='undefined' && I18N.lang==='es-ES') ? '> Editor limpio.' : (typeof I18N!=='undefined' && I18N.lang==='fil') ? '> Nalinis ang editor.' : '> Editor limpo.';
      out.appendChild(div);
    }
    this.atualizarEstatisticasCodigo();
    this.dados.codigo = '';
    this.persistir();
    ui.logTerminal((typeof I18N!=='undefined' && I18N.lang==='en') ? 'Editor cleared.' : (typeof I18N!=='undefined' && I18N.lang==='es-ES') ? 'Editor limpio.' : (typeof I18N!=='undefined' && I18N.lang==='fil') ? 'Nalinis ang editor.' : 'Editor limpo.');
  },

  restaurarExemplo() {
    const codeInput = document.getElementById('codeInput');
    const out = document.getElementById('codeOutput');
    if (!codeInput) return;
    codeInput.value = this.codigoPadrao;
    codeInput.dispatchEvent(new Event('input'));
    if (out) {
      out.textContent = '';
      const div = document.createElement('div');
      div.style.color = '#0aff0a';
      div.textContent = typeof t==='function' ? (I18N.lang==='en' ? '> Example restored. Click UPLOAD to send.' : I18N.lang==='es-ES' ? '> Ejemplo restaurado. Haz clic en UPLOAD para enviar.' : '> Exemplo restaurado. Clique em UPLOAD para enviar.') : '> Exemplo restaurado. Clique em UPLOAD para enviar.';
      out.appendChild(div);
    }
    ui.logTerminal((typeof I18N!=='undefined' && I18N.lang==='en') ? 'Example code restored.' : (typeof I18N!=='undefined' && I18N.lang==='es-ES') ? 'Código de ejemplo restaurado.' : (typeof I18N!=='undefined' && I18N.lang==='fil') ? 'Naibalik ang halimbawang code.' : 'Código de exemplo restaurado.');
  },

  /* ---------- Chat da IA (assistente) ---------- */
  setupChat() {
    const input = document.getElementById('chatInput');
    const btnEnviar = document.getElementById('btnEnviarChatIA');
    if (input) {
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this.enviarChat();
        }
      });
    }
    if (btnEnviar) btnEnviar.addEventListener('click', () => this.enviarChat());
    document.querySelectorAll('[data-sugestao]').forEach(chip => {
      chip.addEventListener('click', () => {
        const texto = chip.dataset.sugestao || '';
        if (!texto) return;
        if (input) input.value = texto;
        this.enviarChat();
      });
    });
    document.querySelectorAll('[data-gerar-codigo]').forEach(btn => {
      btn.addEventListener('click', () => this.gerarCodigoIA());
    });
    const btnGerar = document.getElementById('btnGerarCodigo');
    const btnLimpar = document.getElementById('btnLimparChat');
    if (btnGerar) btnGerar.addEventListener('click', () => this.gerarCodigoIA());
    if (btnLimpar) btnLimpar.addEventListener('click', () => this.limparChat());
  },

  async enviarChat() {
    const input = document.getElementById('chatInput');
    if (!input) return;
    const texto = input.value.trim();
    if (!texto) return;
    ui.adicionarMsgChat('user', texto);
    input.value = '';
    if (ui.contemConteudoInadequado && ui.contemConteudoInadequado(texto)) {
      ui.adicionarMsgChat('ai', typeof t === 'function' ? t('chat.blocked') : 'Não posso responder a isso.');
      return;
    }
    // try LLM (assistente)
    if (typeof LLM !== 'undefined' && LLM.isConfigured()) {
      try {
        const lang = (typeof I18N!=='undefined' && I18N.lang) ? I18N.lang : 'pt-BR';
        const langName = { 'pt-BR':'Brazilian Portuguese', 'es-ES':'Spanish', 'en':'English', 'fil':'Filipino/Tagalog' }[lang] || lang;
        const pet = this.obterPetAtual();
        const ctx = pet ? `Pet: ${pet.nome}, humor=${pet.getHumor?pet.getHumor():''}, fome=${Math.round(pet.fome)}, felicidade=${Math.round(pet.felicidade)}, energia=${Math.round(pet.energia)}, saude=${Math.round(pet.saude)}, higiene=${Math.round(pet.higiene)}.` : 'No active pet.';
        const sys = `You are the Cyberpunk Pet assistant. Help with the virtual pet game, code/Arduino/ESP32 questions, and pet care tips. Reply in ${langName}. Be concise (2-5 short sentences). ${ctx}`;
        const r = await LLM.chat([{role:'system',content:sys},{role:'user',content:texto}], {timeoutMs:15000, maxTokens:300});
        ui.adicionarMsgChat('ai', r);
        return;
      } catch (e) {
        console.warn('Assistant LLM fallback', e);
      }
    }
    const resposta = this.respostaIA(texto);
    ui.adicionarMsgChat('ai', resposta);
  },

  obterPetAtual() {
    if (window.sim && window.sim.pet) return window.sim.pet;
    if (this.dados && this.dados.pet) {
      const pet = Pet.fromJSON(this.dados.pet);
      if (pet.vivo && this.dados.salvoEm) {
        const ausencia = Math.max(0, (Date.now() - this.dados.salvoEm) / 1000);
        if (typeof aplicarDecaimentoOffline === 'function') aplicarDecaimentoOffline(pet, ausencia);
      }
      return pet;
    }
    return null;
  },

  resumoPetIA() {
    const pet = this.obterPetAtual();
    if (!pet) return 'Você ainda não tem um pet ativo. Escolha uma espécie na aba Início e abra o Simulador para começar! 🐣';
    const esp = getEspecie(pet.especie);
    if (!pet.vivo) {
      return `😢 ${pet.nome} (${esp.nome}) não está mais vivo... A causa foi ${pet.causaMorte || 'cuidados insuficientes'}. Abra o Simulador e clique em "Novo pet" para recomeçar.`;
    }
    const lang = (typeof I18N!=='undefined' && I18N.lang) ? I18N.lang : 'pt-BR';
    const labels = lang==='en' ? {level:'Level',days:'days',bond:'Bond',hunger:'Hunger',happy:'Happiness',energy:'Energy',health:'Health',hygiene:'Hygiene'}
      : lang==='es-ES' ? {level:'Nivel',days:'días',bond:'Vínculo',hunger:'Hambre',happy:'Felicidad',energy:'Energía',health:'Salud',hygiene:'Higiene'}
      : {level:'Nível',days:'dias',bond:'Vínculo',hunger:'Fome',happy:'Felicidade',energy:'Energia',health:'Saúde',hygiene:'Higiene'};
    return `🐾 ${pet.nome} — ${esp.nome} • ${labels.level} ${pet.nivel} • ${pet.idade.toFixed(1)} ${labels.days} • ${labels.bond} ${Math.round(pet.vinculo)}%\n` +
      `Fome ${Math.round(pet.fome)} | Felicidade ${Math.round(pet.felicidade)} | Energia ${Math.round(pet.energia)} | Saúde ${Math.round(pet.saude)} | Higiene ${Math.round(pet.higiene)}\n` +
      `Humor: ${pet.getHumor()}`;
  },

  dicaIA() {
    const pet = this.obterPetAtual();
    if (!pet) return 'Comece escolhendo uma espécie na aba Início e abrindo o Simulador. Depois use os botões (ou as teclas 1–6) para cuidar dele — e converse com ele pelo chat do simulador!';
    if (!pet.vivo) return 'Seu pet morreu... Abra o Simulador e clique em "Novo pet" para começar de novo. Dica: fique de olho na Saúde e não deixe a Fome passar de 95 por muito tempo!';
    const dicas = [];
    if (pet.fome > 75) dicas.push('🍔 Fome alta: use Alimentar (tecla 1) ou ofereça comida no chat.');
    if (pet.energia < 30) dicas.push('😴 Energia baixa: use Dormir (tecla 3) ou diga "vamos dormir" para ele.');
    if (pet.higiene < 40) dicas.push('🧼 Higiene baixa: use Limpar (tecla 4).');
    if (pet.saude < 60) dicas.push('💊 Saúde baixa: use Remédio (tecla 6) ou mantenha os outros cuidados em dia.');
    if (pet.felicidade < 45) dicas.push('🎮 Felicidade baixa: use Brincar (tecla 2), Carinho (tecla 5) ou converse com ele!');
    if (!dicas.length) {
      const falta = Math.max(0, pet.xpNecessario - Math.floor(pet.xp));
      return `✨ ${pet.nome} está indo muito bem! Continue conversando e cuidando dele para fortalecer o vínculo. Faltam ${falta} XP para o nível ${pet.nivel + 1}.`;
    }
    return `Dicas para ${pet.nome}:\n` + dicas.slice(0, 3).map(d => '• ' + d).join('\n');
  },

  respostaIA(texto) {
    const t = normalizarTexto(texto);

    if (/\b(dica|dicas|o que (fazer|falta)|preciso|como cuidar|cuidados|o que ele precisa|o que ela precisa)\b/.test(t)) {
      return this.dicaIA();
    }
    if (/\b(como (esta|ta) (meu|o|a)? ?(pet|bichinho|ele|ela)|status|estado|situacao|resumo|meu pet)\b/.test(t)) {
      return this.resumoPetIA();
    }
    if (/\b(obrigad[oa]|valeu|vlw)\b/.test(t)) {
      return 'De nada! Estou aqui para ajudar no seu CyberPunkPet. 🐾';
    }
    if (/\b(salvar|salvo|fechar|offline|reiniciar|perd[ie]|memoria|localstorage)\b/.test(t)) {
      return 'Seu progresso é salvo automaticamente no navegador (localStorage): pet, vínculo, conversas e código. Se fechar a aba, o pet continua vivo e sente um pouco sua falta ao voltar — o decaimento offline é reduzido e nunca mata o pet. Para recomeçar, use "Novo pet" no simulador ou escolha outra espécie na aba Início.';
    }
    if (/\b(nivel|xp)\b/.test(t)) {
      return 'Você ganha XP cuidando e conversando com o pet: alimentar (+5), brincar (+10), carinho (+3), limpar (+4), remédio (+3), dormir (+2) e cada mensagem no chat (+1 a +5). Cada nível exige 100 × nível de XP e dá um bônus nas estatísticas.';
    }
    if (/\b(especie|especies|diferenca|diferencas|dragao|robo|gato|personalidade|trocar de pet)\b/.test(t)) {
      return Object.values(ESPECIES).map(e => `• ${e.nome}: ${e.desc}`).join('\n') +
        '\nCada um tem personalidade, voz e necessidades diferentes no chat do simulador! Para trocar, escolha outra espécie na aba Início.';
    }
    if (/\b(conversar|conversa|chat do pet|falar com (ele|ela|o pet)|como falo)\b/.test(t)) {
      return 'O pet conversa com você dentro do Simulador, no chat "Converse com seu pet"! Ele entende carinho, comida, brincadeira, elogios, tristeza, piadas, e lembra do seu nome e do que vocês conversaram. As conversas também afetam felicidade e vínculo. 💬';
    }

    const base = [
      { chave: ['codigo', 'codigo', 'esp32', 'arduino', 'programar', 'biblioteca', 'compilar'], resp: 'Use C++ no Arduino IDE com as funções setup() e loop(). O código base está na aba Código e em hardware/esp32/main.ino; o botão UPLOAD valida a sintaxe básica e simula o envio. Quer um exemplo? Clique em "Gerar código com IA".' },
      { chave: ['montar', 'hardware', 'pecas', 'componentes', 'display', 'oled', 'ligacao', 'ligacoes'], resp: 'Você precisa de ESP32, display OLED 0.96" I2C, 2 botões, LED, buzzer e bateria 18650 com TP4056. As ligações e a lista de peças estão em docs/MONTAGEM.md; o código do hardware está em hardware/esp32/main.ino.' },
      { chave: ['ia', 'inteligencia', 'treinar', 'cerebro', 'pensa', 'sentimentos'], resp: 'A mente do pet é uma IA local com regras de personalidade, emoção e memória: cada espécie tem sua voz, o pet reage ao seu humor e lembra do seu nome e das conversas. Tudo roda no navegador, sem internet. Você pode estender as falas em js/ai.js!' },
      { chave: ['ola', 'oi', 'bom dia', 'boa noite', 'boa tarde', 'e ai'], resp: 'Olá! Sou a IA assistente do CyberPunkPet. Posso te ajudar com programação ESP32, montagem do hardware, status e dicas do seu pet. 🐾' },
      { chave: ['ajuda', 'socorro', 'erro', 'nao sei', 'como funciona'], resp: 'Escolha seu bichinho na aba Início, cuide e converse com ele no Simulador, programe o comportamento na aba Código e tire dúvidas aqui na aba IA. Seu progresso é salvo automaticamente.' },
      { chave: ['preco', 'custo', 'quanto', 'barato', 'valor'], resp: 'O chaveiro físico completo sai por volta de R$ 80 a R$ 100, dependendo de onde comprar. Veja a lista completa em docs/MONTAGEM.md.' },
      { chave: ['bicho', 'bichinho', 'escolher', 'qual escolher'], resp: 'Você pode escolher entre Tamagotchi, Dragão, Robô e Gato Cibernético na aba Início — ou criar o seu próprio pet personalizado com imagem gerada por IA. Cada um tem traços, personalidade e jeito de conversar diferentes!' }
    ];
    for (const r of base) {
      if (r.chave.some(k => t.includes(k))) return r.resp;
    }
    return 'Interessante! Pode me contar mais? Posso ajudar com programação ESP32, montagem do hardware, status e dicas do seu pet — ou você pode conversar diretamente com ele no Simulador. 💬';
  },

  /* ---------- v2 Game UI ---------- */
  setupGameUI() {
    const byId = (id)=>document.getElementById(id);
    const bind = (id, fn)=>{ const el=byId(id); if(el) el.addEventListener('click', fn); };

    // menu / drawer
    bind('btnMenu', ()=>this.openMenu());
    bind('btnCloseMenu', ()=>this.closeMenu());
    bind('btnOpenMore', ()=>this.openMenu());
    const menuOverlay = byId('menuOverlay');
    if (menuOverlay) menuOverlay.addEventListener('click', (e)=>{ if(e.target===menuOverlay) this.closeMenu(); });

    // room dots
    document.querySelectorAll('.room-dot[data-room]').forEach(btn=>{
      btn.addEventListener('click', ()=> this.setRoom(btn.dataset.room));
    });

    // stage tap = carinho (rato e teclado)
    const fazerMimo = () => {
      const hint = byId('petTapHint');
      if (hint) hint.hidden = true;
      if (!window.sim || !window.sim.pet || !window.sim.pet.vivo) return;
      const agora = Date.now();
      const recompensa = !this.game || typeof this.game.canRewardTap !== 'function' || this.game.canRewardTap(agora);
      if (typeof PetView !== 'undefined' && PetView.setEmotion) {
        PetView.setEmotion('apaixonado');
        setTimeout(()=>{ if(window.sim) window.sim.render(); }, 900);
      }
      // Bounce + squash-and-stretch no pet do topo
      try { const wrap = document.getElementById('petEmoji'); if (wrap) { wrap.classList.add('bounce'); setTimeout(()=>wrap.classList.remove('bounce'), 550); } } catch(e) {}
      window.sim.acao('carinho', { recompensa, toque: true, agora });
    };
    const screen = byId('petScreen');
    if (screen) {
      screen.addEventListener('click', (e)=>{
        if (e.target.closest('button,input,a,select,textarea,.dock')) return;
        fazerMimo();
      });
    }
    const petEmoji = byId('petEmoji');
    if (petEmoji) {
      petEmoji.addEventListener('keydown', (e)=>{
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fazerMimo(); }
      });
    }

    // quick actions
    bind('btnOpenShop', ()=>this.openShop());
    bind('btnOpenBag', ()=>this.openBag());
    bind('btnOpenGames', ()=>this.openGames());
    bind('btnOpenSettings', ()=>this.openSettings());
    bind('btnOpenQuests', ()=>this.openQuests());
    bind('btnOpenChat', ()=>this.openChat());
    bind('btnOpenStatusQuick', ()=>this.openStatus());
    bind('menuRemedio', ()=>{ this.closeMenu(); this.executarRemedio(); });

    // menu actions
    bind('menuOpenShop', ()=>{ this.closeMenu(); this.openShop(); });
    bind('menuOpenBag', ()=>{ this.closeMenu(); this.openBag(); });
    bind('menuOpenGames', ()=>{ this.closeMenu(); this.openGames(); });
    bind('menuOpenQuests', ()=>{ this.closeMenu(); this.openQuests(); });
    bind('menuOpenStatus', ()=>{ this.closeMenu(); this.openStatus(); });
    bind('menuOpenSettings', ()=>{ this.closeMenu(); this.openSettings(); });
    bind('menuNovoPet', ()=>{ this.closeMenu(); if(window.sim && typeof window.sim.reiniciar==='function') window.sim.reiniciar(); });

    // chat sheet tools
    bind('chatTtsToggle', ()=>{
      if (!this.game) return;
      this.game.settings.tts = !this.game.settings.tts;
      this.applySettings();
      this.game.save();
      this._syncTtsToggle();
    });
    bind('petChatClear', async ()=>{
      const sim = window.sim;
      if (!sim || !sim.mente) return;
      const ok = await this.confirmar(
        typeof t === 'function' ? t('chat.clear') : 'Limpar conversa',
        typeof t === 'function' ? t('chat.clearConfirm') : 'Apagar a conversa com o pet?',
        typeof t === 'function' ? t('chat.clear') : 'Limpar'
      );
      if (!ok) return;
      sim.mente.historico = [];
      const chat = byId('petChatMessages');
      if (chat) chat.textContent = '';
      if (sim.pet && sim.pet.vivo) {
        const oi = sim.mente.saudacaoInicial(sim.pet);
        sim.mente.registrar('pet', oi);
        sim.adicionarMensagemChat('pet', oi, false);
      }
      sim.salvar();
      ui.mostrarNotificacao(typeof t === 'function' ? t('chat.cleared') : 'Conversa apagada.', 'info');
    });

    // modal
    bind('modalClose', ()=>this.closeModal());
    const overlay = byId('modalOverlay');
    if (overlay) overlay.addEventListener('click', (e)=>{ if(e.target===overlay) this.closeModal(); });

    // chat sheet
    bind('chatClose', ()=>this.closeChat());
    const chatOverlay = byId('chatOverlay');
    if (chatOverlay) chatOverlay.addEventListener('click', (e)=>{ if(e.target===chatOverlay) this.closeChat(); });

    // Escape + Tab trap for dialogs/drawer
    const dialogs = [
      ['modalOverlay', ()=>this.closeModal()],
      ['chatOverlay', ()=>this.closeChat()],
      ['menuOverlay', ()=>this.closeMenu()]
    ];
    dialogs.forEach(([id, close])=>{
      const ov = byId(id);
      if (!ov) return;
      ov.addEventListener('keydown', (e)=>{
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
        if (e.key === 'Tab') {
          const dlg = ov.querySelector('.modal, .drawer') || ov;
          this._trapTab(e, dlg);
        }
      });
    });

    // vitals -> status
    const vitals = byId('vitalsBar');
    if (vitals) {
      vitals.addEventListener('click', ()=>this.openStatus());
      vitals.addEventListener('keydown', (e)=>{ if(e.key==='Enter'||e.key===' ') { e.preventDefault(); this.openStatus(); } });
    }

    if (this.game) {
      this.game.onChange(()=>{ this.renderHUD(); this.renderQuests(); });
      if (this.game._loginBonus) {
        setTimeout(()=>ui.mostrarNotificacao((typeof t==='function'?t('msg.loginBonus',{n:this.game._loginBonus,streak:this.game.streak.count}):`Bônus diário: +${this.game._loginBonus} moedas! 🔥`),'sucesso'), 800);
      }
    }
  },

  setRoom(room) {
    const screen = document.getElementById('petScreen');
    if (screen) screen.dataset.room = room;
    document.querySelectorAll('.room-dot[data-room], .room-btn[data-room]').forEach(b=>{
      const active = b.dataset.room === room;
      b.classList.toggle('active', active);
      if (b.classList.contains('room-dot')) b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    const names = {quarto: (typeof t==='function'?t('room.bedroom'):'Quarto'), cozinha:(typeof t==='function'?t('room.kitchen'):'Cozinha'), banheiro:(typeof t==='function'?t('room.bathroom'):'Banheiro'), play:(typeof t==='function'?t('room.play'):'Play')};
    const el = document.getElementById('sceneName'); if (el) el.textContent = names[room] || room;
    if (typeof ui !== 'undefined' && ui.limparNotificacao) ui.limparNotificacao();
    if (typeof PetView !== 'undefined' && PetView.setRoom) PetView.setRoom(room);
    this._rolarChatAoFim();
  },

  onPetAction(actionName, tipo, opcoes = {}) {
    if (!this.game) return;
    const opts = (opcoes && typeof opcoes === 'object') ? opcoes : {};
    if (opts.recompensa !== false) {
      if (opts.toque && typeof this.game.registerTapReward === 'function') {
        this.game.registerTapReward(opts.agora || Date.now());
      }
      this.game.trackAction(actionName);
    }
    const roomMap = { alimentar:'cozinha', brincar:'play', dormir:'quarto', limpar:'banheiro', carinho:'quarto', remedio:'banheiro' };
    if (roomMap[actionName]) this.setRoom(roomMap[actionName]);
    this.renderHUD();
    this.renderQuests();
    this.checkAchievements();
  },

  renderHUD() {
    if (!this.game) return;
    const coins = document.getElementById('hudCoins');
    const streak = document.getElementById('hudStreak');
    if (coins) coins.textContent = String(this.game.coins);
    if (streak) streak.textContent = String(this.game.streak.count || 0);
  },

  _buildQuestRow(q, onChange) {
    const tr = (k, vars, fb) => (typeof t === 'function' ? t(k, vars) : fb);
    const row = document.createElement('div');
    row.className = 'quest quest-card' + (q.claimed ? ' claimed' : q.done ? ' done' : '');
    const info = document.createElement('div'); info.className = 'quest-info';
    const name = document.createElement('div'); name.className = 'quest-name';
    name.textContent = tr(q.nameKey, null, q.id);
    const progress = Math.min(q.progress || 0, q.target || 1);
    const bar = document.createElement('div'); bar.className = 'quest-bar';
    bar.setAttribute('role', 'progressbar');
    bar.setAttribute('aria-valuemin', '0');
    bar.setAttribute('aria-valuemax', String(q.target || 1));
    bar.setAttribute('aria-valuenow', String(progress));
    const fill = document.createElement('div');
    fill.style.width = Math.min(100, (progress / (q.target || 1)) * 100) + '%';
    bar.appendChild(fill);
    const meta = document.createElement('div'); meta.className = 'quest-meta';
    const progTxt = tr('quest.progress', { p: progress, t: q.target }, `${progress}/${q.target}`);
    const rewTxt = tr('quest.reward', { n: q.reward }, `🪙${q.reward}`);
    meta.textContent = progTxt + ' · ' + rewTxt;
    info.append(name, bar, meta);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn quest-claim' + (q.done && !q.claimed ? ' green' : '');
    btn.textContent = q.claimed ? '✓ ' + tr('quest.claimed', null, 'Reclamado')
      : q.done ? tr('quest.claim', null, 'Reclamar')
      : tr('quest.locked', null, 'Em andamento');
    btn.disabled = !q.done || q.claimed;
    btn.addEventListener('click', () => {
      const got = this.game.claimQuest(q.id);
      if (got) {
        if (typeof AudioSys !== 'undefined') AudioSys.sfx('coin');
        ui.mostrarNotificacao(`+${got} 🪙`, 'sucesso');
        this.renderHUD();
        this.renderQuests();
        if (typeof onChange === 'function') onChange();
      }
    });
    row.append(info, btn);
    return row;
  },

  renderQuests() {
    if (!this.game) return;
    this.game.ensureDaily();
    const list = document.getElementById('questList');
    const badge = document.getElementById('questBadge');
    const quests = this.game.daily.quests || [];
    const claimable = quests.filter(q => q.done && !q.claimed).length;
    if (badge) { badge.textContent = String(claimable); badge.hidden = claimable <= 0; }
    if (!list) return;
    list.innerHTML = '';
    quests.forEach(q => list.appendChild(this._buildQuestRow(q)));
  },

  openQuests() {
    if (!this.game) return;
    const tr = (k, fb) => (typeof t === 'function' ? t(k) : fb);
    const wrap = document.createElement('div');
    const head = document.createElement('p'); head.className = 'sheet-desc';
    head.textContent = tr('quest.today', 'Missões de hoje');
    const list = document.createElement('div'); list.className = 'quest-list';
    wrap.append(head, list);
    const renderSheet = () => {
      list.innerHTML = '';
      this.game.ensureDaily();
      (this.game.daily.quests || []).forEach(q => {
        list.appendChild(this._buildQuestRow(q, () => { renderSheet(); this.renderHUD(); }));
      });
    };
    renderSheet();
    this.openModal(tr('hud.quests', 'Missões diárias'), wrap);
  },

  openStatus() {
    const tr = (k, fb) => (typeof t === 'function' ? t(k) : fb);
    const pet = window.sim && window.sim.pet;
    const wrap = document.createElement('div');
    if (!pet) {
      const p = document.createElement('p'); p.className = 'sheet-desc';
      p.textContent = tr('status.noPet', 'Sem pet ativo.');
      wrap.appendChild(p);
      this.openModal(tr('menu.status', 'Status'), wrap);
      return;
    }
    const rows = [
      [tr('sim.satiety', 'Saciedade'), 100 - pet.fome, '#39ff7a'],
      [tr('sim.happiness', 'Felicidade'), pet.felicidade, '#ffd700'],
      [tr('sim.energy', 'Energia'), pet.energia, '#00f3ff'],
      [tr('sim.health', 'Saúde'), pet.saude, '#39ff7a'],
      [tr('sim.hygiene', 'Higiene'), pet.higiene, '#a78bfa'],
      [tr('sim.bond', 'Vínculo'), pet.vinculo, '#ff00ff'],
    ];
    const grid = document.createElement('div'); grid.className = 'status-grid';
    rows.forEach(([label, val, color]) => {
      const row = document.createElement('div'); row.className = 'status-row';
      const l = document.createElement('span'); l.className = 'label'; l.textContent = label;
      const bar = document.createElement('div'); bar.className = 'bar';
      const fill = document.createElement('div'); fill.style.width = Math.max(0, Math.min(100, val)) + '%'; fill.style.background = color; bar.appendChild(fill);
      const num = document.createElement('span'); num.className = 'num'; num.textContent = Math.round(val);
      row.append(l, bar, num); grid.appendChild(row);
    });
    wrap.appendChild(grid);
    const fase = typeof pet.getFase === 'function' ? pet.getFase() : '';
    const faseMap = { 'Bebê':'phase.baby','Criança':'phase.child','Jovem':'phase.teen','Adulto':'phase.adult','Lendário':'phase.legend','Lembrança':'phase.memory' };
    const faseTxt = (typeof t === 'function' && faseMap[fase]) ? t(faseMap[fase]) : fase;
    const emo = typeof pet.getEmocao === 'function' ? pet.getEmocao() : '';
    const humorTxt = emo ? ((typeof t === 'function' ? t('sim.mood.' + emo) : emo) || emo) : '';
    const kvs = [
      [tr('status.level', 'Nível'), String(pet.nivel)],
      [tr('status.xp', 'XP'), `${Math.floor(pet.xp)}/${pet.xpNecessario}`],
      [tr('status.phase', 'Fase'), faseTxt],
      [tr('status.mood', 'Humor'), humorTxt],
      [tr('status.age', 'Idade'), (pet.getIdadeTexto ? pet.getIdadeTexto() : '')],
    ];
    const box = document.createElement('div'); box.className = 'status-kvs';
    kvs.forEach(([k, v]) => {
      const r = document.createElement('div'); r.className = 'status-kv';
      const ks = document.createElement('span'); ks.textContent = k;
      const vs = document.createElement('span'); vs.textContent = v;
      r.append(ks, vs); box.appendChild(r);
    });
    wrap.appendChild(box);
    const actions = document.createElement('div'); actions.className = 'status-actions';
    const novo = document.createElement('button'); novo.className = 'btn'; novo.type = 'button';
    novo.textContent = tr('sim.newPet', '⟳ Novo pet');
    novo.addEventListener('click', () => { this.closeModal(); if (window.sim) window.sim.reiniciar(); });
    const trocar = document.createElement('button'); trocar.className = 'btn'; trocar.type = 'button';
    trocar.textContent = tr('sim.back', '🔙 Trocar espécie');
    trocar.addEventListener('click', () => { this.closeModal(); this.show('home'); });
    actions.append(novo, trocar); wrap.appendChild(actions);
    this.openModal(tr('menu.status', 'Status'), wrap);
  },

  openModal(title, contentEl) {
    const overlay = document.getElementById('modalOverlay');
    const body = document.getElementById('modalBody');
    const tEl = document.getElementById('modalTitle');
    if (!overlay || !body) return;
    if (overlay.hidden) this._modalReturnFocus = document.activeElement;
    if (typeof MiniGames !== 'undefined') MiniGames.stop();
    if (typeof ui !== 'undefined' && ui.limparNotificacao) ui.limparNotificacao();
    if (tEl) tEl.textContent = title;
    body.innerHTML = '';
    if (typeof contentEl === 'string') body.textContent = contentEl;
    else if (contentEl) body.appendChild(contentEl);
    overlay.hidden = false;
    this._syncBodyLock();
    setTimeout(() => {
      if (overlay.hidden) return;
      const dlg = overlay.querySelector('.modal') || overlay;
      const list = this._focusables(dlg);
      const target = list.find(el => el.id !== 'modalClose') || list[0] || document.getElementById('modalClose');
      if (target && typeof target.focus === 'function') { try { target.focus(); } catch (e) {} }
    }, 30);
  },
  closeModal() {
    const overlay = document.getElementById('modalOverlay');
    const wasOpen = !!(overlay && !overlay.hidden);
    if (overlay) overlay.hidden = true;
    if (typeof MiniGames !== 'undefined') MiniGames.stop();
    if (!wasOpen) return;
    if (typeof ui !== 'undefined' && ui.limparNotificacao) ui.limparNotificacao();
    this._syncBodyLock();
    const rf = this._modalReturnFocus;
    this._modalReturnFocus = null;
    if (rf && document.contains(rf) && typeof rf.focus === 'function') { try { rf.focus(); } catch (e) {} }
  },

  openShop() {
    if (!this.game) return;
    const wrap = document.createElement('div');
    const sections = [
      { key:'food', label: typeof t==='function'?t('shop.section.food'):'Food', kinds:['food'] },
      { key:'care', label: typeof t==='function'?t('shop.section.care'):'Care & fun', kinds:['toy','hygiene','med'] },
      { key:'cos', label: typeof t==='function'?t('shop.section.cos'):'Cosmetics', kinds:['cosmetic'] },
      { key:'room', label: typeof t==='function'?t('shop.section.room'):'Room', kinds:['room'] }
    ];
    const tr = (k, vars, fb) => (typeof t === 'function' ? t(k, vars) : fb);
    const note = document.createElement('p'); note.className = 'sheet-desc';
    note.textContent = tr('shop.noRealMoney', null, 'Moedas do jogo — sem dinheiro real.');
    wrap.appendChild(note);
    const balEl = document.createElement('div');
    balEl.className = 'sheet-desc';
    balEl.textContent = tr('shop.balance', { n: this.game.coins }, `🪙 ${this.game.coins}`);
    wrap.appendChild(balEl);
    sections.forEach(sec=>{
      const h = document.createElement('div'); h.className='shop-section-title'; h.textContent=sec.label; wrap.appendChild(h);
      const grid = document.createElement('div'); grid.className='shop-grid';
      Object.values(SHOP_ITEMS).filter(it=>sec.kinds.includes(it.kind)).forEach(item=>{
        const card = document.createElement('div'); card.className='shop-item';
        const icon=document.createElement('div'); icon.className='shop-icon'; icon.textContent=item.icon;
        const name=document.createElement('div'); name.className='shop-name'; name.textContent = typeof t==='function'?t(item.nameKey):item.id;
        const desc=document.createElement('div'); desc.className='shop-desc'; desc.textContent = this.itemDesc(item);
        const price=document.createElement('div'); price.className='shop-price'; price.textContent = `🪙 ${item.price}`;
        price.setAttribute('aria-label', tr('shop.priceLabel', { n: item.price }, `${item.price} moedas do jogo`));
        const actions=document.createElement('div'); actions.className='shop-actions';
        const buy=document.createElement('button'); buy.className='buy'; buy.type='button';
        const owned = this.game.owned.includes(item.id);
        buy.textContent = (item.kind==='cosmetic'||item.kind==='room') ? (owned ? (typeof t==='function'?t('shop.owned'):'Owned') : (typeof t==='function'?t('shop.buy'):'Buy')) : (typeof t==='function'?t('shop.buy'):'Buy');
        buy.disabled = owned && (item.kind==='cosmetic'||item.kind==='room');
        buy.addEventListener('click', ()=>{ const r=this.game.buy(item.id); if(r.ok){ if(typeof AudioSys!=='undefined') AudioSys.sfx('coin'); ui.mostrarNotificacao((typeof t==='function'?t('shop.bought'):'Bought!')+' '+item.icon,'sucesso'); this.renderHUD(); this.openShop(); } else { ui.mostrarNotificacao(r.reason==='coins'?(typeof t==='function'?t('shop.noCoins'):'Not enough coins'):(typeof t==='function'?t('shop.owned'):'Owned'),'erro'); }});
        actions.appendChild(buy);
        if ((item.kind==='cosmetic'||item.kind==='room') && owned) {
          const eq=document.createElement('button'); eq.type='button';
          const equipped = item.kind==='room' ? this.game.equipped.room.includes(item.id) : this.game.equipped[item.slot]===item.id;
          eq.textContent = equipped ? (typeof t==='function'?t('shop.unequip'):'Unequip') : (typeof t==='function'?t('shop.equip'):'Equip');
          eq.addEventListener('click', ()=>{ if(item.kind==='room') this.game.toggleRoom(item.id); else { if(this.game.equipped[item.slot]===item.id) this.game.unequip(item.slot); else this.game.equip(item.id); } if(window.sim) window.sim.render(); this.openShop(); });
          actions.appendChild(eq);
        }
        card.append(icon,name,desc,price,actions);
        grid.appendChild(card);
      });
      wrap.appendChild(grid);
    });
    this.openModal(typeof t==='function'?t('hud.shopTitle'):'Shop', wrap);
  },

  itemDesc(item) {
    const tr = (k, fb) => (typeof t === 'function' ? t(k) : fb);
    if (item.effects) {
      const parts = Object.entries(item.effects).filter(([, v]) => v).map(([k, v]) => {
        const key = 'shop.effect.' + k + '.' + (v > 0 ? 'pos' : 'neg');
        const label = (typeof t === 'function') ? t(key) : key;
        return (label && label !== key) ? label : `${v > 0 ? '+' : ''}${v} ${k}`;
      });
      if (parts.length) return parts.join(', ');
    }
    return tr('shop.cosDesc', 'Cosmetic item');
  },

  openBag() {
    if (!this.game) return;
    const wrap = document.createElement('div');
    const tr = (k, fb) => (typeof t === 'function' ? t(k) : fb);
    const invIds = Object.keys(this.game.inventory).filter(id => SHOP_ITEMS[id]);
    const cosmetics = (this.game.owned || []).filter(id => SHOP_ITEMS[id] && SHOP_ITEMS[id].kind === 'cosmetic');
    if (!invIds.length && !cosmetics.length) {
      const p=document.createElement('p'); p.style.color='#aaa'; p.textContent=tr('shop.emptyBag','Your bag is empty.');
      wrap.appendChild(p); this.openModal(tr('hud.bagTitle','Bag'), wrap); return;
    }
    if (invIds.length) {
      const grid = document.createElement('div'); grid.className='inv-grid';
      invIds.forEach(id=>{
        const item = SHOP_ITEMS[id];
        const el = document.createElement('div'); el.className='inv-item';
        const iconEl=document.createElement('div'); iconEl.className='icon'; iconEl.textContent=item.icon;
        const nameEl=document.createElement('div'); nameEl.className='name'; nameEl.textContent=tr(item.nameKey, id);
        const countEl=document.createElement('div'); countEl.className='count'; countEl.textContent='x'+this.game.inventory[id];
        el.append(iconEl,nameEl,countEl);
        const btn = document.createElement('button'); btn.type='button'; btn.textContent = tr('shop.use','Use');
        btn.addEventListener('click', ()=> this.useInventoryItem(id));
        el.appendChild(btn); grid.appendChild(el);
      });
      wrap.appendChild(grid);
    }
    if (cosmetics.length) {
      const heading = document.createElement('div'); heading.className='shop-section-title'; heading.textContent = tr('shop.section.cos','Cosmetics');
      wrap.appendChild(heading);
      const grid = document.createElement('div'); grid.className='inv-grid';
      cosmetics.forEach(id=>{
        const item = SHOP_ITEMS[id];
        const equipped = this.game.equipped[item.slot] === item.id;
        const el = document.createElement('div'); el.className='inv-item cosmetic' + (equipped ? ' equipped' : '');
        const iconEl=document.createElement('div'); iconEl.className='icon'; iconEl.textContent=item.icon;
        const nameEl=document.createElement('div'); nameEl.className='name'; nameEl.textContent=tr(item.nameKey, id);
        el.append(iconEl, nameEl);
        if (equipped) {
          const stateEl=document.createElement('div'); stateEl.className='count'; stateEl.textContent='✓ ' + tr('shop.equipped','Equipped');
          el.appendChild(stateEl);
        }
        const btn = document.createElement('button'); btn.type='button';
        btn.textContent = equipped ? tr('shop.unequip','Unequip') : tr('shop.equip','Equip');
        btn.setAttribute('aria-pressed', equipped ? 'true' : 'false');
        btn.addEventListener('click', ()=>{
          if (equipped) this.game.unequip(item.slot); else this.game.equip(item.id);
          if (window.sim) window.sim.render();
          this.openBag();
        });
        el.appendChild(btn); grid.appendChild(el);
      });
      wrap.appendChild(grid);
    }
    this.openModal(tr('hud.bagTitle','Bag'), wrap);
  },

  useInventoryItem(id) {
    if (!this.game || !window.sim || !window.sim.pet) return;
    const item = SHOP_ITEMS[id];
    const used = this.game.useItem(id);
    if (!used) return;
    const pet = window.sim.pet;
    const e = used.effects || {};
    const map = {fome:'fome',felicidade:'felicidade',energia:'energia',saude:'saude',higiene:'higiene',vinculo:'vinculo'};
    Object.keys(e).forEach(k=>{ if(map[k]) pet[map[k]] = Math.max(0, Math.min(100, pet[map[k]] + e[k])); });
    // apply to action context
    if (used.kind==='food') { pet.registrarAcao('alimentar'); this.setRoom('cozinha'); window.sim.animarAcao('comer'); window.sim.mostrarReacao(used.icon); if(typeof AudioSys!=='undefined') AudioSys.sfx('feed'); }
    else if (used.kind==='toy') { pet.registrarAcao('brincar'); this.setRoom('play'); window.sim.animarAcao('brincar'); window.sim.mostrarReacao(used.icon); if(typeof AudioSys!=='undefined') AudioSys.sfx('play'); }
    else if (used.kind==='med') { pet.registrarAcao('remedio'); this.setRoom('banheiro'); window.sim.animarAcao('remedio'); window.sim.mostrarReacao(used.icon); if(typeof AudioSys!=='undefined') AudioSys.sfx('med'); }
    else if (used.kind==='hygiene') { pet.registrarAcao('limpar'); this.setRoom('banheiro'); window.sim.animarAcao('limpar'); window.sim.mostrarReacao(used.icon); if(typeof AudioSys!=='undefined') AudioSys.sfx('clean'); }
    pet.ganharXP(6);
    const fala = window.sim.mente ? window.sim.mente.fala(used.kind==='food'?'comer':used.kind==='toy'?'brincar':used.kind==='med'?'remedio':'limpar') : '';
    if (fala) window.sim.falar(fala, 5000);
    window.sim.log(`${used.icon} ${typeof t==='function'?t('shop.used'):'Used'} ${typeof t==='function'?t(used.nameKey):used.id}`);
    window.sim.render(); window.sim.salvar();
    this.game.trackAction(used.kind==='toy'?'brincar':used.kind==='food'?'alimentar':used.kind==='med'?'remedio':'limpar');
    this.renderHUD(); this.renderQuests(); this.openBag();
  },

  openGames() {
    if (!this.game || !window.sim) return;
    const wrap = document.createElement('div');
    const grid = document.createElement('div'); grid.className='mg-grid';
    const games = [
      { id:'catch', name: typeof t==='function'?t('mg.catch.name'):'Neon Catch', desc: typeof t==='function'?t('mg.catch.desc'):'Catch data packs, avoid glitches.' },
      { id:'memory', name: typeof t==='function'?t('mg.memory.name'):'Memory Hack', desc: typeof t==='function'?t('mg.memory.desc'):'Repeat the neon sequence.' }
    ];
    games.forEach(g=>{
      const card=document.createElement('div'); card.className='mg-card';
      const h4=document.createElement('h4'); h4.textContent=g.name;
      const desc=document.createElement('p'); desc.textContent=g.desc;
      card.append(h4,desc);
      const btn=document.createElement('button'); btn.className='mg-play'; btn.type='button'; btn.textContent = typeof t==='function'?t('mg.play'):'Play';
      btn.addEventListener('click', ()=> this.launchGame(g.id));
      card.appendChild(btn); grid.appendChild(card);
    });
    wrap.appendChild(grid);
    this.openModal(typeof t==='function'?t('hud.gamesTitle'):'Mini-games', wrap);
  },

  launchGame(id) {
    const wrap = document.createElement('div');
    const area = document.createElement('div'); wrap.appendChild(area);
    const back = document.createElement('button'); back.type='button'; back.className='btn mg-back'; back.textContent = typeof t==='function'?t('mg.back'):'Back';
    back.addEventListener('click', ()=>this.openGames());
    wrap.appendChild(back);
    this.openModal('Mini-game', wrap);
    const onEnd = (res)=>{
      const coins = Math.max(2, Math.floor((res.score||0)/5) + (res.win?10:2));
      if (this.game) { this.game.addCoins(coins,'game'); this.game.trackGame(res.score||0); }
      if (window.sim && window.sim.pet) {
        window.sim.pet.felicidade = Math.min(100, window.sim.pet.felicidade + 8);
        window.sim.pet.energia = Math.max(0, window.sim.pet.energia - 6);
        window.sim.pet.fome = Math.min(100, window.sim.pet.fome + 4);
        window.sim.pet.ganharXP(10);
        window.sim.render(); window.sim.salvar();
      }
      ui.mostrarNotificacao(`+${coins} 🪙`, 'sucesso');
      this.renderHUD(); this.renderQuests();
    };
    if (typeof MiniGames!=='undefined') MiniGames.launch(id, {container: area, onEnd});
  },

  openSettings() {
    if (!this.game) return;
    const wrap = document.createElement('div'); wrap.className = 'settings-grid';
    const s = this.game.settings;
    const tr = (k, fb) => (typeof t === 'function' ? t(k) : fb);
    const title = (txt) => { const d = document.createElement('div'); d.className = 'settings-group-title'; d.textContent = txt; return d; };

    // ----- Acessibilidade e modo (sempre visível) -----
    wrap.appendChild(title(tr('settings.group.simple', 'Acessibilidade e modo')));

    const mkToggle = (label, key, onChange, isDefaultOn) => {
      const row = document.createElement('div'); row.className = 'setting-row';
      const lab = document.createElement('label'); lab.className = 'switch-row';
      const cb = document.createElement('input'); cb.type = 'checkbox';
      cb.checked = isDefaultOn ? (s[key] !== false) : !!s[key];
      const span = document.createElement('span'); span.textContent = label;
      lab.append(cb, span);
      cb.addEventListener('change', () => {
        s[key] = cb.checked;
        this.applySettings();
        this.game.save();
        if (typeof onChange === 'function') onChange();
      });
      row.appendChild(lab); return row;
    };

    const simpleRow = mkToggle(tr('settings.simple', 'Modo simples'), 'simpleMode', () => {
      this.openSettings();
    }, true);
    wrap.appendChild(simpleRow);
    const simpleDesc = document.createElement('p'); simpleDesc.className = 'settings-note';
    simpleDesc.textContent = tr('settings.simple.desc', 'Letras grandes, tema calmo, botões de conversa e sem morte do pet.');
    wrap.appendChild(simpleDesc);

    // Tamanho do texto
    const fsRow = document.createElement('div'); fsRow.className = 'setting-row setting-row-col';
    const fsLabel = document.createElement('label'); fsLabel.htmlFor = 'fontScaleSelect'; fsLabel.textContent = tr('settings.fontScale', 'Tamanho do texto');
    const fsSel = document.createElement('select'); fsSel.id = 'fontScaleSelect'; fsSel.className = 'setting-select';
    [[100, 'settings.fontScale.100', 'Normal (100%)'], [125, 'settings.fontScale.125', 'Grande (125%)'], [150, 'settings.fontScale.150', 'Muito grande (150%)']].forEach(([v, k, fb]) => {
      const o = document.createElement('option'); o.value = String(v); o.textContent = tr(k, fb); fsSel.appendChild(o);
    });
    fsSel.value = String(s.fontScale || 125);
    fsSel.addEventListener('change', () => { s.fontScale = Number(fsSel.value); this.applySettings(); this.game.save(); });
    fsRow.append(fsLabel, fsSel); wrap.appendChild(fsRow);

    wrap.appendChild(mkToggle(tr('settings.calm', 'Tema calmo (sem fundo animado)'), 'calmTheme', null, true));
    wrap.appendChild(mkToggle(tr('settings.contrast', 'Alto contraste'), 'contrast'));
    wrap.appendChild(mkToggle(tr('settings.motion', 'Animações e movimento'), 'motion', null, true));
    wrap.appendChild(mkToggle(tr('settings.sound', 'Efeitos sonoros'), 'sound', null, true));
    wrap.appendChild(mkToggle(tr('settings.tts', 'Voz do pet (TTS)'), 'tts'));

    const volRow = document.createElement('div'); volRow.className = 'setting-row setting-row-col';
    const volLabel = document.createElement('label'); volLabel.htmlFor = 'volumeRange'; volLabel.textContent = tr('settings.volume', 'Volume');
    const range = document.createElement('input'); range.id = 'volumeRange'; range.type = 'range'; range.min = '0'; range.max = '1'; range.step = '0.05'; range.value = String(s.volume ?? 0.5);
    range.addEventListener('input', () => { s.volume = parseFloat(range.value); this.applySettings(); this.game.save(); });
    volRow.append(volLabel, range); wrap.appendChild(volRow);

    if (s.simpleMode !== false) {
      const hint = document.createElement('p'); hint.className = 'settings-note';
      hint.textContent = tr('settings.advancedHint', 'IA, BYOK, editor Arduino e dados ficam disponíveis no modo completo.');
      wrap.appendChild(hint);
    } else {
      // ----- Avançado (apenas modo completo) -----
      wrap.appendChild(title(tr('settings.group.advanced', 'Avançado (modo completo)')));
      wrap.appendChild(title(tr('settings.group.brain', 'Cérebro do pet (IA)')));
      if (typeof LLM !== 'undefined') {
        const c = LLM.config;
        const row = (label, el) => { const r = document.createElement('div'); r.className = 'setting-row setting-row-col'; const l = document.createElement('span'); l.textContent = label; r.append(l, el); return r; };

        const enRow = document.createElement('div'); enRow.className = 'setting-row';
        const enLab = document.createElement('label'); enLab.className = 'switch-row';
        const enCb = document.createElement('input'); enCb.type = 'checkbox'; enCb.checked = !!c.enabled;
        const enSpan = document.createElement('span'); enSpan.textContent = tr('settings.ai.enable', 'Usar IA no chat do pet');
        enLab.append(enCb, enSpan);
        enRow.appendChild(enLab); wrap.appendChild(enRow);

        const prov = document.createElement('select'); prov.className = 'setting-select';
        Object.entries(LLM_PRESETS).forEach(([k, v]) => { const o = document.createElement('option'); o.value = k; o.textContent = v.label; if (c.provider === k) o.selected = true; prov.appendChild(o); });
        wrap.appendChild(row(tr('settings.ai.provider', 'Provedor'), prov));

        const model = document.createElement('input'); model.type = 'text'; model.value = c.model || ''; model.placeholder = 'model'; model.className = 'setting-input';
        wrap.appendChild(row(tr('settings.ai.model', 'Modelo'), model));

        const key = document.createElement('input'); key.type = 'password'; key.value = c.key || ''; key.placeholder = 'API key'; key.autocomplete = 'off'; key.className = 'setting-input';
        wrap.appendChild(row(tr('settings.ai.key', 'Chave (BYOK)'), key));

        const keyStorage = document.createElement('select'); keyStorage.className = 'setting-select';
        [['local', tr('settings.ai.keyStorage.local', 'Neste navegador (localStorage)')], ['session', tr('settings.ai.keyStorage.session', 'Só nesta sessão (sessionStorage)')], ['memory', tr('settings.ai.keyStorage.memory', 'Só em memória')]].forEach(([v, label]) => {
          const o = document.createElement('option'); o.value = v; o.textContent = label;
          if ((c.keyStorage || 'local') === v) o.selected = true;
          keyStorage.appendChild(o);
        });
        wrap.appendChild(row(tr('settings.ai.keyStorage', 'Guardar chave'), keyStorage));

        const base = document.createElement('input'); base.type = 'text'; base.value = c.provider === 'proxy' ? (c.proxyUrl || '') : (c.baseUrl || ''); base.placeholder = c.provider === 'proxy' ? 'https://.../api/chat' : '(opcional) base URL'; base.className = 'setting-input';
        wrap.appendChild(row(c.provider === 'proxy' ? tr('settings.ai.proxy', 'URL do proxy') : tr('settings.ai.base', 'Base URL'), base));

        const noteAi = document.createElement('p'); noteAi.className = 'settings-note';
        noteAi.textContent = tr('settings.ai.note', 'A chave fica só neste navegador e não entra no export do save. Sem chave, o pet usa a mente local.') +
          ' Atenção: guardada no navegador, a chave pode ser lida por qualquer script desta página; para maior segurança escolha "só nesta sessão" ou "só em memória". A chave é enviada apenas ao provedor escolhido, por cabeçalho, nunca na URL.';
        wrap.appendChild(noteAi);
        if (typeof LLM.needsEndpointConfirmation === 'function' && LLM.needsEndpointConfirmation()) {
          const warn = document.createElement('p'); warn.className = 'settings-note settings-warn';
          warn.textContent = tr('settings.ai.reconfigure', 'Endpoint de IA por confirmar ou inválido.');
          wrap.appendChild(warn);
        }

        const aiActions = document.createElement('div'); aiActions.className = 'settings-actions';
        const saveBtn = document.createElement('button'); saveBtn.type = 'button'; saveBtn.className = 'btn green'; saveBtn.textContent = tr('settings.ai.save', 'Salvar IA');
        const testBtn = document.createElement('button'); testBtn.type = 'button'; testBtn.className = 'btn'; testBtn.textContent = tr('settings.ai.test', 'Testar conexão');
        const clearBtn = document.createElement('button'); clearBtn.type = 'button'; clearBtn.className = 'btn danger'; clearBtn.textContent = tr('settings.ai.clear', 'Remover chave');
        const status = document.createElement('span'); status.className = 'settings-status'; status.setAttribute('aria-live', 'polite');

        const sync = async () => {
          const provider = prov.value;
          let endpoint = base.value.trim() || (provider === 'proxy' ? '' : (LLM_PRESETS[provider]?.baseUrl || ''));
          let allowCustom = false;
          let customHost = '';
          let customOrigin = '';
          let validated = null;
          try {
            validated = LLM.validateEndpoint(provider, endpoint, false);
          } catch (e) {
            if (e && e.code === 'custom-endpoint') {
              customHost = e.host;
              customOrigin = e.origin || '';
              const ok = (c.allowCustomEndpoint && c.customEndpointHost === e.host && (!c.customEndpointOrigin || c.customEndpointOrigin === customOrigin)) ||
                await this.confirmar(
                  tr('settings.endpointTitle', 'Endpoint personalizado'),
                  tr('settings.endpointConfirm', 'Endpoint personalizado fora da lista do provedor: {host}. A sua chave de API será enviada para esse endereço. Só continue se confiar nele. Continuar?').replace('{host}', e.host),
                  tr('settings.endpointOk', 'Confiar e continuar')
                );
              if (!ok) { status.style.color = '#ff8a9a'; status.textContent = tr('settings.endpointNotConfirmed', 'Endpoint personalizado não confirmado; nada foi guardado.'); return false; }
              allowCustom = true;
              try { validated = LLM.validateEndpoint(provider, endpoint, true); }
              catch (e2) { status.style.color = '#ff8a9a'; status.textContent = tr('settings.endpointFail', 'Falha: {msg}').replace('{msg}', e2 && e2.message ? e2.message : 'endpoint inválido'); return false; }
            } else {
              status.style.color = '#ff8a9a'; status.textContent = tr('settings.endpointFail', 'Falha: {msg}').replace('{msg}', e && e.message ? e.message : 'endpoint inválido');
              return false;
            }
          }
          if (!validated) { status.style.color = '#ff8a9a'; status.textContent = tr('settings.endpointInvalid', 'Falha: endpoint inválido'); return false; }
          endpoint = validated.url;
          c.enabled = enCb.checked;
          c.provider = provider;
          c.model = model.value.trim() || (LLM_PRESETS[c.provider]?.model || c.model);
          c.key = key.value.trim();
          c.keyStorage = keyStorage.value;
          c.allowCustomEndpoint = allowCustom;
          c.customEndpointHost = allowCustom ? customHost : '';
          c.customEndpointOrigin = allowCustom ? customOrigin : '';
          if (c.provider === 'proxy') { c.proxyUrl = endpoint; }
          else { c.baseUrl = endpoint; }
          LLM.save();
          this.updateBrainBadge();
          return true;
        };

        prov.addEventListener('change', () => {
          const p = LLM_PRESETS[prov.value];
          if (p) { if (!model.value || Object.values(LLM_PRESETS).some(x => x.model === model.value)) model.value = p.model; }
          base.placeholder = prov.value === 'proxy' ? 'https://.../api/chat' : '(opcional) base URL';
          base.value = prov.value === 'proxy' ? (c.proxyUrl || '') : (p?.baseUrl || '');
        });
        saveBtn.addEventListener('click', async () => { if (!(await sync())) return; status.textContent = tr('settings.ai.saved', 'Salvo.'); status.style.color = '#7dffb2'; });
        clearBtn.addEventListener('click', () => { key.value = ''; c.key = ''; LLM.save(); this.updateBrainBadge(); status.style.color = '#7dffb2'; status.textContent = tr('settings.ai.cleared', 'Chave removida.'); });
        testBtn.addEventListener('click', async () => {
          if (!(await sync())) return;
          status.style.color = '#9ab'; status.textContent = tr('settings.ai.testing', 'Testando...');
          try {
            const r = await LLM.chat([
              { role: 'system', content: 'Reply with exactly: PONG' },
              { role: 'user', content: 'ping' }
            ], { timeoutMs: 12000, maxTokens: 20, temperature: 0, enabled: true });
            status.style.color = '#7dffb2'; status.textContent = tr('settings.ai.ok', 'Conectado: ') + String(r).slice(0, 40);
          } catch (e) {
            status.style.color = '#ff8a9a'; status.textContent = tr('settings.ai.fail', 'Falha: ') + (e && e.message ? e.message.slice(0, 80) : 'erro');
          }
        });
        aiActions.append(saveBtn, testBtn, clearBtn, status);
        wrap.appendChild(aiActions);
      }

      // Save / data
      wrap.appendChild(title(tr('settings.group.data', 'Dados')));
      const actions = document.createElement('div'); actions.className = 'settings-actions';
      const exportBtn = document.createElement('button'); exportBtn.type = 'button'; exportBtn.className = 'btn'; exportBtn.textContent = tr('settings.export', 'Exportar save');
      exportBtn.addEventListener('click', () => this.exportSave());
      const importBtn = document.createElement('button'); importBtn.type = 'button'; importBtn.className = 'btn'; importBtn.textContent = tr('settings.import', 'Importar save');
      importBtn.addEventListener('click', () => this.importSave());
      const resetBtn = document.createElement('button'); resetBtn.type = 'button'; resetBtn.className = 'btn danger'; resetBtn.textContent = tr('settings.reset', 'Resetar progresso');
      resetBtn.addEventListener('click', () => this.resetSave());
      actions.append(exportBtn, importBtn, resetBtn); wrap.appendChild(actions);

      // Consentimentos de serviços externos de imagem (revogáveis sem reset total)
      const imageConsentKeys = ['cp2:pollinations-consent.v1', 'cp2:gemini-image-consent.v1'];
      let hasImageConsent = false;
      try { hasImageConsent = imageConsentKeys.some(k => localStorage.getItem(k) === '1'); } catch (e) {}
      if (hasImageConsent) {
        const privacyActions = document.createElement('div'); privacyActions.className = 'settings-actions';
        const revokeBtn = document.createElement('button'); revokeBtn.type = 'button'; revokeBtn.className = 'btn';
        revokeBtn.textContent = tr('settings.revokeImageConsent', 'Revogar consentimentos de imagem');
        revokeBtn.addEventListener('click', () => {
          try { imageConsentKeys.forEach(k => localStorage.removeItem(k)); } catch (e) {}
          revokeBtn.disabled = true;
          ui.mostrarNotificacao(tr('settings.revoked', 'Consentimentos de imagem revogados.'), 'sucesso');
        });
        privacyActions.appendChild(revokeBtn); wrap.appendChild(privacyActions);
      }
    }

    const note = document.createElement('p'); note.className = 'settings-note';
    note.textContent = tr('settings.note', 'O progresso é salvo localmente neste navegador. Você pode exportar para backup.');
    wrap.appendChild(note);

    const links = document.createElement('div'); links.className = 'settings-actions';
    const privacy = document.createElement('a'); privacy.className = 'btn'; privacy.href = 'privacidade.html'; privacy.target = '_blank'; privacy.rel = 'noopener';
    privacy.textContent = '🔒 ' + tr('menu.privacy', 'Privacidade');
    links.appendChild(privacy); wrap.appendChild(links);

    this.openModal(tr('hud.settingsTitle', 'Configurações'), wrap);
  },

  // No modo simples o hook de estatísticas fica invisível (sr-only + aria-hidden);
  // seus botões não podem continuar na ordem de foco do Tab.
  _setStatsHookHidden(statsHook, hidden) {
    statsHook.classList.toggle('sr-only', hidden);
    statsHook.setAttribute('aria-hidden', hidden ? 'true' : 'false');
    if (hidden) statsHook.setAttribute('inert', '');
    else statsHook.removeAttribute('inert');
    statsHook.querySelectorAll('button, a[href], input, select, textarea, [tabindex]').forEach(el => {
      if (hidden) {
        if (!el.hasAttribute('data-tabindex-original')) {
          const atual = el.getAttribute('tabindex');
          el.setAttribute('data-tabindex-original', atual === null ? '' : atual);
        }
        el.setAttribute('tabindex', '-1');
      } else if (el.hasAttribute('data-tabindex-original')) {
        const original = el.getAttribute('data-tabindex-original');
        if (original === '') el.removeAttribute('tabindex');
        else el.setAttribute('tabindex', original);
        el.removeAttribute('data-tabindex-original');
      }
    });
  },

  applySettings() {
    if (!this.game) return;
    const s = this.game.settings;
    if (typeof AudioSys !== 'undefined') { AudioSys.enabled = !!s.sound; AudioSys.tts = !!s.tts; AudioSys.volume = typeof s.volume === 'number' ? s.volume : 0.5; }
    const html = document.documentElement;
    const simple = s.simpleMode !== false;
    html.classList.toggle('simple-mode', simple);
    html.classList.toggle('calm-theme', s.calmTheme !== false);
    html.classList.toggle('high-contrast', !!s.contrast);
    html.classList.toggle('reduce-motion', !s.motion);
    const scale = [100, 125, 150].includes(Number(s.fontScale)) ? Number(s.fontScale) : 125;
    html.classList.remove('font-100', 'font-125', 'font-150');
    html.classList.add('font-' + scale);
    html.style.setProperty('--font-scale', String(scale / 100));
    if (simple) {
      const active = document.querySelector('section.active');
      if (active && active.classList.contains('complete-only')) this.show('simulador');
    }
    const inputArea = document.getElementById('petChatInputArea');
    if (inputArea) inputArea.hidden = simple;
    const statsHook = document.getElementById('compatStatsHook');
    if (statsHook) this._setStatsHookHidden(statsHook, simple);
    const btnRemedio = document.getElementById('btnRemedio');
    if (btnRemedio && !simple) btnRemedio.hidden = false;
    this.updateBrainBadge();
    this._syncTtsToggle();
    if (typeof PetMotion !== 'undefined' && PetMotion.refresh) { try { PetMotion.refresh(); } catch (e) {} }
    this.syncPetMotionClass();
    if (window.sim && typeof window.sim.render === 'function') window.sim.render();
  },

  syncPetMotionClass() {
    const wrap = document.getElementById('petEmoji');
    if (!wrap) return;
    const s = this.game && this.game.settings ? this.game.settings : {};
    const prefersReduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const allowMotion = s.motion !== false && !prefersReduced && !document.documentElement.classList.contains('reduce-motion');
    wrap.classList.toggle('moving', allowMotion);
    if (!allowMotion) wrap.classList.remove('bounce');
  },

  exportSave() {
    try {
      const data = this.game ? this.game.exportData() : '{}';
      const blob = new Blob([data], {type:'application/json'});
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href=url; a.download='cyberpunk-pet-save.json'; a.click();
      URL.revokeObjectURL(url);
      ui.mostrarNotificacao(typeof t==='function'?t('settings.exported'):'Save exported!', 'sucesso');
    } catch(e) { ui.mostrarNotificacao('Export failed', 'erro'); }
  },
  importSave() {
    const input = document.createElement('input'); input.type='file'; input.accept='application/json';
    input.addEventListener('change', async ()=>{
      const file=input.files && input.files[0]; if(!file) return;
      try {
        const text = await file.text();
        if (!this.game) this.game = new GameState({});
        this.game.importData(text);
        window.gameState=this.game;
        this.applySettings();
        this.renderHUD(); this.renderQuests();
        ui.mostrarNotificacao(typeof t==='function'?t('settings.imported'):'Save imported!', 'sucesso');
        setTimeout(()=>location.reload(), 600);
      } catch(e) { ui.mostrarNotificacao(typeof t==='function'?t('settings.importFail'):'Import failed', 'erro'); }
    });
    input.click();
  },
  async resetSave() {
    const ok = await this.confirmar(
      typeof t === 'function' ? t('settings.resetTitle') : 'Resetar progresso?',
      typeof t === 'function' ? t('settings.resetConfirm') : 'Reset all local progress?',
      typeof t === 'function' ? t('settings.resetOk') : 'Resetar tudo'
    );
    if (!ok) return;
    try {
      localStorage.removeItem(GAME_KEY);
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(CUSTOM_STORAGE_KEY);
      localStorage.removeItem('cp2:pollinations-consent.v1');
      localStorage.removeItem('cp2:gemini-image-consent.v1');
      localStorage.removeItem('cp2:cyberpunkpet.reports.v1');
      // Inclui a configuração e a chave de IA (local e de sessão).
      if (typeof LLM_KEY !== 'undefined') {
        localStorage.removeItem(LLM_KEY);
        sessionStorage.removeItem(LLM_KEY + '.key');
      }
    } catch (e) {}
    location.reload();
  },

  checkAchievements() {
    if (!this.game || !window.sim || !window.sim.pet) return;
    const pet = window.sim.pet;
    const g = this.game;
    const unlock = (id, msg) => { if(g.unlockAchievement(id)){ ui.mostrarNotificacao(msg,'sucesso'); if(typeof AudioSys!=='undefined') AudioSys.sfx('win'); g.addCoins(20); } };
    if (pet.nivel>=5) unlock('lvl5', '🏆 Level 5!');
    if (pet.nivel>=10) unlock('lvl10', '🏆 Level 10!');
    if ((g.stats.totalActions||0)>=20) unlock('care20', '🏆 20 cares!');
    if ((g.streak.count||0)>=3) unlock('streak3', '🏆 3-day streak!');
  },

  registerSW() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', ()=>{ navigator.serviceWorker.register('./sw.js').catch(()=>{}); });
    }
  },

  gerarCodigoIA() {
    const nomePet = ((document.getElementById('petNome') || {}).textContent || 'Cyber').replace(/[^\w\sÀ-ú-]/g, '').trim() || 'Cyber';
    const exemplos = [
`// Código gerado pela IA — ${nomePet} feliz 🐾
#include <Adafruit_SSD1306.h>
#include <Wire.h>

Adafruit_SSD1306 display(128, 64, &Wire, -1);

const int BTN_CARINHO = 2;
float felicidade = 50;

void setup() {
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  pinMode(BTN_CARINHO, INPUT_PULLUP);
  Serial.begin(115200);
}

void loop() {
  display.clearDisplay();
  display.setTextSize(2);
  display.setTextColor(WHITE);
  display.setCursor(30, 20);
  display.println(felicidade > 60 ? "^_^" : "-_-");
  display.display();

  if (digitalRead(BTN_CARINHO) == LOW) {
    felicidade = min(100.0, felicidade + 10);
    Serial.println("${nomePet}: adoro carinho!");
    delay(250);
  }

  felicidade = max(0.0, felicidade - 0.3);
  delay(1000);
}`,
`// Código gerado pela IA — Sistema de fome e humor
#include <Adafruit_SSD1306.h>
#include <Wire.h>

Adafruit_SSD1306 display(128, 64, &Wire, -1);

const int LED = 5;
const int BUZZER = 18;
float fome = 50;

void setup() {
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  pinMode(LED, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  display.clearDisplay();
  display.setTextSize(2);
  display.setTextColor(WHITE);
  display.setCursor(20, 20);

  if (fome > 80) {
    display.println("T_T");
    digitalWrite(LED, HIGH);
    tone(BUZZER, 400, 120);
  } else {
    display.println("^_^");
    digitalWrite(LED, LOW);
  }

  display.display();
  fome = min(100.0, fome + 0.5);
  delay(1000);
}`,
`// Código gerado pela IA — Modo sono inteligente
#include <Adafruit_SSD1306.h>
#include <Wire.h>

Adafruit_SSD1306 display(128, 64, &Wire, -1);

const int BTN_SONO = 4;
float energia = 50;

void setup() {
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  pinMode(BTN_SONO, INPUT_PULLUP);
  Serial.begin(115200);
}

void loop() {
  bool dormindo = (digitalRead(BTN_SONO) == LOW);

  display.clearDisplay();
  display.setTextSize(2);
  display.setTextColor(WHITE);
  display.setCursor(30, 20);
  display.println(dormindo ? "ZzZ" : "o_o");
  display.display();

  if (dormindo) {
    energia = min(100.0, energia + 2.0);
    Serial.println("${nomePet}: recarregando...");
  } else {
    energia = max(0.0, energia - 0.25);
  }
  delay(1000);
}`
    ];
    const codigo = exemplos[Math.floor(Math.random() * exemplos.length)];
    const codeInput = document.getElementById('codeInput');
    const out = document.getElementById('codeOutput');
    if (codeInput) {
      codeInput.value = codigo;
      codeInput.dispatchEvent(new Event('input'));
    }
    if (out) {
      out.textContent = '';
      const l1 = document.createElement('div');
      l1.style.color = '#ff00ff';
      l1.textContent = '> IA gerou código automaticamente.';
      const l2 = document.createElement('div');
      l2.textContent = typeof I18N!=='undefined' ? (I18N.lang==='en' ? 'Click UPLOAD in the Code tab to send to the virtual keychain.' : I18N.lang==='es-ES' ? 'Haz clic en UPLOAD en la pestaña Código para enviarlo al llavero virtual.' : 'Clique em UPLOAD na aba Código para enviar ao chaveiro virtual.') : 'Clique em UPLOAD na aba Código para enviar ao chaveiro virtual.';
      out.append(l1, l2);
    }
    ui.logTerminal('IA gerou um novo comportamento para o pet.');
    ui.adicionarMsgChat('ai', typeof I18N!=='undefined' ? (I18N.lang==='en' ? 'Here is generated code for you! It was placed in the Code tab. Click UPLOAD to send to the virtual keychain.' : I18N.lang==='es-ES' ? '¡Aquí tienes un código generado! Ya se colocó en la pestaña Código. Haz clic en UPLOAD para enviarlo al llavero virtual.' : 'Aqui está um código gerado para você! Ele já foi colocado na aba Código. Clique em UPLOAD para enviar ao chaveiro virtual.') : 'Aqui está um código gerado para você! Ele já foi colocado na aba Código. Clique em UPLOAD para enviar ao chaveiro virtual.');
    ui.mostrarNotificacao('Código gerado pela IA! Veja a aba Código.', 'sucesso');
  },

  limparChat() {
    const chat = document.getElementById('chatMessages');
    if (!chat) return;
    chat.textContent = '';
    ui.adicionarMsgChat('ai', 'Chat limpo. Em que posso ajudar?');
  }
};

window.app = app;
document.addEventListener('DOMContentLoaded', () => app.init());
