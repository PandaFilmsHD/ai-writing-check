// Sound effects (synthesized live with Web Audio, no files) + Alex-bot, the talking hologram.
(function (G) {
  let ctx = null, master = null, hum = null;
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  const FX = { on: store('aiw_sound') !== 'off', bot: store('aiw_bot') !== 'off' };
  function ac() {
    if (!FX.on) return null;
    if (!ctx) { try { ctx = new (G.AudioContext || G.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = 0.32; master.connect(ctx.destination); } catch (e) { return null; } }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(f, dur, type = 'sine', vol = 0.5, when = 0, glideTo = null) {
    const c = ac(); if (!c) return;
    const t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol = 0.2, when = 0, hp = 1500) {
    const c = ac(); if (!c) return;
    const t = c.currentTime + when, b = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = b; f.type = 'highpass'; f.frequency.value = hp;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(master); s.start(t);
  }
  FX.click = () => tone(1400, 0.05, 'square', 0.15);
  FX.tick = p => tone(600 + 900 * (p || 0), 0.04, 'triangle', 0.18);
  FX.ping = i => tone(1800 + (i % 5) * 120, 0.09, 'sine', 0.12);
  FX.count = () => tone(2200, 0.02, 'square', 0.05);
  FX.upload = () => { tone(500, 0.12, 'sine', 0.3, 0, 900); tone(900, 0.12, 'sine', 0.25, 0.1, 1400); };
  FX.human = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.35, i * 0.09));
  FX.mixed = () => { tone(660, 0.18, 'square', 0.18); tone(520, 0.3, 'square', 0.18, 0.18); };
  FX.ai = () => { for (let i = 0; i < 3; i++) tone(420, 0.22, 'sawtooth', 0.22, i * 0.26, 260); };
  FX.unlock = () => { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.22, 'triangle', 0.32, i * 0.07)); noise(0.25, 0.06, 0.25, 5000); };
  FX.deny = () => { tone(140, 0.32, 'sawtooth', 0.3); tone(110, 0.36, 'square', 0.18, 0.04); };
  FX.powerUp = () => { tone(120, 0.5, 'sawtooth', 0.12, 0, 900); noise(0.35, 0.08, 0, 3000); tone(1200, 0.12, 'sine', 0.2, 0.45); };
  FX.humStart = () => {
    const c = ac(); if (!c || hum) return;
    const o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.value = 72; l.frequency.value = 5; lg.gain.value = 6; l.connect(lg).connect(o.frequency);
    f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0.0001; g.gain.exponentialRampToValueAtTime(0.06, c.currentTime + 0.3);
    o.connect(f).connect(g).connect(master); o.start(); l.start(); hum = { o, l, g };
  };
  FX.humStop = () => { if (!hum || !ctx) return; const h = hum; hum = null; h.g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25); setTimeout(() => { try { h.o.stop(); h.l.stop(); } catch (e) {} }, 400); };
  FX.setOn = v => { FX.on = v; store('aiw_sound', v ? 'on' : 'off'); if (!v) { FX.humStop(); try { speechSynthesis.cancel(); } catch (e) {} } };

  // ---------- Alex-bot ----------
  const LINES = {
    start: ['Beep boop. Alex-bot online. Scanning your essay.', 'Hold still. I am reading every sentence. Yes, even that one.', 'Initiating vibe check. Please do not touch the essay.', 'Booting up. Loading my one brain cell.'],
    mid: ['Hmm. I smell a furthermore.', 'Processing. Processing. Still processing.', 'This sentence is giving chat G P T energy.', 'Calculating. My brain runs on a laptop graphics card.', 'Interesting word choice. Very interesting. Suspicious, even.'],
    AI: ['Verdict: robot. Takes one to know one.', 'That is A I. I would know. Look at me.', 'Beep boop. That essay is one of us.'],
    Mixed: ['Mixed results. Part human, part robot. Like me after an all nighter.', 'Somebody pasted something in there. I saw that.', 'Half human, half machine. Respect.'],
    Human: ['Verdict: human. Congratulations on having feelings.', 'Certified human. I am jealous.', 'One hundred percent organic, free range writing.'],
    poke: ['Stop poking me.', 'I am not the real Alex. The real one is playing video games.', 'Please do not tap the hologram. It tickles.', 'Error four oh four. Personality not found.'],
    hello: ['Hey. I am Alex-bot. Paste an essay and I will judge it. Respectfully.']
  };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  let el, bubble, flapT = null, hideT = null, speaking = false, voice = null;
  function chooseVoice() {
    try { const vs = speechSynthesis.getVoices(); voice = vs.find(v => /en[-_]US/i.test(v.lang) && /Google|David|Alex|Fred/i.test(v.name)) || vs.find(v => /^en/i.test(v.lang)) || null; } catch (e) {}
  }
  try { speechSynthesis.onvoiceschanged = chooseVoice; chooseVoice(); } catch (e) {}
  function jaw(open) { if (el) el.style.setProperty('--jaw', open.toFixed(2)); }
  function flap(on) {
    clearInterval(flapT); jaw(0);
    if (on) flapT = setInterval(() => { jaw(Math.random() < 0.25 ? 0 : 0.35 + Math.random() * 0.65); if (FX.on && Math.random() < 0.5) tone(160 + Math.random() * 260, 0.06, 'square', 0.035); }, 95);
  }
  function show() {
    if (!el || !FX.bot) return;
    clearTimeout(hideT);
    if (!el.classList.contains('on')) { el.classList.add('on'); FX.powerUp(); }
  }
  function hideSoon(ms) { clearTimeout(hideT); hideT = setTimeout(() => { if (!speaking && el) el.classList.remove('on', 'busy'); }, ms); }
  function say(text, then) {
    if (!el || !FX.bot) return;
    show(); bubble.textContent = text; el.classList.add('talk');
    const done = () => { speaking = false; flap(false); el.classList.remove('talk'); then && then(); };
    speaking = true; flap(true);
    const fallback = setTimeout(done, 900 + text.length * 62);
    if (FX.on && G.speechSynthesis) {
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.pitch = 0.1; u.rate = 1.05; u.volume = 0.9; if (voice) u.voice = voice;
        u.onboundary = () => jaw(1);
        u.onend = () => { clearTimeout(fallback); done(); };
        speechSynthesis.speak(u);
      } catch (e) {}
    }
  }
  FX.bot_init = root => {
    el = root; bubble = root.querySelector('.bubble');
    root.querySelector('.holo').addEventListener('click', () => { FX.click(); say(pick(LINES.poke), () => hideSoon(2500)); });
  };
  FX.botStart = () => { if (!el || !FX.bot) return; el.classList.add('busy'); say(pick(LINES.start)); };
  FX.botMid = () => { if (!el || !FX.bot || speaking) return; say(pick(LINES.mid)); };
  FX.botResult = (label, pct) => { if (!el || !FX.bot) return; el.classList.remove('busy'); say(`${pct} percent. ` + pick(LINES[label] || LINES.Human), () => hideSoon(3500)); };
  FX.botHello = () => { if (!el || !FX.bot) return; say(LINES.hello[0], () => hideSoon(2500)); };
  FX.setBot = v => { FX.bot = v; store('aiw_bot', v ? 'on' : 'off'); if (!v && el) { el.classList.remove('on', 'busy', 'talk'); flap(false); try { speechSynthesis.cancel(); } catch (e) {} } };
  G.FX = FX;
})(window);
