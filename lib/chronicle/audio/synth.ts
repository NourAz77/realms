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
  /** chiptune pulse wave with this duty (0.125, 0.25, 0.5); overrides type */
  duty?: number;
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
  /** scales every music bus: the game sets it below 1 so music sits under the effects */
  musicLevel = 1;

  bus(vol = 1) {
    const g = this.ctx.createGain();
    g.gain.value = vol * this.musicLevel;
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

  /**
   * A sung voice: two slightly detuned saws shaped by two vowel formants, with
   * a vibrato that grows in like a singer's, a held note and a soft release.
   * vowel "ah" is open (choir), "oo" is round, "mm" is a closed-mouth hum.
   */
  voice(f: number, o: { at?: number; dur: number; vol?: number; vowel?: "ah" | "oo" | "mm"; a?: number; verb?: number; pan?: number; bus?: AudioNode; dirt?: boolean }) {
    const ctx = this.ctx;
    const t = o.at ?? this.now;
    const a = o.a ?? Math.min(0.35, o.dur * 0.3);
    const rel = Math.min(0.6, o.dur * 0.35);
    const vol = o.vol ?? 0.05;
    const F = { ah: [800, 1150, 2800], oo: [350, 700, 2400], mm: [280, 900, 2200] }[o.vowel ?? "ah"];

    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.linearRampToValueAtTime(vol, t + a);
    out.gain.setValueAtTime(vol, t + Math.max(a, o.dur - rel));
    out.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 5 + Math.random() * 0.8;
    const depth = ctx.createGain();
    depth.gain.setValueAtTime(0, t);
    depth.gain.linearRampToValueAtTime(18, t + Math.min(o.dur, 0.9));
    lfo.connect(depth);

    const mix = ctx.createGain();
    mix.gain.value = 0.5;
    for (const dt of [-6, 6]) {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(f, t);
      osc.detune.value = dt;
      depth.connect(osc.detune);
      osc.connect(mix);
      osc.start(t);
      osc.stop(t + o.dur + 0.05);
    }
    // formants in parallel, each a resonance of the vowel
    F.forEach((ff, k) => {
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = ff;
      bp.Q.value = 6 + k * 3;
      const g = ctx.createGain();
      g.gain.value = [1, 0.6, 0.18][k] * 2.2;
      mix.connect(bp).connect(g).connect(out);
    });
    lfo.start(t);
    lfo.stop(t + o.dur + 0.05);
    this.route(out, o);
  }

  private tracks = new Map<string, Promise<AudioBuffer>>();

  /**
   * Loop a recorded track from /public. With dark: true the same recording
   * is turned into its Ashen self as it plays: slowed and pitched down like a
   * tape dragging, muffled, a little grit, drowned in a long hall reverb, with
   * a slow swell of low wind under it. Returns a stop function that fades out.
   */
  track(url: string, o: { dark?: boolean; vol?: number } = {}) {
    const ctx = this.ctx;
    const bus = this.bus(o.vol ?? 1);
    let src: AudioBufferSourceNode | null = null;
    let wind: AudioBufferSourceNode | null = null;
    let lfo: OscillatorNode | null = null;
    let swell: OscillatorNode | null = null;
    let stopped = false;

    if (!this.tracks.has(url)) {
      this.tracks.set(
        url,
        fetch(url)
          .then((r) => {
            if (!r.ok) throw new Error(`${url}: ${r.status}`);
            return r.arrayBuffer();
          })
          .then((b) => ctx.decodeAudioData(b))
      );
    }
    this.tracks
      .get(url)!
      .then((buf) => {
        if (stopped) return;
        const t = ctx.currentTime + 0.05;
        src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const fade = ctx.createGain();
        fade.gain.setValueAtTime(0.0001, t);
        fade.gain.exponentialRampToValueAtTime(1, t + (o.dark ? 3 : 0.6));
        fade.connect(bus);

        if (!o.dark) {
          src.connect(fade);
        } else {
          // the tape drags: slower and lower together, with a slow wow in the speed
          src.playbackRate.value = 0.8;
          lfo = ctx.createOscillator();
          lfo.frequency.value = 0.35;
          const wow = ctx.createGain();
          wow.gain.value = 0.006;
          lfo.connect(wow).connect(src.playbackRate);

          // muffled, as if heard through a wall
          const lp = ctx.createBiquadFilter();
          lp.type = "lowpass";
          lp.frequency.value = 1500;
          lp.Q.value = 0.8;
          const body = ctx.createBiquadFilter();
          body.type = "peaking";
          body.frequency.value = 180;
          body.gain.value = 5;
          body.Q.value = 0.9;
          src.connect(lp).connect(body);

          const dry = ctx.createGain();
          dry.gain.value = 0.75;
          body.connect(dry).connect(fade);
          // a little grit, mixed under the clean signal
          const sh = ctx.createWaveShaper();
          sh.curve = this.shaper.curve;
          const grit = ctx.createGain();
          grit.gain.value = DIRT_TRIM * 0.35;
          body.connect(sh).connect(grit).connect(fade);
          // a long hall, fed from the music bus so it follows the volume and the fade-out
          const send = ctx.createGain();
          send.gain.value = 0.7;
          bus.connect(send).connect(this.wet);

          // low wind swelling and fading under it
          wind = ctx.createBufferSource();
          wind.buffer = this.noiseBuf;
          wind.loop = true;
          const wf = ctx.createBiquadFilter();
          wf.type = "bandpass";
          wf.frequency.value = 260;
          wf.Q.value = 1.4;
          const wg = ctx.createGain();
          wg.gain.value = 0.05;
          swell = ctx.createOscillator();
          swell.frequency.value = 0.08;
          const sd = ctx.createGain();
          sd.gain.value = 0.035;
          swell.connect(sd).connect(wg.gain);
          wind.connect(wf).connect(wg).connect(fade);
          swell.start(t);
          wind.start(t);
          lfo.start(t);
        }
        src.start(t);
      })
      .catch((e) => console.warn("[sound] could not play", url, e));

    return () => {
      stopped = true;
      bus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3);
      window.setTimeout(() => {
        for (const n of [src, wind, lfo, swell]) {
          try {
            n?.stop();
          } catch {
            /* already stopped */
          }
        }
        bus.disconnect();
      }, 1600);
    };
  }

  private pulses = new Map<number, PeriodicWave>();
  /** a band-limited pulse wave, like the square channels of old game consoles */
  private pulseWave(duty: number) {
    let w = this.pulses.get(duty);
    if (!w) {
      const N = 64;
      const real = new Float32Array(N);
      const imag = new Float32Array(N);
      for (let n = 1; n < N; n++) real[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty);
      w = this.ctx.createPeriodicWave(real, imag);
      this.pulses.set(duty, w);
    }
    return w;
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
    if (o.duty) osc.setPeriodicWave(this.pulseWave(o.duty));
    else osc.type = o.type ?? "sine";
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
