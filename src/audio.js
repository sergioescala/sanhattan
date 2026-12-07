export function createCityAudio({
  T,
  camera,
  state,
  roads,
  roadZ,
  wing,
  streetSlope,
  fleet,
  responseActive,
  rainLevel,
  getEventAudioState = () => ({ gust: 0, flood: 0, eclipse: 0, blackout: 0, heliStrength: 0, heliIdle: false }),
  clamp,
  sm,
  el,
  t,
  showToast
}) {
  const PI = Math.PI;
  const soundForward = new T.Vector3();
  const cityVolume = 0.65;
  let citySound = null;
  let soundWanted = false;

  function toneBus(ctx, master, freq, type = 'sine', harmonic = 1.5, harmonicGain = 0.14) {
    const tone = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const mix = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    tone.type = type;
    overtone.type = 'sine';
    tone.frequency.value = freq;
    overtone.frequency.value = freq * harmonic;
    mix.gain.value = harmonicGain;
    filter.type = 'lowpass';
    filter.frequency.value = 1750;
    gain.gain.value = 0;
    tone.connect(filter);
    overtone.connect(mix);
    mix.connect(filter);
    filter.connect(gain);
    const panNode = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (panNode) {
      gain.connect(panNode);
      panNode.connect(master);
    } else {
      gain.connect(master);
    }
    tone.start();
    overtone.start();
    return {
      gain: gain.gain,
      hz: tone.frequency,
      high: overtone.frequency,
      harmonic,
      pan: panNode?.pan,
      filter: filter.frequency
    };
  }

  function initCitySound() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) throw new Error('Web Audio unavailable');
    const ctx = new Audio();
    const master = ctx.createGain();
    master.gain.value = 0;
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -22;
    compressor.ratio.value = 4;
    master.connect(compressor);
    compressor.connect(ctx.destination);
    const buf = ctx.createBuffer(1, Math.round(ctx.sampleRate * 4), ctx.sampleRate);
    const a = buf.getChannelData(0);
    let r = 32985;
    for (let i = 0; i < a.length; i++) {
      r = (Math.imul(r, 1664525) + 1013904223) >>> 0;
      a[i] = (r / 2147483648 - 1) * 0.85;
    }

    function layer(type, hz, q, spatial = false) {
      const source = ctx.createBufferSource();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      source.buffer = buf;
      source.loop = true;
      filter.type = type;
      filter.frequency.value = hz;
      filter.Q.value = q;
      gain.gain.value = 0;
      source.connect(filter);
      filter.connect(gain);
      const panner = spatial && ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      if (panner) {
        gain.connect(panner);
        panner.connect(master);
      } else {
        gain.connect(master);
      }
      source.start(0, Math.random() * 3);
      return { gain: gain.gain, filter: filter.frequency, pan: panner?.pan };
    }

    const rumble = layer('lowpass', 145, 0.35);
    const rolling = layer('bandpass', 382, 0.7);
    const wash = layer('highpass', 920, 0.4);
    const pass = layer('bandpass', 240, 0.5, true);
    const wind = layer('bandpass', 520, 1.35);
    const quake = layer('lowpass', 72, 0.9);
    const rotor = layer('bandpass', 110, 1.1);
    const engine = toneBus(ctx, master, 94, 'triangle', 2.15, 0.36);
    const siren = toneBus(ctx, master, 690, 'triangle');
    const horn = toneBus(ctx, master, 385, 'triangle');
    const alarm = toneBus(ctx, master, 820, 'sine');
    return { ctx, master, buf, rumble, rolling, wash, pass, wind, quake, rotor, engine, siren, horn, alarm, sirenType: null, nextMix: 0 };
  }

  function setLabel() {
    const b = el('audio');
    if (!b) return;
    b.dataset.i = soundWanted ? 'audioOn' : 'audioOff';
    b.textContent = t(b.dataset.i);
    b.setAttribute('aria-pressed', soundWanted ? 'true' : 'false');
  }

  async function toggle() {
    if (soundWanted) {
      soundWanted = false;
      setLabel();
      if (citySound) citySound.master.gain.setTargetAtTime(0, citySound.ctx.currentTime, 0.07);
      return;
    }
    soundWanted = true;
    setLabel();
    try {
      citySound ??= initCitySound();
      const { ctx, master } = citySound;
      await ctx.resume();
      master.gain.setTargetAtTime(soundWanted && !document.hidden ? cityVolume : 0, ctx.currentTime, 0.13);
    } catch {
      soundWanted = false;
      setLabel();
      showToast('audioUnavailable');
    }
  }

  function mix() {
    if (!citySound || !soundWanted || document.hidden || citySound.ctx.state !== 'running') return;
    const { ctx, rumble, rolling, pass, wash, wind, quake, rotor, engine, siren, horn, alarm } = citySound;
    const now = ctx.currentTime;
    if (now < citySound.nextMix) return;
    citySound.nextMix = now + 0.035;
    const p = camera.position;
    const vehicles = state.density;
    const sim = state.real;
    const ev = getEventAudioState();
    const hush = (1 - 0.42 * (ev.eclipse || 0)) * (1 - 0.30 * (ev.blackout || 0));
    camera.getWorldDirection(soundForward);
    const pan = (node, x, z) => node.pan?.setTargetAtTime(clamp((-soundForward.z * x + soundForward.x * z) / Math.max(14, Math.hypot(x, z)), -0.88, 0.88), now, 0.105);
    const put = (node, g, hz, tau = 0.10) => {
      node.gain.setTargetAtTime(g, now, tau);
      if (hz !== undefined) {
        node.hz.setTargetAtTime(hz, now, 0.045);
        node.high.setTargetAtTime(hz * node.harmonic, now, 0.045);
      }
    };
    const close = 1 - sm(8, 245, p.y);
    const roadDistance = Math.min(...roads.map((_, r) => Math.abs(p.z - roadZ(p.x, r))));
    let best = null;
    let nearest = 140;
    let bestEmergency = null;
    let emDistance = 250;
    const loc = v => {
      const l = v.lane;
      return l.cross ? [wing(l.cx, v.p) + l.offset, v.p] : [v.p, roadZ(v.p, l.ri) + l.offset + (v.dock || 0)];
    };
    if (!state.paused && close > 0.03) {
      for (const v of fleet) {
        if (v.threshold > vehicles) continue;
        const [x, z] = loc(v);
        const dx = x - p.x;
        const dz = z - p.z;
        const d = Math.hypot(dx, dz, p.y);
        if (d < nearest && v.vel > 2.2) { nearest = d; best = { v, dx, dz }; }
        if (v.response && d < emDistance && responseActive(v, sim)) { emDistance = d; bestEmergency = { v, dx, dz }; }
      }
    }
    const approach = (obj, d) => {
      if (!obj) return 0;
      const { v, dx, dz } = obj;
      const l = v.lane;
      return -(dx * (l.cross ? streetSlope : 1) + dz * (l.cross ? 1 : (roadZ(v.p + 1, l.ri) - roadZ(v.p - 1, l.ri)) * 0.5)) * l.dir * v.vel / Math.max(6, d);
    };
    const motion = best ? sm(1.5, 10, best.v.vel) : 0;
    const near = best ? (1 - sm(6, 135, nearest)) * motion : 0;
    const heavy = best && (best.v.bus || best.v.response === 'fire');
    const speed = best?.v.vel || 0;
    rumble.gain.setTargetAtTime((0.026 + vehicles * (0.051 + close * 0.073) * (state.paused ? 0.42 : 1)) * hush, now, 0.19);
    rolling.gain.setTargetAtTime((0.020 + close * 0.135 * (1 - sm(14, 150, roadDistance))) * vehicles * (state.paused ? 0.33 : 1) * hush, now, 0.20);
    rolling.filter.setTargetAtTime(375 + 200 * close + 50 * Math.sin(sim * 0.73), now, 0.24);
    if (best) {
      pan(pass, best.dx, best.dz);
      pan(engine, best.dx, best.dz);
    }
    pass.gain.setTargetAtTime((heavy ? 0.34 : 0.28) * near * hush, now, 0.10);
    pass.filter.setTargetAtTime((heavy ? 270 : 375) + approach(best, nearest) * 4.2 + speed * 17, now, 0.14);
    put(engine, (heavy ? 0.068 : 0.050) * near * hush, (heavy ? 64 : 80) + speed * 3.2 + approach(best, nearest) * 0.84);
    engine.filter.setTargetAtTime(430 + 625 * near, now, 0.17);
    wash.gain.setTargetAtTime(rainLevel() * (0.016 + 0.058 * close) + (ev.flood || 0) * (0.028 + 0.045 * close), now, 0.20);

    // Wind gust & storm wind layer
    const windAmt = Math.max(ev.gust || 0, state.weather === 'storm' ? 0.45 : state.weather === 'heavy' ? 0.22 : 0);
    wind.gain.setTargetAtTime(windAmt * 0.14, now, 0.16);
    wind.filter.setTargetAtTime(380 + windAmt * 480 + 95 * Math.sin(sim * 1.9), now, 0.18);

    // Seismic sub-rumble during 27F shaking
    const swayAmt = clamp((state.sway || 0) * 0.55, 0, 1);
    quake.gain.setTargetAtTime(swayAmt * 0.34, now, 0.12);
    quake.filter.setTargetAtTime(52 + swayAmt * 42 + 12 * Math.sin(sim * 5.2), now, 0.10);

    // Helicopter rotor beat (Titanium helipad or 27F aerial support)
    const heliAmt = ev.heliStrength || 0;
    const bladeHz = ev.heliIdle ? 7.5 : 14.5;
    const chop = 0.52 + 0.48 * Math.sin(sim * 2 * PI * bladeHz);
    rotor.gain.setTargetAtTime(heliAmt * 0.19 * chop, now, 0.04);
    rotor.filter.setTargetAtTime(ev.heliIdle ? 88 : 132, now, 0.12);

    if (bestEmergency) {
      const { v, dx, dz } = bestEmergency;
      const kind = v.response;
      const f = kind === 'police'
        ? 710 + 400 * (0.5 + 0.5 * Math.sin((sim + v.phase) * 2 * PI * 1.55))
        : kind === 'ambulance'
          ? (0.5 + 0.5 * Math.sin(sim * 2 * PI * 1.12) > 0.5 ? 925 : 705)
          : 450 + 300 * (0.5 + 0.5 * Math.sin((sim + v.phase) * 2 * PI * 0.62));
      const q = (sim + v.phase) % 39;
      const edge = sm(3, 3.7, q) * (1 - sm(12, 13, q));
      const distanceGain = (1 - sm(20, 250, emDistance)) / (1 + emDistance / 83);
      citySound.sirenType = kind;
      pan(siren, dx, dz);
      siren.filter.setTargetAtTime(620 + 1350 * distanceGain, now, 0.18);
      put(siren, 0.09 * distanceGain * edge, f * clamp(1 + approach(bestEmergency, emDistance) / 322, 0.91, 1.09), 0.09);
    } else {
      citySound.sirenType = null;
      put(siren, 0);
    }

    const cx = wing(106, roadZ(106, 1));
    const cz = roadZ(106, 1);
    const hx = cx - p.x;
    const hz = cz - p.z;
    const honkDist = Math.hypot(hx, hz, p.y);
    const q = sim % 27;
    const beep = (a, b) => sm(a, a + 0.045, q) * (1 - sm(b, b + 0.085, q));
    pan(horn, hx, hz);
    put(horn, !state.paused ? vehicles * (1 - sm(12, 135, honkDist)) * 0.049 * (beep(6, 6.16) + beep(6.35, 6.48)) * hush : 0, 381, 0.034);

    const ax = 233 - p.x;
    const az = roadZ(233, 2) - p.z;
    const ad = Math.hypot(ax, az, p.y);
    const a = sim % 67;
    const quakeAlarm = swayAmt > 0.25 ? (Math.sin(sim * 2 * PI * 3.1) > 0 ? 0.038 * swayAmt : 0) : 0;
    const chirps = sm(18, 18.2, a) * (1 - sm(19.7, 20.3, a)) * (Math.sin(sim * 2 * PI * 2.2) > 0.12 ? 1 : 0);
    pan(alarm, ax, az);
    put(alarm, !state.paused ? Math.max(chirps * (1 - sm(13, 184, ad)) * 0.018, quakeAlarm) : 0, swayAmt > 0.25 ? 880 : 805, 0.047);
  }

  function thunder(delay) {
    if (!citySound || !soundWanted || document.hidden) return;
    const { ctx, buf, master } = citySound;
    if (ctx.state !== 'running') return;
    const now = ctx.currentTime + delay;
    const tone = ctx.createBufferSource();
    const low = ctx.createBiquadFilter();
    const g = ctx.createGain();
    tone.buffer = buf;
    tone.loop = true;
    low.type = 'lowpass';
    low.frequency.setValueAtTime(280, now);
    low.frequency.exponentialRampToValueAtTime(60, now + 2.6);
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(0.24 / (1 + delay * 0.17), now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.035, now + 1.15);
    g.gain.exponentialRampToValueAtTime(0.001, now + 3.8);
    tone.connect(low);
    low.connect(g);
    g.connect(master);
    tone.start(now, Math.random() * 3);
    tone.stop(now + 4.0);
    tone.onended = () => { tone.disconnect(); low.disconnect(); g.disconnect(); };
  }

  function handleVisibility() {
    if (citySound) {
      citySound.master.gain.setTargetAtTime(document.hidden || !soundWanted ? 0 : cityVolume, citySound.ctx.currentTime, 0.11);
    }
  }

  function diagnostics() {
    return {
      on: soundWanted,
      state: citySound?.ctx.state || 'idle',
      road: citySound?.rolling.gain.value || 0,
      rain: citySound?.wash.gain.value || 0,
      pass: citySound?.pass.gain.value || 0,
      engine: citySound?.engine.gain.value || 0,
      siren: citySound?.siren.gain.value || 0,
      sirenType: citySound?.sirenType || null,
      master: citySound?.master.gain.value || 0
    };
  }

  return { setLabel, toggle, mix, thunder, handleVisibility, diagnostics };
}
