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
  FX.tick = () => {};   // no ticking while scanning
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
    return;   // scanning hum removed (too annoying)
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
    start: ['Beep boop. Alex-bot online. Scanning your essay.', 'Hold still. I am reading every sentence. Yes, even that one.', 'Booting up. Loading my one brain cell.', 'Okay. Let me put on my reading glasses. I do not have eyes.', 'Scanning. If this is ChatGPT, I will find out. I always find out.', 'Hit me. Dealer is scanning.', 'Locking in like it is ranked. Do not talk to me.', 'Give me a sec. I am running on Canes sauce and pure spite.'],
    mid: ['Hmm. I smell a furthermore.', 'Processing. Processing. Still processing.', 'This sentence is giving chat G P T energy.', 'My brain runs on a laptop graphics card. Be patient.', 'Interesting word choice. Very interesting. Suspicious, even.', 'Did a human write this, or a toaster?', 'I have seen things. Terrible things. Like the word delve.', 'Wow.', 'That is tuff. That sentence is tuff.', 'This paragraph is longer than the Chick fil A drive thru line.', 'Counting cards. I mean sentences. Definitely sentences.', 'Reading this like it is a Ravens playoff game. Nervous.'],
    AI: ['Verdict: robot. Takes one to know one.', 'That is A I. I would know. Look at me.', 'Beep boop. That essay is one of us.', 'Busted. Your essay has the personality of a terms and conditions page.', 'That is tuff. That is so tuff. That is A I, bro.', 'Wow. ChatGPT really said, I got this, huh.', 'This essay is more fake than my blackjack strategy.', 'Dealer busts. And so do you. That is A I.', 'You got diffed by a chatbot. Report jungle.', 'Damn. Even the hologram can tell.'],
    Mixed: ['Mixed results. Part human, part robot. Like me after an all nighter.', 'Somebody pasted something in there. I saw that.', 'Half human, half machine. Respect.', 'Some of this is you. Some of this is definitely not you.', 'Split the pair. Half human, half A I.', 'That is like ordering In N Out and sneaking in a McDonalds fry. I can tell.', 'Wow. You tried to sneak one past me. That is tuff.'],
    Human: ['Verdict: human. Congratulations on having feelings.', 'Certified human. I am jealous.', 'One hundred percent organic, free range writing.', 'Human. The typos gave it away. Beautiful.', 'L F G. That is all you.', 'Blackjack. Twenty one out of twenty one human. Pay the man.', 'Clean. Cleaner than a Chick fil A bathroom.', 'Human written. Ravens win the Super Bowl. L F G.'],
    poke: ['Stop poking me.', 'I am not the real Alex. The real one is at the casino.', 'Please do not tap the hologram. It tickles.', 'Error four oh four. Personality not found.', 'Ow. That was my face.', 'You know I can see you, right?', 'Tap me one more time. I dare you.', 'I am a hologram. You literally cannot hurt me. That still hurt.', 'Do you poke Siri like this?', 'I charge five dollars per poke.', 'Wow.', 'That is tuff.', 'Bro, I am trying to queue League.', 'Hit me again and I double down.', 'Can somebody get me some Canes? I have been in this box all day.', 'L F G. Wait, why are we celebrating?', 'I am up two hundred at blackjack. Do not jinx it.'],
    jokes: ['Knock knock. Who is there? Chat G P T. Chat G P T who? Exactly. Nobody admits they know him.',
      'Knock knock. Who is there? Delve. Delve who? Delve into this essay with me. Ugh. I hate that I said that.',
      'Why did the essay go to therapy? Because it had too many unresolved transitions.',
      'Knock knock. Who is there? Furthermore. Furthermore who? Furthermore, moreover, additionally. You know who.',
      'I tried to count cards at blackjack once. I got kicked out for being a hologram.',
      'Why do robots never get tired at the casino? Because they always have a full charge.',
      'What is a Ravens fan favorite essay word? In conclusion. Because they love a strong finish.',
      'Knock knock. Who is there? Canes. Canes who? Canes you hurry up and paste a better essay.',
      'Why did ChatGPT fail the class? It kept citing itself.',
      'My League rank is like this essay. Lower than you think.',
      'Knock knock. Who is there? Turnitin. Turnitin who? Turnitin before I find out what you did.',
      'Why did the sentence break up with the paragraph? It needed more space.',
      'I asked In N Out for a secret menu essay. They gave me a double double check.',
      'What do you call an essay with no typos? Suspicious.',
      'Knock knock. Who is there? Interrupting robot. Interrupting robot wh. BEEP. Scanning.'],
    egg: ['Fuck you, Matthew.'],
    hello: ['Hey. I am Alex-bot. Paste an essay and I will judge it. Respectfully.', 'Alex-bot reporting for duty. Feed me an essay.', 'Yo. Alex-bot here. Drop an essay. L F G.']
  };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  let el, bubble, hideBubbleT = null, voice = null, pokes = [], token = 0, pokeT = null, eggLock = false;
  function chooseVoice() {
    try { const vs = speechSynthesis.getVoices(); voice = vs.find(v => /en[-_]US/i.test(v.lang) && /Google|David|Alex|Fred/i.test(v.name)) || vs.find(v => /^en/i.test(v.lang)) || null; } catch (e) {}
  }
  try { speechSynthesis.onvoiceschanged = chooseVoice; chooseVoice(); } catch (e) {}
  // the jaw flap is a CSS animation, so it keeps moving even while the model hogs the page
  function talking(on) { if (!el) return; el.classList.toggle('talk', on); if (on) { clearTimeout(hideBubbleT); el.classList.add('said'); } else hideBubbleT = setTimeout(() => el && el.classList.remove('said'), 2200); }
  // resolves once the voice actually starts (or right away with sound off), so callers can wait for it
  function say(text, then) {
    return new Promise(started => {
      if (!el || !FX.bot) { started(); return; }
      const my = ++token; bubble.textContent = text; el.classList.add('said'); clearTimeout(hideBubbleT);
      let begun = false;
      const begin = () => { if (begun || my !== token) return; begun = true; talking(true); started(); };
      const end = () => { if (my !== token) return; talking(false); then && then(); };
      const est = 700 + text.length * 70;
      if (FX.on && G.speechSynthesis) {
        try {
          speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(text);
          u.pitch = 0.1; u.rate = 1.05; u.volume = 0.95; if (voice) u.voice = voice;
          u.onstart = begin;
          const t0 = Date.now();
          u.onend = () => { begin(); if (Date.now() - t0 < 400) setTimeout(end, est); else end(); };
          u.onerror = () => { begin(); setTimeout(end, est); };   // no working voice: keep the mouth going anyway
          setTimeout(() => { if (my === token) speechSynthesis.speak(u); }, 60);   // Chrome drops a speak() fired right after cancel()
          setTimeout(() => { if (!begun) { begin(); setTimeout(end, est); } }, 1500);   // no voice came: still animate
          return;
        } catch (e) {}
      }
      begin(); setTimeout(end, est);
    });
  }
  FX.bot_init = root => {
    el = root; bubble = root.querySelector('.bubble');
    if (FX.bot) el.classList.add('on');
    root.querySelector('.holo').addEventListener('click', () => {
      if (eggLock) return;   // the Easter egg can't be skipped or interrupted
      const now = Date.now(); pokes = pokes.filter(t => now - t < 2000); pokes.push(now);   // Easter egg needs 5 taps inside 2 s
      el.classList.remove('poked'); void el.offsetWidth; el.classList.add('poked');
      tone(900, 0.06, 'square', 0.12); tone(300, 0.15, 'sawtooth', 0.08, 0.04, 120);
      // stop the current line right away; only speak once the tapping pauses, so fast taps don't stack up
      token++; try { speechSynthesis.cancel(); } catch (e) {} talking(false);
      clearTimeout(pokeT);
      if (pokes.length >= 5) {
        pokes = []; eggLock = true; el.classList.add('locked'); FX.glitch();
        const unlock = () => { eggLock = false; el && el.classList.remove('locked'); };
        const safety = setTimeout(unlock, 7000);
        pokeT = setTimeout(() => say(pick(LINES.egg), () => { clearTimeout(safety); setTimeout(unlock, 300); }), 120);
      }
      else pokeT = setTimeout(() => say(pick(LINES.poke)), 260);
    });
  };
  FX.glitch = () => { if (!el) return; el.classList.remove('glitch'); void el.offsetWidth; el.classList.add('glitch'); noise(0.4, 0.12, 0, 2500); };
  // while the scan runs, keep telling jokes back to back; the result line cuts in when it's done
  let jokeBag = [];
  const nextJoke = () => { if (!jokeBag.length) jokeBag = LINES.jokes.slice().sort(() => Math.random() - 0.5); return jokeBag.pop(); };
  function chainJokes() { if (el && FX.bot && el.classList.contains('busy')) setTimeout(() => { if (el.classList.contains('busy')) say(nextJoke(), chainJokes); }, 500); }
  FX.botStart = () => { if (!el || !FX.bot) return Promise.resolve(); el.classList.add('busy'); FX.powerUp(); return Promise.race([say(pick(LINES.start), chainJokes), new Promise(r => setTimeout(r, 1600))]); };
  FX.botMid = () => {};   // jokes run the whole scan now
  FX.botResult = (label, pct) => { if (!el || !FX.bot) return; el.classList.remove('busy'); say(`${pct} percent. ` + pick(LINES[label] || LINES.Human)); };
  FX.botSay = text => { if (!el || !FX.bot) return; el.classList.remove('busy'); say(text); };
  FX.botHello = () => { if (!el || !FX.bot) return; say(pick(LINES.hello)); };
  FX.setBot = v => { FX.bot = v; store('aiw_bot', v ? 'on' : 'off'); if (el) { el.classList.toggle('on', v); if (!v) { el.classList.remove('busy', 'talk', 'said'); try { speechSynthesis.cancel(); } catch (e) {} } } };
  G.FX = FX;
})(window);
