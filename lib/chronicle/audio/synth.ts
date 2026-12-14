/**
 * A tiny Web Audio synth. Every Chronicle sound is generated here, so there
 * are no audio files to download or license, and any sound can be retuned in
 * code. The AudioContext is only created on a user gesture (browsers require it).
 */

const DIRT_TRIM = 0.28;

export const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

type ToneOpts = {
  f: number;
  /** glide to this frequency by the end */
  to?: number;
  type?: OscillatorType;
  at?: number;
  dur: number;
  vol?: number;
  /** attack, seconds */
  a?: number;
  /** reverb send, 0–1 */
  verb?: number;
  /** grit (distortion), for the Ashen Realm */
  dirt?: boolean;
  /** lowpass cutoff; with lpTo it sweeps */
  lp?: number;
  lpTo?: number;
  q?: number;
  detune?: number;
  /** vibrato depth in cents */
  vib?: number;
  pan?: number;
  bus?: AudioNode;
};

type NoiseOpts = {
  at?: number;
  dur: number;
  vol?: number;
  filter?: BiquadFilterType;
  f: number;
  to?: number;
  q?: number;
  a?: number;
  verb?: number;
  dirt?: boolean;
  pan?: number;
  bus?: AudioNode;
};

export class Synth {
  readonly ctx: AudioContext;
  readonly master: GainNode;
  private wet: GainNode;
  private shaper: WaveShaperNode;
  private dirtTrim: GainNode;
  private noiseBuf: AudioBuffer;

  constructor() {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new C();
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.6;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    this.master.connect(comp).connect(ctx.destination);

    // reverb from a generated impulse: a stone hall
    const len = Math.floor(ctx.sampleRate * 2.4);
    const imp = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = imp.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    const conv = ctx.createConvolver();
    conv.buffer = imp;
    this.wet = ctx.createGain();
    this.wet.gain.value = 0.9;
    this.wet.connect(conv).connect(this.master);

    this.shaper = ctx.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) {
      const x = (i / 1023) * 2 - 1;
      curve[i] = Math.tanh(x * 6) * 0.8;
    }
    this.shaper.curve = curve;
    // distortion makes quiet sounds much louder; trim it back to the clean level
    this.dirtTrim = ctx.createGain();
    this.dirtTrim.gain.value = DIRT_TRIM;
    this.shaper.connect(this.dirtTrim).connect(this.master);

    this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  }

  get now() {
    return this.ctx.currentTime + 0.01;
  }

  setVolume(v: number) {
    this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }

  /** a gain bus for one piece of music, so it can be faded out as a whole */
  bus(vol = 1) {
    const g = this.ctx.createGain();
    g.gain.value = vol;
    g.connect(this.master);
    return g;
  }

  private route(node: AudioNode, o: { verb?: number; dirt?: boolean; pan?: number; bus?: AudioNode }) {
    let last = node;
    if (o.pan) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = o.pan;
      last.connect(p);
      last = p;
    }
    if (o.dirt && o.bus) {
      // grit that still fades with its music bus
      const sh = this.ctx.createWaveShaper();
      sh.curve = this.shaper.curve;
      const trim = this.ctx.createGain();
      trim.gain.value = DIRT_TRIM;
      last.connect(sh).connect(trim).connect(o.bus);
    } else last.connect(o.dirt ? this.shaper : o.bus ?? this.master);
    if (o.verb) {
      const send = this.ctx.createGain();
      send.gain.value = o.verb;
      last.connect(send).connect(this.wet);
    }
  }

  private env(g: GainNode, t: number, a: number, dur: number, vol: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.max(0.002, a));
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a + 0.01, dur));
  }

  tone(o: ToneOpts) {
    const ctx = this.ctx;
    const t = o.at ?? this.now;
    const osc = ctx.createOscillator();
    osc.type = o.type ?? "sine";
    osc.frequency.setValueAtTime(o.f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.to), t + o.dur);
    if (o.detune) osc.detune.value = o.detune;
    if (o.vib) {
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = 5.5;
      depth.gain.value = o.vib;
      lfo.connect(depth).connect(osc.detune);
      lfo.start(t);
      lfo.stop(t + o.dur + 0.05);
    }
    const g = ctx.createGain();
    this.env(g, t, o.a ?? 0.005, o.dur, o.vol ?? 0.2);
    let node: AudioNode = osc;
    if (o.lp) {
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(o.lp, t);
      if (o.lpTo) lp.frequency.exponentialRampToValueAtTime(o.lpTo, t + o.dur);
      lp.Q.value = o.q ?? 0.7;
      node.connect(lp);
      node = lp;
    }
    node.connect(g);
    this.route(g, o);
    osc.start(t);
    osc.stop(t + o.dur + 0.05);
  }

  noise(o: NoiseOpts) {
    const ctx = this.ctx;
    const t = o.at ?? this.now;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = o.filter ?? "lowpass";
    f.frequency.setValueAtTime(o.f, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + o.dur);
    f.Q.value = o.q ?? 0.8;
    const g = ctx.createGain();
    this.env(g, t, o.a ?? 0.003, o.dur, o.vol ?? 0.2);
    src.connect(f).connect(g);
    this.route(g, o);
    src.start(t, Math.random());
    src.stop(t + o.dur + 0.05);
  }

  /** a struck bell or glass: inharmonic partials that ring out */
  bell(f: number, o: { at?: number; dur?: number; vol?: number; verb?: number; dirt?: boolean; pan?: number; bus?: AudioNode; a?: number } = {}) {
    const parts: [number, number][] = [
      [1, 1],
      [2.76, 0.45],
      [5.4, 0.22],
      [8.93, 0.1],
    ];
    for (const [r, v] of parts) {
      this.tone({ f: f * r, at: o.at, dur: (o.dur ?? 1.2) / Math.sqrt(r), vol: (o.vol ?? 0.15) * v, verb: o.verb ?? 0.3, dirt: o.dirt, pan: o.pan, bus: o.bus, a: o.a });
    }
  }

  /** a plucked string: bright attack that closes down */
  pluck(f: number, o: { at?: number; dur?: number; vol?: number; verb?: number; dirt?: boolean; bus?: AudioNode; pan?: number } = {}) {
    const dur = o.dur ?? 0.6;
    this.tone({ f, type: "sawtooth", at: o.at, dur, vol: o.vol ?? 0.12, lp: 3200, lpTo: 300, verb: o.verb ?? 0.2, dirt: o.dirt, bus: o.bus, pan: o.pan });
    this.tone({ f: f * 2, type: "triangle", at: o.at, dur: dur * 0.4, vol: (o.vol ?? 0.12) * 0.4, bus: o.bus, pan: o.pan });
  }
}

/**
 * A looping step sequencer for music. `step(i, t, dur)` schedules whatever
 * plays on step i at audio time t. Returns a stop function that fades out.
 */
export function loop(s: Synth, bpm: number, perBeat: number, step: (i: number, t: number, stepDur: number, bus: AudioNode) => void, vol = 1) {
  const bus = s.bus(vol);
  const stepDur = 60 / bpm / perBeat;
  let next = s.ctx.currentTime + 0.08;
  let i = 0;
  const tick = () => {
    while (next < s.ctx.currentTime + 0.15) {
      step(i, next, stepDur, bus);
      next += stepDur;
      i++;
    }
  };
  tick();
  const id = window.setInterval(tick, 30);
  return () => {
    window.clearInterval(id);
    bus.gain.setTargetAtTime(0.0001, s.ctx.currentTime, 0.25);
    window.setTimeout(() => bus.disconnect(), 1500);
  };
}
