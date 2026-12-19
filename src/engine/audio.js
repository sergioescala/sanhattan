export function toneBus(ctx, master, freq, type = 'sine', harmonic = 1.5, harmonicGain = 0.14, cutoff=1750) {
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
    filter.frequency.value = cutoff;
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
