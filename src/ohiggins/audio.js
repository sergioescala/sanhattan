export function createParkAudio({
  T,
  camera,
  state,
  getAudioState,
  rainLevel,
  clamp,
  sm,
  el,
  t,
  showToast
}) {
  const PI = Math.PI;
  const forward = new T.Vector3();
  const masterVolume = 0.62;
  let audio = null;
  let wanted = false;

  function toneBus(ctx, master, freq, type = 'sine', harmonic = 1.5, harmonicGain = 0.16) {
    const osc = ctx.createOscillator();
    const over = ctx.createOscillator();
    const mix = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = type;
    over.type = 'sine';
    osc.frequency.value = freq;
    over.frequency.value = freq * harmonic;
    mix.gain.value = harmonicGain;
    filter.type = 'lowpass';
    filter.frequency.value = 1400;
    gain.gain.value = 0;
    osc.connect(filter);
    over.connect(mix);
    mix.connect(filter);
    filter.connect(gain);
    const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (panner) {
      gain.connect(panner);
      panner.connect(master);
    } else {
      gain.connect(master);
    }
    osc.start();
    over.start();
    return {
      gain: gain.gain,
      hz: osc.frequency,
      high: over.frequency,
      harmonic,
      pan: panner?.pan,
      filter: filter.frequency
    };
  }

  function initSound() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) throw new Error('Web Audio unavailable');
    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20;
    comp.ratio.value = 4;
    master.connect(comp);
    comp.connect(ctx.destination);

    const buf = ctx.createBuffer(1, Math.round(ctx.sampleRate * 4), ctx.sampleRate);
    const data = buf.getChannelData(0);
    let seed = 48271;
    for (let i = 0; i < data.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      data[i] = (seed / 2147483648 - 1) * 0.85;
    }

    function noiseLayer(type, hz, q, spatial = false) {
      const src = ctx.createBufferSource();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      src.buffer = buf;
      src.loop = true;
      filter.type = type;
      filter.frequency.value = hz;
      filter.Q.value = q;
      gain.gain.value = 0;
      src.connect(filter);
      filter.connect(gain);
      const panner = spatial && ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      if (panner) {
        gain.connect(panner);
        panner.connect(master);
      } else {
        gain.connect(master);
      }
      src.start(0, Math.random() * 3);
      return { gain: gain.gain, filter: filter.frequency, pan: panner?.pan };
    }

    const highway = noiseLayer('lowpass', 180, 0.45, true);
    const breeze = noiseLayer('bandpass', 560, 0.9);
    const wash = noiseLayer('bandpass', 1100, 0.72);
    const railRoll = noiseLayer('bandpass', 290, 1.3, true);
    const coasterAir = noiseLayer('bandpass', 430, 1.1, true);
    const quake = noiseLayer('lowpass', 70, 0.95);
    const crowd = noiseLayer('bandpass', 620, 0.8, true);
    const rotor = noiseLayer('bandpass', 112, 1.15);
    const jetRoar = noiseLayer('bandpass', 360, 0.75);

    const metroMotor = toneBus(ctx, master, 118, 'triangle', 1.98, 0.24);
    const metroChime = toneBus(ctx, master, 587, 'sine', 1.25, 0.2);
    const stageBass = toneBus(ctx, master, 58, 'triangle', 2.0, 0.28);

    return {
      ctx,
      master,
      buf,
      highway,
      breeze,
      wash,
      railRoll,
      coasterAir,
      quake,
      crowd,
      rotor,
      jetRoar,
      metroMotor,
      metroChime,
      stageBass,
      nextMix: 0
    };
  }

  function setLabel() {
    const btn = el('audio');
    if (!btn) return;
    btn.dataset.i = wanted ? 'audioOn' : 'audioOff';
    btn.textContent = t(btn.dataset.i);
    btn.setAttribute('aria-pressed', wanted ? 'true' : 'false');
  }

  async function toggle() {
    if (wanted) {
      wanted = false;
      setLabel();
      if (audio) audio.master.gain.setTargetAtTime(0, audio.ctx.currentTime, 0.07);
      return;
    }
    wanted = true;
    setLabel();
    try {
      audio ??= initSound();
      const { ctx, master } = audio;
      await ctx.resume();
      master.gain.setTargetAtTime(wanted && !document.hidden ? masterVolume : 0, ctx.currentTime, 0.14);
    } catch {
      wanted = false;
      setLabel();
      showToast('audioUnavailable');
    }
  }

  function panTo(node, dx, dz, now) {
    if (!node?.pan) return;
    const val = clamp((-forward.z * dx + forward.x * dz) / Math.max(20, Math.hypot(dx, dz)), -0.85, 0.85);
    node.pan.setTargetAtTime(val, now, 0.11);
  }

  function mix() {
    if (!audio || !wanted || document.hidden || audio.ctx.state !== 'running') return;
    const now = audio.ctx.currentTime;
    if (now < audio.nextMix) return;
    audio.nextMix = now + 0.04;

    const p = camera.position;
    camera.getWorldDirection(forward);
    const sim = state.real;
    const info = getAudioState();
    const hush = (1 - 0.35 * (info.blackout || 0)) * (1 - 0.42 * (info.eclipse || 0));
    const close = 1 - sm(15, 290, p.y);

    // Let a nearby train read through the diffuse ambience without changing the event buses.
    const tr = info.nearestTrain;
    const trainNear = tr && !state.paused
      ? 1 - sm(22, 230, Math.hypot(tr.x - p.x, tr.z - p.z, p.y * 0.7))
      : 0;
    const trainFocus = trainNear * (tr?.chime > 0.01 ? 1 : clamp((tr?.speed || 0) / 32, 0, 1));

    // 1. Autopista Central highway wash (x ≈ 228)
    const hwDx = 228 - p.x;
    // A corridor is a broad source: spread its stereo image as it recedes,
    // and keep the tire hiss by the road rather than over the whole park.
    const hwDist = Math.hypot(hwDx, p.y * 0.80);
    const hwNear = 1 - sm(24, 370, hwDist);
    const hwPan = clamp((-forward.z * hwDx) / Math.hypot(hwDx, p.y, 32), -0.85, 0.85);
    audio.highway.pan?.setTargetAtTime(hwPan * (0.30 + 0.64 * hwNear), now, 0.18);
    const hwVolume = state.density * (0.010 + 0.11 * hwNear ** 2);
    audio.highway.gain.setTargetAtTime(hwVolume * (state.paused ? 0.35 : 1) * hush * (1 - 0.42 * trainFocus), now, 0.18);
    audio.highway.filter.setTargetAtTime(145 + hwNear * 280, now, 0.2);

    // 2. Park trees breeze & rain
    const windAmt = state.weather === 'storm' ? 0.55 : state.weather === 'heavy' ? 0.28 : 0.12;
    audio.breeze.gain.setTargetAtTime(windAmt * 0.041 * (0.65 + 0.35 * Math.sin(sim * 0.43)), now, 0.22);
    audio.breeze.filter.setTargetAtTime(420 + windAmt * 380 + 70 * Math.sin(sim * 0.85), now, 0.25);
    const rain = clamp(rainLevel(), 0, 1);
    audio.wash.filter.setTargetAtTime(1100 + rain * 850, now, 0.25);
    audio.wash.gain.setTargetAtTime(rain * (0.012 + 0.050 * close) * (1 - 0.28 * trainFocus), now, 0.18);

    // 3. Metro Line 2 traction & rails + arrival chime
    if (tr && !state.paused) {
      const dx = tr.x - p.x;
      const dz = tr.z - p.z;
      const near = trainNear;
      const speedNorm = clamp(tr.speed / 32, 0, 1);
      panTo(audio.railRoll, dx, dz, now);
      panTo(audio.metroMotor, dx, dz, now);
      audio.railRoll.gain.setTargetAtTime(0.115 * near * speedNorm * hush, now, 0.09);
      audio.railRoll.filter.setTargetAtTime(210 + speedNorm * 280, now, 0.12);
      audio.metroMotor.gain.setTargetAtTime(0.051 * near * (0.2 + 0.8 * speedNorm) * hush, now, 0.1);
      const pitch = 78 + speedNorm * 145;
      audio.metroMotor.hz.setTargetAtTime(pitch, now, 0.06);
      audio.metroMotor.high.setTargetAtTime(pitch * 1.98, now, 0.06);

      const chimeActive = tr.chime > 0.01 && near > 0.08;
      panTo(audio.metroChime, dx, dz, now);
      const note = tr.chime > 0.5 ? 659.25 : 523.25;
      audio.metroChime.hz.setTargetAtTime(note, now, 0.02);
      audio.metroChime.high.setTargetAtTime(note * 1.25, now, 0.02);
      audio.metroChime.gain.setTargetAtTime(chimeActive ? 0.043 * near * hush : 0, now, 0.03);
    } else {
      audio.railRoll.gain.setTargetAtTime(0, now, 0.15);
      audio.metroMotor.gain.setTargetAtTime(0, now, 0.15);
      audio.metroChime.gain.setTargetAtTime(0, now, 0.08);
    }

    // 4. Fantasilandia coaster air whoosh
    const coaster = info.coaster;
    if (coaster?.speed > 0 && !state.paused) {
      const source = coaster.position;
      const dx = source.x - p.x;
      const dy = source.y - p.y;
      const dz = source.z - p.z;
      const near = 1 - sm(14, 145, Math.hypot(dx, dy, dz));
      panTo(audio.coasterAir, dx, dz, now);
      audio.coasterAir.gain.setTargetAtTime(0.095 * near ** 2 * coaster.speed * hush, now, 0.1);
      audio.coasterAir.filter.setTargetAtTime(210 + (85 + coaster.speed * 355) * near, now, 0.12);
    } else {
      audio.coasterAir.gain.setTargetAtTime(0, now, 0.1);
    }

    // 5. Concert / Festival / Fondas / Parada Militar crowd + bass/march
    const show = Math.max(info.showIntensity || 0, info.marchStrength || 0);
    if (show > 0.01 && !state.paused) {
      const sx = info.showX - p.x;
      const sz = info.showZ - p.z;
      const sd = Math.hypot(sx, sz, p.y * 0.65);
      const sNear = 1 - sm(30, 420, sd);
      panTo(audio.crowd, sx, sz, now);
      panTo(audio.stageBass, sx, sz, now);
      const bpm = info.marchStrength > 0.05 ? 2.0 : info.showKind === 'fondas' ? 2.8 : info.showKind === 'festival' ? 2.15 : 1.95;
      const beat = Math.pow(0.5 + 0.5 * Math.sin(sim * 2 * PI * bpm), 4);
      audio.crowd.gain.setTargetAtTime(0.065 * show * sNear * hush, now, 0.14);
      audio.stageBass.gain.setTargetAtTime((0.025 + 0.055 * beat) * show * sNear * hush, now, 0.04);
      const baseHz = info.marchStrength > 0.05 ? 68 : info.showKind === 'fondas' ? 74 + 12 * Math.floor((sim * 1.4) % 3) : 55 + 8 * Math.floor((sim * 0.5) % 4);
      audio.stageBass.hz.setTargetAtTime(baseHz, now, 0.04);
      audio.stageBass.high.setTargetAtTime(baseHz * 2, now, 0.04);
    } else {
      audio.crowd.gain.setTargetAtTime(0, now, 0.15);
      audio.stageBass.gain.setTargetAtTime(0, now, 0.12);
    }

    // 6. Helicopter rotor beat & Fighter jet flyover roar (Parada Militar & 27F)
    const heliAmt = info.heliStrength || 0;
    const chop = 0.5 + 0.5 * Math.sin(sim * 2 * PI * 14.5);
    audio.rotor.gain.setTargetAtTime(heliAmt * 0.22 * chop, now, 0.04);
    const jetAmt = info.jetStrength || 0;
    audio.jetRoar.gain.setTargetAtTime(jetAmt * 0.26, now, 0.08);
    audio.jetRoar.filter.setTargetAtTime(280 + jetAmt * 520, now, 0.1);

    // 7. Seismic rumble
    const sway = clamp((state.sway || 0) * 0.65, 0, 1);
    audio.quake.gain.setTargetAtTime(sway * 0.32, now, 0.1);
    audio.quake.filter.setTargetAtTime(50 + sway * 42, now, 0.1);
  }

  function thunder(delay = 0.7) {
    if (!audio || !wanted || document.hidden || audio.ctx.state !== 'running') return;
    const { ctx, master, buf } = audio;
    const at = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(195, at);
    f.frequency.exponentialRampToValueAtTime(42, at + 2.4);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, at);
    g.gain.linearRampToValueAtTime(0.32, at + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, at + 2.6);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(at);
    src.stop(at + 2.7);
  }

  function fireworkPop() {
    if (!audio || !wanted || document.hidden || audio.ctx.state !== 'running') return;
    const { ctx, master, buf } = audio;
    const at = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(750, at);
    f.frequency.exponentialRampToValueAtTime(140, at + 0.35);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, at);
    g.gain.linearRampToValueAtTime(0.16, at + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.42);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(at);
    src.stop(at + 0.45);
  }

  function handleVisibility() {
    if (!audio) return;
    audio.master.gain.setTargetAtTime(document.hidden || !wanted ? 0 : masterVolume, audio.ctx.currentTime, 0.06);
  }

  return {
    toggle,
    setLabel,
    mix,
    thunder,
    fireworkPop,
    handleVisibility,
    diagnostics: () => ({ wanted, state: audio?.ctx.state || 'idle' })
  };
}
