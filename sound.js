// Synthesized on demand. No audio context or samples until the visitor opts in.
(() => {
  let ctx, noise, enabled = false, revision = 0;
  const playing = new Set();
  const last = new Map();

  function cancel(kind) {
    for (const cue of playing) {
      if (kind && cue.kind !== kind) continue;
      playing.delete(cue);
      const now = ctx.currentTime;
      cue.bus.gain.setTargetAtTime(0, now, 0.004);
      // Also unschedule sources that haven't started yet (e.g. the final chime).
      for (const source of cue.sources) source.stop(now + 0.02);
    }
  }

  function enable(value) {
    const request = ++revision;
    if (!value) {
      enabled = false;
      cancel();
      last.clear();
      return false;
    }
    try {
      if (!ctx || ctx.state === 'closed') {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return false;
        ctx = new Audio();
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      }
      if (ctx.state !== 'running') {
        ctx.resume()?.catch(() => { if (request === revision) enable(false); });
      }
      enabled = true;
    } catch {
      enabled = false;
    }
    return enabled;
  }

  function play(kind, cooldown, score) {
    if (!enabled || ctx.state === 'closed') return;
    const now = ctx.currentTime;
    if (now - (last.get(kind) ?? -Infinity) < cooldown) return;
    last.set(kind, now);
    if (kind === 'brew' || kind === 'morph') cancel(kind);

    const bus = ctx.createGain(), sources = new Set();
    const cue = { kind, bus, sources };
    bus.gain.value = 0.24;
    bus.connect(ctx.destination);
    playing.add(cue);

    // A voice is either a pitched oscillator or a moving band of filtered noise.
    function voice(type, delay, length, hz, endHz, level, attack = 0.004, hold = 0, pan = 0) {
      const t = now + delay, end = t + length;
      const gain = ctx.createGain();
      let source, pitch;
      if (type === 'noise') {
        source = ctx.createBufferSource();
        source.buffer = noise;
        source.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = 0.9;
        source.connect(filter).connect(gain);
        pitch = filter.frequency;
      } else {
        source = ctx.createOscillator();
        source.type = type;
        source.connect(gain);
        pitch = source.frequency;
      }
      pitch.setValueAtTime(hz, t);
      pitch.exponentialRampToValueAtTime(endHz, end);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(level, t + Math.min(attack, length * 0.5));
      if (hold) gain.gain.linearRampToValueAtTime(level * 0.85, t + length * hold);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
      if (pan && ctx.createStereoPanner) {
        const panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(-pan, t);
        panner.pan.linearRampToValueAtTime(pan, end);
        gain.connect(panner).connect(bus);
      } else gain.connect(bus);

      sources.add(source);
      source.onended = () => {
        sources.delete(source);
        if (!sources.size) {
          playing.delete(cue);
          bus.disconnect();
        }
      };
      source.start(t, type === 'noise' ? Math.random() : 0);
      source.stop(end);
    }
    score(voice);
  }

  function brew(durationSeconds = 3.6) {
    const d = Math.min(20, Math.max(0.3, Number(durationSeconds) || 3.6));
    play('brew', 0, v => {
      v('noise', 0, 0.05, 3000, 580, 0.55, 0.001);
      v('triangle', 0, 0.09, 350, 86, 0.45);
      v('triangle', 0.02, d * 0.34, 82, 178, 0.21, 0.09, 0.54);
      v('noise', 0.02, d * 0.33, 210, 800, 0.43, 0.08, 0.62);
      v('noise', d * 0.2, d * 0.66, 2850, 950, 0.28, d * 0.07, 0.83);
      for (let i = 0; i < 14; i++) {
        const f = 360 + Math.random() * 540;
        v('sine', d * (0.22 + i * 0.044 + Math.random() * 0.028),
          0.085, f, 1.7 * f, 0.04 + Math.random() * 0.064, 0.006);
      }
      [523.25, 659.25, 783.99].forEach((f, i) => {
        v('triangle', d * (0.89 + i * 0.05), 0.45, f, f, 0.23, 0.012);
      });
    });
  }

  window.coffeeSound = {
    enable, brew,
    get enabled() { return enabled && ctx.state !== 'closed'; },
    cancelBrew: () => cancel('brew'),
    toggle: () => play('toggle', 0.12, v => {
      v('square', 0, 0.07, 523.25, 523.25, 0.085);
      v('square', 0.06, 0.13, 783.99, 783.99, 0.07);
    }),
    tick: () => play('tick', 0.08, v => {
      v('noise', 0, 0.045, 2750, 720, 0.32, 0.001);
      v('triangle', 0, 0.04, 940, 470, 0.11, 0.001);
    }),
    enter: () => play('enter', 0.85, v => {
      v('sine', 0, 0.55, 78, 760, 0.23, 0.055);
      v('noise', 0, 0.84, 340, 5700, 0.32, 0.32, 0.6, 0.58);
      v('triangle', 0.42, 0.36, 1568, 784, 0.12);
    }),
    morph: i => play('morph', 0.23, v => {
      const f = [392, 440, 523.25, 659.25, 783.99, 880][i] ?? 523.25;
      v('noise', 0, 0.46, 5300, 650, 0.18, 0.14, 0.51, i % 2 ? 0.7 : -0.7);
      v('sine', 0.1, 0.55, f, f, 0.14, 0.035);
    })
  };
})();
