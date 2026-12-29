// Pebblehouse rink sounds, all synthesised: the low rumble of a
// running stone, the brush's band-passed swish, a granite click on
// collision, and a small chime when an end is scored. No audio files.
export function createAudio() {
  let context = null, master = null, slide = null, sweep = null, muted = false;

  function ensure() {
    if (context) return;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    context = new Ctor();
    master = context.createGain();
    master.gain.value = muted ? 0 : 0.22;
    master.connect(context.destination);
  }

  function noiseLoop(kind) {
    ensure();
    if (!context || muted) return null;
    const buffer = context.createBuffer(1, context.sampleRate * 1.2, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    source.buffer = buffer; source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = kind === 'sweep' ? 'bandpass' : 'lowpass';
    filter.frequency.value = kind === 'sweep' ? 1400 : 420;
    const gain = context.createGain();
    gain.gain.value = 0;
    source.connect(filter); filter.connect(gain); gain.connect(master);
    source.start();
    return { source, filter, gain };
  }

  const ramp = (param, value, tau) => param.setTargetAtTime(value, context.currentTime, tau);

  return {
    unlock() {
      ensure();
      if (context && context.state === 'suspended') context.resume();
    },
    setMuted(value) {
      muted = value;
      if (master) master.gain.value = muted ? 0 : 0.22;
    },
    isMuted: () => muted,
    setSlide(speed) {
      if (!slide && speed > 0.05) slide = noiseLoop('slide');
      if (!slide) return;
      ramp(slide.gain.gain, muted || speed < 0.03 ? 0 : Math.min(0.18, speed * 0.07), 0.05);
      ramp(slide.filter.frequency, 280 + speed * 90, 0.08);
    },
    setSweep(amount) {
      if (!sweep && amount > 0.05) sweep = noiseLoop('sweep');
      if (sweep) ramp(sweep.gain.gain, muted ? 0 : amount * 0.16, 0.04);
    },
    collision(strength) {
      ensure();
      if (!context || muted) return;
      const osc = context.createOscillator(), gain = context.createGain();
      osc.type = 'triangle';
      osc.frequency.value = 180 + Math.min(220, strength * 80);
      gain.gain.value = Math.min(0.28, 0.08 + strength * 0.06);
      osc.connect(gain); gain.connect(master);
      osc.start();
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.12);
      osc.stop(context.currentTime + 0.13);
    },
    chime() {
      ensure();
      if (!context || muted) return;
      [523, 659, 784].forEach((freq, i) => {
        const osc = context.createOscillator(), gain = context.createGain();
        const t = context.currentTime + i * 0.08;
        osc.frequency.value = freq;
        gain.gain.value = 0.08;
        osc.connect(gain); gain.connect(master);
        osc.start(t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        osc.stop(t + 0.3);
      });
    },
  };
}
