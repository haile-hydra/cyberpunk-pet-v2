/* ============================================================
   CYBERPUNK PET - Interface do Usuário
   ============================================================ */

/* Filtro básico de conteúdo inadequado (entrada e saída dos chats).
   Não substitui moderação profissional, mas evita os casos mais óbvios. */
const CONTEUDO_INADEQUADO_RE = /\b(sexo|sexual|porn[oô]|pornografia|nudes?|transar|puta|puto|putaria|merda|caralho|porra|foda|foder|fodase|idiota|imbecil|est[uú]pido|est[uú]pida|desgra[cç]ado|desgra[cç]ada|suic[ií]dio|suicidar|cortar os pulsos|automutila[cç][aã]o|assassinar|assassinato|arma de fogo|explosivo|bomba caseira|maconha|coca[ií]na|crack|hero[ií]na|fuck|fucking|shit|bitch|asshole|porn|nude|suicide|self[ -]?harm|kill (me|you|him|her|them)|cocaine|heroin|weapon|mierda|joder|pendejo|suicidio|autolesi[oó]n|matar-me|me matar)\b/i;

const ui = {
  _notifTimer: null,

  contemConteudoInadequado(texto) {
    const s = String(texto || '');
    if (!s.trim()) return false;
    try { return CONTEUDO_INADEQUADO_RE.test(s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')); }
    catch (e) { return CONTEUDO_INADEQUADO_RE.test(s); }
  },

  _registrarReporte(origem, texto) {
    const key = 'cp2:cyberpunkpet.reports.v1';
    let lista = [];
    try { lista = JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { lista = []; }
    if (!Array.isArray(lista)) lista = [];
    const lang = (typeof I18N !== 'undefined' && I18N.lang) ? I18N.lang : 'pt-BR';
    lista.push({
      ts: new Date().toISOString(),
      origem: origem || 'pet',
      texto: String(texto || '').slice(0, 500),
      lang
    });
    if (lista.length > 50) lista = lista.slice(-50);
    try { localStorage.setItem(key, JSON.stringify(lista)); } catch (e) {}
  },

  async anexarBotaoReportar(el, origem, texto) {
    if (!el) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'report-btn';
    const label = (typeof t === 'function') ? t('chat.report') : 'Reportar resposta';
    btn.textContent = '⚠ ' + label;
    btn.setAttribute('aria-label', label);
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const msg = (typeof t === 'function') ? t('report.message') : 'Reportar esta resposta como inadequada? Ela será escondida e guardada localmente para revisão.';
      const titulo = (typeof t === 'function') ? t('report.title') : 'Reportar resposta';
      const okLabel = (typeof t === 'function') ? t('report.ok') : 'Reportar';
      let ok = false;
      if (typeof app !== 'undefined' && app && typeof app.confirmar === 'function') {
        ok = await app.confirmar(titulo, msg, okLabel);
      } else if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
        ok = window.confirm(msg);
      }
      if (!ok) return;
      this._registrarReporte(origem, texto);
      el.classList.add('reportada');
      el.hidden = true;
      this.mostrarNotificacao((typeof t === 'function') ? t('report.done') : 'Resposta reportada e escondida.', 'info');
    });
    el.appendChild(btn);
  },

  logTerminal(msg, tipo = 'info') {
    const t = document.getElementById('terminalLog');
    if (!t) return;
    const d = document.createElement('div');
    d.className = 'terminal-line';
    const tag = document.createElement('span');
    tag.className = tipo === 'erro' ? 'log-erro' : tipo === 'ok' ? 'log-ok' : 'log-info';
    tag.textContent = tipo === 'erro' ? '[ERRO]' : tipo === 'aviso' ? '[AVISO]' : '[LOG]';
    d.appendChild(tag);
    d.appendChild(document.createTextNode(' ' + msg));
    t.appendChild(d);
    while (t.childElementCount > 100) t.removeChild(t.firstElementChild);
    t.scrollTop = t.scrollHeight;
  },

  adicionarLogPet(msg) {
    const log = document.getElementById('petLog');
    if (!log) return;
    const div = document.createElement('div');
    div.textContent = '[' + new Date().toLocaleTimeString('pt-BR', { hour12: false }) + '] ' + msg;
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
  },

  adicionarMsgChat(quem, texto) {
    const chat = document.getElementById('chatMessages');
    if (!chat) return;
    const div = document.createElement('div');
    div.className = 'chat-msg ' + (quem === 'user' ? 'user' : 'ai');
    const strong = document.createElement('strong');
    const lang = (typeof I18N!=='undefined' && I18N.lang) ? I18N.lang : 'pt-BR';
    const you = lang==='en' ? 'You:' : lang==='es-ES' ? 'Tú:' : lang==='fil' ? 'Ikaw:' : 'Você:';
    strong.textContent = quem === 'user' ? you : 'IA:';
    div.appendChild(strong);
    div.appendChild(document.createTextNode(' ' + texto));
    if (quem !== 'user') this.anexarBotaoReportar(div, 'assistente', texto);
    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;
  },

  mostrarNotificacao(msg, tipo = 'info') {
    let el = document.getElementById('notificacao');
    if (!el) {
      el = document.createElement('div');
      el.id = 'notificacao';
      el.className = 'notificacao';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.setAttribute('aria-atomic', 'true');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.className = 'notificacao ' + tipo + ' visivel';
    clearTimeout(this._notifTimer);
    this._notifTimer = setTimeout(() => { el.classList.remove('visivel'); }, 1800);
  },

  limparNotificacao() {
    const el = document.getElementById('notificacao');
    clearTimeout(this._notifTimer);
    this._notifTimer = null;
    if (el) el.classList.remove('visivel');
  }
};
