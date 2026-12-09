import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine } from '../src/lib/game/engine';
import { soundEvents, questionSeconds } from '../src/lib/audio/events';
import { readAudioPreferences, DEFAULT_AUDIO, GameAudio } from '../src/lib/audio/engine';
import type { Question, View } from '../src/lib/game/types';

const question: Question = {
  id: 'q',
  difficulty: 'facil',
  category: 'computacao',
  question: 'Pergunta',
  options: [
    { id: 'a', text: 'A' },
    { id: 'b', text: 'B' },
    { id: 'c', text: 'C' },
    { id: 'd', text: 'D' },
  ],
  correctOptionId: 'a',
  explanation: 'Resposta A.',
  reviewStatus: 'aprovada',
};
function game() {
  const e = new GameEngine(
    'ABC234',
    { mode: 'solo', capacity: 2, difficulty: 'facil', minutes: 3, pilot: true },
    [question, { ...question, id: 'q2' }],
  );
  const a = e.join('Ana'),
    b = e.join('Bia');
  e.state.players.forEach((p) => (p.ready = true));
  const view = () => e.view(a.id);
  const answer = (optionId: string) =>
    e.command(a.id, {
      v: 1,
      roomId: e.state.code,
      matchId: e.state.matchId,
      messageId: crypto.randomUUID(),
      type: 'ANSWER',
      instanceId: e.state.competitors[0].instanceId,
      optionId,
      epoch: e.state.epoch,
    });
  return { e, a, b, view, answer };
}
function running() {
  const g = game();
  g.e.start();
  g.e.tick(3000);
  return g;
}
test('áudio: contagem toca uma vez por número e início uma vez', () => {
  const { e, view } = game();
  let before = view();
  e.start();
  let next = view();
  assert.deepEqual(soundEvents(before, next, 'player'), ['countdown']);
  assert.deepEqual(soundEvents(next, structuredClone(next), 'player'), []);
  before = next;
  e.tick(1000);
  next = view();
  assert.deepEqual(soundEvents(before, next, 'player'), ['countdown']);
  before = next;
  e.tick(2000);
  assert.deepEqual(soundEvents(before, view(), 'player'), ['start']);
});
test('áudio: acerto, erro e expiração têm sons distintos e sem repetição', () => {
  for (const [option, cue] of [
    ['a', 'correct'],
    ['b', 'incorrect'],
    [null, 'timeout'],
  ] as const) {
    const { e, view, answer } = running();
    const before = view();
    if (option) answer(option);
    else e.tick(30000);
    const next = view();
    assert.deepEqual(soundEvents(before, next, 'player'), [cue]);
    assert.deepEqual(soundEvents(next, structuredClone(next), 'player'), []);
  }
});
test('áudio: aviso só nos 5s finais; não toca durante pausa nem repete no snapshot', () => {
  const { e, view } = running();
  e.tick(24000);
  let before = view();
  assert.equal(questionSeconds(before), 6);
  e.tick(1000);
  let next = view();
  assert.deepEqual(soundEvents(before, next, 'player'), ['tick']);
  assert.deepEqual(soundEvents(next, structuredClone(next), 'player'), []);
  before = next;
  e.tick(3000);
  next = view();
  assert.deepEqual(soundEvents(before, next, 'player'), ['tick-final']);
  before = next;
  e.pause();
  next = view();
  assert.deepEqual(soundEvents(before, next, 'player'), ['pause']);
  before = next;
  e.tick(10000);
  assert.deepEqual(soundEvents(before, view(), 'player'), []);
  before = view();
  e.resume();
  assert.deepEqual(soundEvents(before, view(), 'player'), ['resume']);
});
test('áudio: feedback de outro competidor não toca no participante ou revela erro na projeção', () => {
  const { e, view, b } = running();
  const before = view(),
    c = e.state.competitors[1];
  e.command(b.id, {
    v: 1,
    roomId: e.state.code,
    matchId: e.state.matchId,
    messageId: 'outro',
    type: 'ANSWER',
    instanceId: c.instanceId,
    optionId: 'b',
    epoch: 0,
  });
  assert.deepEqual(soundEvents(before, view(), 'player'), []);
  assert.deepEqual(soundEvents(before, view(), 'host'), []);
});
test('áudio: liderança, encerramento e final global têm seus próprios avisos', () => {
  const { e, view, answer } = running();
  let before = view();
  answer('a');
  assert.deepEqual(soundEvents(before, view(), 'host'), ['leader']);
  e.state.activeMs = 169000;
  before = view();
  e.state.activeMs = 170000;
  assert.deepEqual(soundEvents(before, view(), 'host'), ['global-warning']);
  before = view();
  e.end();
  const next = view();
  assert.deepEqual(soundEvents(before, next, 'host'), ['finish']);
  assert.deepEqual(soundEvents(next, next, 'host'), []);
});
test('áudio: estado inicial, revanche e snapshots antigos não repetem eventos', () => {
  const { e, view, answer } = running();
  let before = view();
  answer('a');
  const next = view();
  assert.deepEqual(soundEvents(null, next, 'player'), []);
  assert.deepEqual(soundEvents(next, before, 'player'), []);
  e.end();
  e.rematch();
  assert.deepEqual(soundEvents(next, view(), 'player'), []);
});
test('áudio: transição entre perguntas tem som, mas a mesma pergunta não', () => {
  const { e, view, answer } = running();
  answer('a');
  const before = view();
  e.tick(1500);
  const next = view();
  assert.deepEqual(soundEvents(before, next, 'player'), ['question']);
  assert.deepEqual(soundEvents(next, next, 'player'), []);
});
test('áudio: preferências antigas são migradas e volumes inválidos normalizados', () => {
  const storage = (data: Record<string, string>) => ({
    getItem: (key: string) => data[key] ?? null,
  });
  assert.deepEqual(readAudioPreferences(storage({})), DEFAULT_AUDIO);
  assert.equal(
    readAudioPreferences(storage({ 'arducom-sound': 'true', 'arducom-volume': '0' })).master,
    0,
  );
  const value = readAudioPreferences(
    storage({
      'arducom-audio-v2': JSON.stringify({
        enabled: true,
        master: 250,
        effects: -3,
        ambience: 'alto',
        music: false,
      }),
    }),
  );
  assert.deepEqual(value, { enabled: true, master: 100, effects: 0, ambience: 45, music: false });
  assert.deepEqual(
    readAudioPreferences(storage({ 'arducom-audio-v2': 'inválido' })),
    DEFAULT_AUDIO,
  );
});

// Exercise the real scheduler/lifecycle with a minimal audio graph; no browser or speakers required.
class Param {
  value = 0;
  cancelScheduledValues() {}
  setTargetAtTime() {}
  setValueAtTime() {}
  exponentialRampToValueAtTime() {}
}
class Node {
  gain = new Param();
  frequency = new Param();
  detune = new Param();
  Q = new Param();
  delayTime = new Param();
  threshold = new Param();
  knee = new Param();
  ratio = new Param();
  attack = new Param();
  release = new Param();
  type = '';
  onended: (() => void) | null = null;
  stops = 0;
  connect() {}
  disconnect() {}
  start() {}
  stop() {
    this.stops++;
  }
}
class Context {
  currentTime = 0;
  state = 'suspended';
  destination = new Node();
  onstatechange: (() => void) | null = null;
  oscillators: Node[] = [];
  createGain() {
    return new Node();
  }
  createDynamicsCompressor() {
    return new Node();
  }
  createBiquadFilter() {
    return new Node();
  }
  createDelay() {
    return new Node();
  }
  createOscillator() {
    const n = new Node();
    this.oscillators.push(n);
    return n;
  }
  async resume() {
    this.state = 'running';
  }
  async close() {
    this.state = 'closed';
  }
}
test('áudio: ambiente só começa desbloqueado, não duplica loops e para na pausa/mudo', async () => {
  const ctx = new Context(),
    audio = new GameAudio(() => ctx as unknown as AudioContext);
  audio.configure({ ...DEFAULT_AUDIO, enabled: true });
  audio.setAmbience(true);
  assert.equal(ctx.oscillators.length, 0);
  await audio.unlock();
  const count = ctx.oscillators.length;
  assert.ok(count > 0);
  audio.setAmbience(true);
  audio.configure({ ...DEFAULT_AUDIO, enabled: true });
  assert.equal(ctx.oscillators.length, count);
  audio.setAmbience(false);
  assert.ok(ctx.oscillators.every((n) => n.stops >= 2));
  audio.setAmbience(true);
  assert.ok(ctx.oscillators.length > count);
  audio.configure({ ...DEFAULT_AUDIO, enabled: false });
  const muted = ctx.oscillators.length;
  audio.play('correct');
  assert.equal(ctx.oscillators.length, muted);
  audio.dispose();
  assert.equal(ctx.state, 'closed');
  assert.equal(await audio.unlock(), false);
});
test('áudio: bloqueio de reprodução é recuperável e não produz notas', async () => {
  const ctx = new Context();
  ctx.resume = async () => {
    throw new Error('autoplay bloqueado');
  };
  const audio = new GameAudio(() => ctx as unknown as AudioContext);
  audio.configure({ ...DEFAULT_AUDIO, enabled: true });
  assert.equal(await audio.unlock(), false);
  audio.play('correct');
  assert.equal(ctx.oscillators.length, 0);
  audio.dispose();
});
