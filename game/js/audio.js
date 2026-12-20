// audio.js — everything synthesized, nothing downloaded: a puttering
// rotary engine, canyon wind, ring chimes that climb with the combo,
// a tower chord, and the thud you feel in your teeth.

export function createAudio() {
  let ctx = null, master = null, engine = null, wind = null, muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch { return false; }
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.8;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp); comp.connect(ctx.destination);
    startEngine(); startWind();
    return true;
  }

  function noiseBuffer() {
    const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { last = (last + (Math.random() * 2 - 1) * 0.24) * 0.96; d[i] = last * 2.4; }
    return b;
  }

  function startEngine() {
    const osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 62;
    const sub = ctx.createOscillator(); sub.type = 'square'; sub.frequency.value = 31;
    const putter = ctx.createOscillator(); putter.type = 'sine'; putter.frequency.value = 12.5;
    const putterGain = ctx.createGain(); putterGain.gain.value = 0.5;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420; filter.Q.value = 2.2;
    const gain = ctx.createGain(); gain.gain.value = 0;
    const am = ctx.createGain(); am.gain.value = 0.72;
    putter.connect(putterGain); putterGain.connect(am.gain);
    osc.connect(filter); sub.connect(filter); filter.connect(am); am.connect(gain); gain.connect(master);
    osc.start(); sub.start(); putter.start();
    engine = { osc, sub, putter, filter, gain };
  }

  function startWind() {
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(); src.loop = true;
    const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 640; filter.Q.value = 0.55;
    const gain = ctx.createGain(); gain.gain.value = 0;
    src.connect(filter); filter.connect(gain); gain.connect(master);
    src.start();
    wind = { filter, gain };
  }

  function tone(freq, { type = 'sine', at = 0, dur = 0.7, vol = 0.22, slide = 0 } = {}) {
    if (!ctx) return;
    const t0 = ctx.currentTime + at;
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0004, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  function bell(freq, at = 0, vol = 0.2) {
    tone(freq, { at, dur: 1.5, vol });
    tone(freq * 2.76, { at, dur: 0.7, vol: vol * 0.42 });
    tone(freq * 5.4, { at, dur: 0.28, vol: vol * 0.16 });
  }

  return {
    unlock: ensure,
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.linearRampToValueAtTime(muted ? 0 : 0.8, ctx.currentTime + 0.1);
      return muted;
    },
    // Called every frame while flying; silence when you are not.
    flight(plane, flying) {
      if (!ctx || !engine) return;
      const t = ctx.currentTime;
      const rpm = 46 + plane.throttle * 58 + (plane.speed - 330) * 0.03;
      engine.osc.frequency.setTargetAtTime(rpm, t, 0.09);
      engine.sub.frequency.setTargetAtTime(rpm / 2, t, 0.09);
      engine.putter.frequency.setTargetAtTime(rpm / 5, t, 0.09);
      engine.filter.frequency.setTargetAtTime(320 + plane.throttle * 620, t, 0.1);
      engine.gain.gain.setTargetAtTime(flying ? 0.055 + plane.throttle * 0.075 : 0, t, 0.16);
      wind.gain.gain.setTargetAtTime(flying ? Math.max(0, (plane.speed - 190) / 340) * 0.16 : 0, t, 0.2);
      wind.filter.frequency.setTargetAtTime(420 + plane.speed * 1.5, t, 0.2);
    },
    ring(combo, centred) {
      if (!ensure()) return;
      const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19];
      const base = 523.25 * Math.pow(2, scale[Math.min(combo, 8)] / 12);
      bell(base, 0, 0.22);
      bell(base * 1.5, 0.055, 0.13);
      if (centred) { bell(base * 2, 0.11, 0.16); tone(base * 3, { at: 0.16, dur: 0.9, vol: 0.07 }); }
    },
    miss() { if (ensure()) tone(196, { type: 'triangle', dur: 0.4, vol: 0.10, slide: 0.82 }); },
    beacon() {
      if (!ensure()) return;
      [261.63, 329.63, 392, 523.25, 783.99].forEach((f, i) => bell(f, i * 0.09, 0.20 - i * 0.02));
      tone(130.81, { type: 'triangle', dur: 2.4, vol: 0.16 });
    },
    scrape() {
      if (!ctx) return;
      const src = ctx.createBufferSource(); src.buffer = noiseBuffer();
      const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1500;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.20, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0004, ctx.currentTime + 0.42);
      src.connect(f); f.connect(g); g.connect(master); src.start(); src.stop(ctx.currentTime + 0.5);
      tone(74, { type: 'sine', dur: 0.5, vol: 0.30, slide: 0.6 });
    },
    stall() { if (ctx) tone(880, { type: 'square', dur: 0.12, vol: 0.045 }); },
    fanfare(won) {
      if (!ensure()) return;
      const notes = won ? [392, 523.25, 659.25, 783.99, 1046.5] : [392, 329.63, 261.63, 196];
      notes.forEach((f, i) => bell(f, i * 0.15, 0.19));
      if (won) [261.63, 329.63, 392].forEach(f => tone(f, { type: 'triangle', at: 0.6, dur: 2.6, vol: 0.10 }));
    },
    click() { if (ensure()) bell(880, 0, 0.09); },
  };
}
