import type { SoundCue } from './events';

export type AudioPreferences = {
  enabled: boolean;
  master: number;
  effects: number;
  ambience: number;
  music: boolean;
};
export const DEFAULT_AUDIO: AudioPreferences = {
  enabled: false,
  master: 55,
  effects: 70,
  ambience: 45,
  music: true,
};
export function clampVolume(value: unknown, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.min(100, value))
    : fallback;
}
export function readAudioPreferences(storage: Pick<Storage, 'getItem'>): AudioPreferences {
  try {
    const raw = JSON.parse(storage.getItem('arducom-audio-v2') || 'null');
    if (raw && typeof raw === 'object')
      return {
        enabled: raw.enabled === true,
        master: clampVolume(raw.master, DEFAULT_AUDIO.master),
        effects: clampVolume(raw.effects, DEFAULT_AUDIO.effects),
        ambience: clampVolume(raw.ambience, DEFAULT_AUDIO.ambience),
        music: raw.music !== false,
      };
    const oldVolume = storage.getItem('arducom-volume');
    return {
      ...DEFAULT_AUDIO,
      enabled: storage.getItem('arducom-sound') === 'true',
      master:
        oldVolume === null
          ? DEFAULT_AUDIO.master
          : clampVolume(Number(oldVolume), DEFAULT_AUDIO.master),
    };
  } catch {
    return { ...DEFAULT_AUDIO };
  }
}

type Note = {
  midi: number;
  delay?: number;
  length?: number;
  gain?: number;
  wave?: OscillatorType;
  endMidi?: number;
};
type Voice = { source: OscillatorNode; gain: GainNode; bus: 'music' | 'effects' };
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const melodies: Record<SoundCue, Note[]> = {
  tap: [{ midi: 76, length: 0.07, gain: 0.16, endMidi: 71 }],
  select: [
    { midi: 64, length: 0.08, gain: 0.24 },
    { midi: 76, delay: 0.06, length: 0.13, gain: 0.15 },
  ],
  join: [
    { midi: 67, length: 0.12 },
    { midi: 74, delay: 0.13, length: 0.25 },
  ],
  ready: [
    { midi: 69, length: 0.1 },
    { midi: 76, delay: 0.1, length: 0.28 },
  ],
  countdown: [
    { midi: 69, length: 0.16, gain: 0.4 },
    { midi: 81, length: 0.12, gain: 0.12 },
  ],
  start: [
    { midi: 60, length: 0.2 },
    { midi: 64, delay: 0.12, length: 0.2 },
    { midi: 67, delay: 0.24, length: 0.2 },
    { midi: 72, delay: 0.36, length: 0.7 },
    { midi: 76, delay: 0.36, length: 0.65, gain: 0.15 },
  ],
  correct: [
    { midi: 72, length: 0.16, wave: 'triangle' },
    { midi: 76, delay: 0.1, length: 0.18, wave: 'triangle' },
    { midi: 79, delay: 0.2, length: 0.38 },
    { midi: 84, delay: 0.32, length: 0.55, gain: 0.2 },
    { midi: 60, delay: 0.2, length: 0.48, gain: 0.16 },
  ],
  incorrect: [
    { midi: 55, length: 0.24, endMidi: 52, wave: 'triangle', gain: 0.26 },
    { midi: 48, delay: 0.16, length: 0.32, gain: 0.22 },
  ],
  timeout: [
    { midi: 67, length: 0.16, gain: 0.24 },
    { midi: 62, delay: 0.17, length: 0.17, gain: 0.23 },
    { midi: 55, delay: 0.34, length: 0.38, gain: 0.2 },
  ],
  tick: [
    { midi: 81, length: 0.065, gain: 0.2 },
    { midi: 69, delay: 0.075, length: 0.045, gain: 0.08 },
  ],
  'tick-final': [
    { midi: 84, length: 0.065, gain: 0.27 },
    { midi: 84, delay: 0.13, length: 0.065, gain: 0.18 },
  ],
  question: [{ midi: 76, length: 0.12, gain: 0.12, endMidi: 79 }],
  complete: [
    { midi: 67, length: 0.2 },
    { midi: 72, delay: 0.15, length: 0.28 },
    { midi: 76, delay: 0.3, length: 0.6 },
  ],
  pause: [
    { midi: 69, length: 0.17, gain: 0.24 },
    { midi: 64, delay: 0.16, length: 0.35, gain: 0.22 },
  ],
  resume: [
    { midi: 64, length: 0.17, gain: 0.24 },
    { midi: 69, delay: 0.16, length: 0.35, gain: 0.22 },
  ],
  disconnect: [
    { midi: 57, length: 0.15, gain: 0.22 },
    { midi: 57, delay: 0.25, length: 0.3, gain: 0.18 },
  ],
  leader: [
    { midi: 62, length: 0.18, gain: 0.22 },
    { midi: 69, delay: 0.17, length: 0.24, gain: 0.2 },
    { midi: 74, delay: 0.34, length: 0.55, gain: 0.2 },
  ],
  finish: [
    { midi: 60, length: 0.26 },
    { midi: 64, delay: 0.18, length: 0.24 },
    { midi: 67, delay: 0.36, length: 0.26 },
    { midi: 72, delay: 0.62, length: 1.1, gain: 0.3 },
    { midi: 76, delay: 0.62, length: 1.1, gain: 0.2 },
    { midi: 79, delay: 0.62, length: 1.2, gain: 0.16 },
    { midi: 48, delay: 0.62, length: 1.4, gain: 0.22 },
  ],
  'global-warning': [{ midi: 74, length: 0.13, gain: 0.2 }],
};
// Original 48-BPM ambient progression: soft pads, a round bass and sparse bell arpeggios.
const chords = [
  [45, 52, 59, 60, 64],
  [41, 48, 52, 57, 60],
  [48, 55, 59, 62, 64],
  [43, 50, 57, 62, 67],
];

export class GameAudio {
  private context?: AudioContext;
  private master?: GainNode;
  private effects?: GainNode;
  private music?: GainNode;
  private musicInput?: BiquadFilterNode;
  private nodes: AudioNode[] = [];
  private voices = new Set<Voice>();
  private settings = { ...DEFAULT_AUDIO };
  private timer?: ReturnType<typeof setInterval>;
  private nextBar = 0;
  private bar = 0;
  private wantsMusic = false;
  private disposed = false;
  private cueTimes = new Map<string, number>();
  constructor(private createContext: () => AudioContext = () => new AudioContext()) {}
  async unlock(): Promise<boolean> {
    if (this.disposed) return false;
    try {
      if (!this.context) this.initialize();
      if (this.context!.state !== 'running') await this.context!.resume();
      if (this.disposed) return false;
      this.applySettings();
      this.syncMusic();
      return this.context!.state === 'running';
    } catch {
      return false;
    }
  }
  private initialize() {
    const ctx = this.createContext();
    this.context = ctx;
    this.master = ctx.createGain();
    this.effects = ctx.createGain();
    this.music = ctx.createGain();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.knee.value = 18;
    limiter.ratio.value = 6;
    limiter.attack.value = 0.005;
    limiter.release.value = 0.3;
    this.master.connect(limiter);
    limiter.connect(ctx.destination);
    this.effects.connect(this.master);
    this.music.connect(this.master);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1850;
    filter.Q.value = 0.4;
    this.musicInput = filter;
    filter.connect(this.music);
    const delay = ctx.createDelay(1),
      feedback = ctx.createGain(),
      wet = ctx.createGain();
    delay.delayTime.value = 0.625;
    feedback.gain.value = 0.24;
    wet.gain.value = 0.18;
    filter.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wet);
    wet.connect(this.music);
    this.nodes = [this.master, this.effects, this.music, limiter, filter, delay, feedback, wet];
    this.master.gain.value = 0;
    this.music.gain.value = 0;
    ctx.onstatechange = () => {
      if (!this.disposed) this.syncMusic();
    };
  }
  configure(settings: AudioPreferences) {
    this.settings = {
      ...settings,
      master: clampVolume(settings.master, 55),
      effects: clampVolume(settings.effects, 70),
      ambience: clampVolume(settings.ambience, 45),
    };
    this.applySettings();
    this.syncMusic();
    if (!settings.enabled) this.stopVoices('effects');
  }
  private smooth(param: AudioParam, value: number, fade = 0.06) {
    const now = this.context!.currentTime;
    param.cancelScheduledValues(now);
    param.setTargetAtTime(value, now, fade);
  }
  private applySettings() {
    if (!this.context) return;
    this.smooth(this.master!.gain, this.settings.enabled ? (this.settings.master / 100) * 0.75 : 0);
    this.smooth(this.effects!.gain, (this.settings.effects / 100) * 0.65);
  }
  setAmbience(wanted: boolean) {
    this.wantsMusic = wanted;
    this.syncMusic();
  }
  private syncMusic() {
    const ctx = this.context;
    const playing =
      !!ctx &&
      ctx.state === 'running' &&
      this.settings.enabled &&
      this.settings.music &&
      this.settings.ambience > 0 &&
      this.wantsMusic &&
      !this.disposed;
    if (!playing) {
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = undefined;
        this.smooth(this.music!.gain, 0, 0.15);
        this.stopVoices('music', 0.5);
      }
      return;
    }
    this.smooth(this.music!.gain, (this.settings.ambience / 100) * 0.38, 0.3);
    if (this.timer) return;
    this.nextBar = ctx!.currentTime + 0.08;
    this.schedule();
    this.timer = setInterval(() => this.schedule(), 200);
  }
  private schedule() {
    const ctx = this.context!;
    // Never replay a backlog if a browser timer was throttled.
    if (this.nextBar < ctx.currentTime - 0.5) this.nextBar = ctx.currentTime + 0.08;
    if (this.nextBar > ctx.currentTime + 0.35) return;
    const chord = chords[this.bar++ % chords.length],
      start = this.nextBar;
    chord.forEach((midi, i) => {
      this.note(
        { midi, length: 10.6, gain: i === 0 ? 0.25 : 0.115, wave: 'sine' },
        start,
        'music',
        1.8,
      );
      if (i > 0)
        this.note(
          { midi, length: 10.5, gain: 0.045, wave: 'triangle' },
          start + 0.02,
          'music',
          2.2,
          -5 + i * 2,
        );
    });
    [2, 3, 4, 2, 4, 3].forEach((index, i) =>
      this.note(
        { midi: chord[index] + 12, length: 2.8, gain: 0.055 },
        start + 0.7 + i * 1.5,
        'music',
        0.025,
      ),
    );
    this.nextBar += 10;
  }
  play(cue: SoundCue) {
    const ctx = this.context;
    if (
      this.disposed ||
      !this.settings.enabled ||
      this.settings.effects === 0 ||
      ctx?.state !== 'running'
    )
      return;
    const now = ctx.currentTime;
    if (now - (this.cueTimes.get(cue) ?? -Infinity) < (cue === 'tap' ? 0.08 : 0.2)) return;
    this.cueTimes.set(cue, now);
    if (['finish', 'pause', 'disconnect'].includes(cue)) this.stopVoices('effects', 0.025);
    if (
      ['correct', 'incorrect', 'timeout', 'leader', 'finish', 'start'].includes(cue) &&
      this.timer
    ) {
      this.smooth(this.music!.gain, (this.settings.ambience / 100) * 0.13, 0.05);
      this.music!.gain.setTargetAtTime((this.settings.ambience / 100) * 0.38, now + 1.1, 0.45);
    }
    for (const note of melodies[cue]) this.note(note, now + 0.015 + (note.delay || 0), 'effects');
  }
  private note(note: Note, start: number, bus: Voice['bus'], attack = 0.012, detune = 0) {
    const ctx = this.context!,
      source = ctx.createOscillator(),
      gain = ctx.createGain();
    const length = note.length ?? 0.2,
      peak = note.gain ?? 0.3,
      end = start + length;
    source.type = note.wave ?? 'sine';
    source.frequency.setValueAtTime(hz(note.midi), start);
    source.detune.value = detune;
    if (note.endMidi !== undefined)
      source.frequency.exponentialRampToValueAtTime(hz(note.endMidi), end);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + Math.min(attack, length * 0.4));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    source.connect(gain);
    gain.connect(bus === 'music' ? this.musicInput! : this.effects!);
    const voice = { source, gain, bus };
    this.voices.add(voice);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      this.voices.delete(voice);
    };
    source.start(start);
    source.stop(end + 0.03);
  }
  private stopVoices(bus: Voice['bus'], fade = 0.05) {
    if (!this.context) return;
    const now = this.context.currentTime;
    this.voices.forEach((v) => {
      if (v.bus !== bus) return;
      try {
        v.gain.gain.cancelScheduledValues(now);
        v.gain.gain.setTargetAtTime(0.0001, now, Math.max(0.005, fade / 4));
        v.source.stop(now + fade);
      } catch {
        /* A voice can already have ended. */
      }
    });
  }
  dispose() {
    this.disposed = true;
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
    this.stopVoices('music', 0.01);
    this.stopVoices('effects', 0.01);
    if (this.context) {
      this.context.onstatechange = null;
      void this.context.close().catch(() => {});
    }
    this.nodes.forEach((node) => node.disconnect());
    this.voices.forEach((voice) => {
      voice.source.disconnect();
      voice.gain.disconnect();
    });
    this.voices.clear();
  }
}
