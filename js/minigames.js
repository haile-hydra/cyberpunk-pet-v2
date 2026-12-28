/* ============================================================
   CYBERPUNK PET v2 - Mini games (acessíveis: pausa, modo calmo)
   ============================================================ */
const MiniGames = {
  active: null,

  stop() {
    if (this.active && this.active.stop) this.active.stop();
    this.active = null;
  },

  launch(name, opts = {}) {
    this.stop();
    if (name === 'catch') this.active = this._catch(opts);
    if (name === 'memory') this.active = this._memory(opts);
    return this.active;
  },

  _catch(opts) {
    const wrap = opts.container;
    const tr = (key, fallback) => (typeof t === 'function' ? t(key) : fallback);
    let calm = opts.calm !== undefined ? !!opts.calm : (typeof gameState !== 'undefined' && gameState && gameState.settings && gameState.settings.simpleMode !== false);
    wrap.innerHTML = `
      <div class="mg-hud">
        <span aria-label="${tr('mg.score', 'Pontos')}">⚡ <span id="mgScore">0</span></span>
        <span aria-label="${tr('mg.time', 'Tempo')}">⏱ <span id="mgTime">30</span>s</span>
        <span aria-label="${tr('mg.lives', 'Vidas')}">❤️ <span id="mgLives">3</span></span>
      </div>
      <div class="mg-canvas-wrap"><canvas id="mgCanvas" class="mg-canvas" width="600" height="320" aria-label="${tr('mg.catch.name', 'Neon Catch')}"></canvas></div>
      <div class="mg-controls">
        <button type="button" id="mgLeft" class="mg-pad-btn" aria-label="${tr('mg.left', 'Mover para a esquerda')}">◀</button>
        <button type="button" id="mgRight" class="mg-pad-btn" aria-label="${tr('mg.right', 'Mover para a direita')}">▶</button>
        <button type="button" id="mgPause" class="mg-tool-btn" aria-pressed="false" aria-label="${tr('mg.pauseAria', 'Pausar ou continuar o jogo')}">${tr('mg.pause', 'Pausar')}</button>
        <button type="button" id="mgCalm" class="mg-tool-btn" aria-pressed="${calm ? 'true' : 'false'}" aria-label="${tr('mg.calmAria', 'Alternar modo calmo sem reflexos')}">${tr('mg.calm', 'Modo calmo (sem reflexos)')}</button>
      </div>
      <p class="mg-hint" id="mgHint"></p>`;
    const canvas = wrap.querySelector('#mgCanvas');
    const ctx = canvas.getContext('2d');
    const scoreEl = wrap.querySelector('#mgScore');
    const timeEl = wrap.querySelector('#mgTime');
    const livesEl = wrap.querySelector('#mgLives');
    const hint = wrap.querySelector('#mgHint');
    const pauseBtn = wrap.querySelector('#mgPause');
    const calmBtn = wrap.querySelector('#mgCalm');
    const syncHint = () => {
      hint.textContent = calm ? tr('mg.catch.calmHint', 'Sem reflexos: pegue os pacotes no seu ritmo') : tr('mg.catch.hint', 'Use ◀ ▶ ou toque');
    };
    syncHint();
    let score = 0, time = 30, lives = 3, running = true, paused = false, ended = false, calmBonusDado = false;
    const player = { x: 270, w: 60, h: 14, y: 290 };
    const items = [];
    let left = false, right = false, spawn = 0, last = 0, raf = 0, timer = 0;

    function spawnItem() {
      const bad = Math.random() < (calm ? 0.2 : 0.28);
      const baseVy = calm ? 0.55 : 1.15;
      items.push({ x: 20 + Math.random() * 560, y: -10, vy: baseVy + Math.random() * baseVy + Math.min(1.2, score / 30), r: 12, bad });
    }
    function draw() {
      ctx.clearRect(0, 0, 600, 320);
      ctx.fillStyle = '#050812'; ctx.fillRect(0, 0, 600, 320);
      ctx.strokeStyle = 'rgba(0,243,255,0.08)';
      for (let x = 0; x < 600; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 320); ctx.stroke(); }
      ctx.fillStyle = '#00f3ff'; ctx.shadowColor = '#00f3ff'; ctx.shadowBlur = 12;
      ctx.fillRect(player.x, player.y, player.w, player.h);
      ctx.shadowBlur = 0;
      items.forEach(it => {
        ctx.beginPath(); ctx.fillStyle = it.bad ? '#ff3355' : '#ffd700';
        ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10;
        ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
        ctx.fillStyle = '#000'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(it.bad ? '!' : '$', it.x, it.y + 1);
      });
      if (paused && running) {
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, 600, 320);
        ctx.fillStyle = '#ffd700'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(tr('mg.paused', 'Pausado'), 300, 165);
      }
    }
    function end(win) {
      if (ended) return;
      ended = true; running = false; clearInterval(timer); cancelAnimationFrame(raf);
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku);
      document.removeEventListener('visibilitychange', onHide);
      draw();
      ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(0, 0, 600, 320);
      ctx.fillStyle = win ? '#0aff0a' : '#ff3355'; ctx.font = 'bold 28px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(win ? tr('mg.win', 'VOCÊ VENCEU!') : tr('mg.over', 'FIM DE JOGO'), 300, 150);
      ctx.fillStyle = '#fff'; ctx.font = '18px sans-serif'; ctx.fillText(`${tr('mg.score', 'Pontos')}: ${score}`, 300, 185);
      if (window.AudioSys) AudioSys.sfx(win ? 'win' : 'lose');
      if (opts.onEnd) opts.onEnd({ score, win });
    }
    function step(ts) {
      if (!running) return;
      const dt = Math.min(32, ts - last || 16); last = ts;
      if (paused) { draw(); raf = requestAnimationFrame(step); return; }
      const moveSpeed = calm ? 4 : 5;
      if (left) player.x -= moveSpeed * dt / 16;
      if (right) player.x += moveSpeed * dt / 16;
      player.x = Math.max(0, Math.min(600 - player.w, player.x));
      spawn -= dt;
      if (spawn <= 0) {
        spawnItem();
        const baseSpawn = calm ? 1500 : 900;
        spawn = baseSpawn - Math.min(calm ? 300 : 250, score * 8);
      }
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i]; it.y += it.vy * dt / 16;
        const hit = it.y + it.r >= player.y && it.y - it.r <= player.y + player.h && it.x >= player.x && it.x <= player.x + player.w;
        if (hit) {
          items.splice(i, 1);
          if (it.bad) {
            if (!calm) { lives--; livesEl.textContent = lives; }
            if (window.AudioSys) AudioSys.sfx('error');
            if (lives <= 0) { end(false); return; }
          } else {
            score++; scoreEl.textContent = score;
            if (window.AudioSys) AudioSys.sfx('coin');
          }
          continue;
        }
        if (it.y > 340) items.splice(i, 1);
      }
      draw(); raf = requestAnimationFrame(step);
    }
    function setPaused(v) {
      if (ended) return;
      paused = !!v;
      pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
      pauseBtn.textContent = paused ? tr('mg.resume', 'Continuar') : tr('mg.pause', 'Pausar');
      last = performance.now();
      draw();
    }
    timer = setInterval(() => {
      if (!running || paused) return;
      time--; timeEl.textContent = time;
      if (time <= 0) end(score >= 8);
    }, 1000);
    const kd = (e) => {
      if (e.key === 'ArrowLeft') { left = true; e.preventDefault(); }
      if (e.key === 'ArrowRight') { right = true; e.preventDefault(); }
      if (e.key === 'p' || e.key === 'P') { if (running) setPaused(!paused); }
    };
    const ku = (e) => {
      if (e.key === 'ArrowLeft') left = false;
      if (e.key === 'ArrowRight') right = false;
    };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    // Pausa quando a app vai para segundo plano: o relógio não pode continuar sozinho.
    const onHide = () => { if (document.hidden && running) { left = right = false; setPaused(true); } };
    document.addEventListener('visibilitychange', onHide);
    const btnL = wrap.querySelector('#mgLeft'), btnR = wrap.querySelector('#mgRight');
    const bindHold = (btn, setter) => {
      const down = (e) => { e.preventDefault(); setter(true); };
      const up = (e) => { e.preventDefault(); setter(false); };
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointerleave', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('click', (e) => {
        if (e.detail === 0) { // teclado (Enter/Espaço)
          player.x = Math.max(0, Math.min(600 - player.w, player.x + (btn === btnL ? -30 : 30)));
          draw();
        }
      });
    };
    bindHold(btnL, v => { left = v; });
    bindHold(btnR, v => { right = v; });
    pauseBtn.addEventListener('click', () => setPaused(!paused));
    calmBtn.addEventListener('click', () => {
      calm = !calm;
      calmBtn.setAttribute('aria-pressed', calm ? 'true' : 'false');
      syncHint();
      // Bônus de tempo do modo calmo: só uma vez por partida.
      if (calm && !calmBonusDado && time < 45) { calmBonusDado = true; time += 30; timeEl.textContent = time; }
      ui.mostrarNotificacao(calm ? tr('mg.calm.on', 'Modo calmo ligado') : tr('mg.calm.off', 'Modo calmo desligado'), 'info');
      draw();
    });
    raf = requestAnimationFrame(step);
    return {
      stop() {
        running = false; clearInterval(timer); cancelAnimationFrame(raf);
        window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku);
        document.removeEventListener('visibilitychange', onHide);
      }
    };
  },

  _memory(opts) {
    const wrap = opts.container;
    const tr = (key, fallback) => (typeof t === 'function' ? t(key) : fallback);
    let calm = opts.calm !== undefined ? !!opts.calm : (typeof gameState !== 'undefined' && gameState && gameState.settings && gameState.settings.simpleMode !== false);
    const icons = ['⚡', '💾', '🔮', '🧬'];
    wrap.innerHTML = `
      <div class="mg-hud">
        <span>${tr('mg.round', 'Rodada')}: <span id="mgRound">1</span>/5</span>
        <span>${tr('mg.score', 'Pontos')}: <span id="mgScore">0</span></span>
      </div>
      <div id="mgMemGrid" class="mg-mem-grid"></div>
      <div class="mg-mem-tools">
        <button type="button" id="mgPause" class="mg-tool-btn" aria-pressed="false" aria-label="${tr('mg.pauseAria', 'Pausar ou continuar o jogo')}">${tr('mg.pause', 'Pausar')}</button>
        <button type="button" id="mgCalm" class="mg-tool-btn" aria-pressed="${calm ? 'true' : 'false'}" aria-label="${tr('mg.calmAria', 'Alternar modo calmo sem reflexos')}">${tr('mg.calm', 'Modo calmo (sem reflexos)')}</button>
      </div>
      <p class="mg-hint" id="mgMsg" aria-live="polite"></p>`;
    const grid = wrap.querySelector('#mgMemGrid');
    const roundEl = wrap.querySelector('#mgRound');
    const scoreEl = wrap.querySelector('#mgScore');
    const msg = wrap.querySelector('#mgMsg');
    const pauseBtn = wrap.querySelector('#mgPause');
    const calmBtn = wrap.querySelector('#mgCalm');
    let seq = [], input = [], round = 1, score = 0, locked = true, over = false, paused = false;
    let phase = 'starting'; // starting | between | showing | input
    let seqTimer = null, nextTimer = null, flashTimers = [];
    const buttons = icons.map((ic, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mg-mem-btn';
      b.textContent = ic;
      b.setAttribute('aria-label', tr('mg.mem.btn', 'Botão {n}').replace('{n}', String(i + 1)) + ' ' + ic);
      b.addEventListener('click', () => press(i));
      grid.appendChild(b); return b;
    });
    const clearTimers = () => {
      if (seqTimer) { clearInterval(seqTimer); seqTimer = null; }
      if (nextTimer) { clearTimeout(nextTimer); nextTimer = null; }
      flashTimers.forEach(x => clearTimeout(x)); flashTimers = [];
      buttons.forEach(b => { b.classList.remove('flash'); b.style.boxShadow = ''; });
    };
    function flash(i) {
      const b = buttons[i];
      if (!b) return;
      b.classList.add('flash');
      if (window.AudioSys) AudioSys.tone(300 + i * 120, 0.12, 'sine', 0.1);
      flashTimers.push(setTimeout(() => { b.classList.remove('flash'); }, calm ? 520 : 380));
    }
    function agendarProxima(delay, fase) {
      if (nextTimer) { clearTimeout(nextTimer); nextTimer = null; }
      phase = fase;
      nextTimer = setTimeout(() => {
        nextTimer = null;
        if (!paused && !over) nextRound();
      }, delay);
    }
    function playSeq() {
      locked = true; input = [];
      phase = 'showing';
      clearTimers();
      msg.textContent = tr('mg.mem.watch', 'Observe...');
      const stepMs = calm ? 1050 : 760;
      let i = 0;
      seqTimer = setInterval(() => {
        if (paused || over) return;
        flash(seq[i]); i++;
        if (i >= seq.length) {
          clearInterval(seqTimer); seqTimer = null;
          if (!paused && !over) {
            locked = false; phase = 'input';
            msg.textContent = tr('mg.mem.go', 'Sua vez!');
          }
        }
      }, stepMs);
    }
    function nextRound() {
      if (over) return;
      seq.push(Math.floor(Math.random() * 4));
      roundEl.textContent = round;
      playSeq();
    }
    function setPaused(v) {
      if (over) return;
      paused = !!v;
      pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
      pauseBtn.textContent = paused ? tr('mg.resume', 'Continuar') : tr('mg.pause', 'Pausar');
      if (paused) {
        clearTimers();
        locked = true;
        msg.textContent = tr('mg.paused', 'Pausado');
      } else if (phase === 'showing') {
        playSeq(); // pausou no meio da sequência: recomeça a mesma rodada
      } else if (phase === 'starting') {
        msg.textContent = tr('mg.mem.ready', 'Prepare-se...');
        agendarProxima(700, 'starting');
      } else if (phase === 'between') {
        locked = true;
        msg.textContent = tr('mg.mem.go', 'Sua vez!');
        agendarProxima(calm ? 1000 : 750, 'between');
      } else {
        locked = false;
        msg.textContent = tr('mg.mem.go', 'Sua vez!');
      }
    }
    function press(i) {
      if (locked || over || paused) return;
      flash(i); input.push(i);
      const idx = input.length - 1;
      if (input[idx] !== seq[idx]) {
        over = true; locked = true; clearTimers();
        msg.textContent = tr('mg.over', 'FIM DE JOGO');
        if (window.AudioSys) AudioSys.sfx('lose');
        if (opts.onEnd) opts.onEnd({ score, win: false });
        return;
      }
      if (input.length === seq.length) {
        score += round * 10; scoreEl.textContent = score; round++;
        if (round > 5) {
          over = true; locked = true; clearTimers();
          msg.textContent = tr('mg.win', 'VOCÊ VENCEU!');
          if (window.AudioSys) AudioSys.sfx('win');
          if (opts.onEnd) opts.onEnd({ score, win: true });
          return;
        }
        locked = true; msg.textContent = tr('mg.mem.go', 'Sua vez!');
        agendarProxima(calm ? 1000 : 750, 'between');
      }
    }
    pauseBtn.addEventListener('click', () => setPaused(!paused));
    calmBtn.addEventListener('click', () => {
      calm = !calm;
      calmBtn.setAttribute('aria-pressed', calm ? 'true' : 'false');
      ui.mostrarNotificacao(calm ? tr('mg.calm.on', 'Modo calmo ligado') : tr('mg.calm.off', 'Modo calmo desligado'), 'info');
      if (!paused && !over && phase === 'showing') playSeq();
    });
    msg.textContent = tr('mg.mem.ready', 'Prepare-se...');
    agendarProxima(700, 'starting');
    return {
      stop() {
        over = true; paused = true; clearTimers();
      }
    };
  }
};
window.MiniGames = MiniGames;
