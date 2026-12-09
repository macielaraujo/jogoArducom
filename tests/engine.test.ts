import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine, pointsFor, compare, roomCode } from '../src/lib/game/engine';
import type { Command, Config, Question } from '../src/lib/game/types';
import { validateBank } from '../src/lib/questions/bank';

const q: Question = {
  id: 'q1',
  difficulty: 'facil',
  category: 'teste',
  question: 'Escolha A',
  options: [
    { id: 'a', text: 'Um' },
    { id: 'b', text: 'Dois' },
    { id: 'c', text: 'Três' },
    { id: 'd', text: 'Quatro' },
  ],
  correctOptionId: 'a',
  explanation: 'Explicação de teste.',
  reviewStatus: 'aprovada',
};
const config: Config = {
  mode: 'teams',
  capacity: 4,
  difficulty: 'facil',
  minutes: 3,
  pilot: false,
};
function setup() {
  const e = new GameEngine('ABC234', config, [q, { ...q, id: 'q2' }, { ...q, id: 'q3' }]);
  const players = ['Ana', 'Bia', 'Caio', 'Davi'].map((name) => e.join(name));
  const send = (index: number, type: Command['type'], data: Partial<Command> = {}) =>
    e.command(players[index].id, {
      v: 1,
      roomId: e.state.code,
      matchId: e.state.matchId,
      messageId: crypto.randomUUID(),
      type,
      ...data,
    });
  players.forEach((p, i) => {
    send(i, 'JOIN_TEAM', { teamId: i < 2 ? 't1' : 't2' });
    send(i, 'SET_READY', { ready: true });
  });
  return { e, players, send };
}
function running() {
  const s = setup();
  s.e.start();
  s.e.tick(3000);
  return s;
}
test('pontuação: exemplos do guia e limite exclusivo', () => {
  assert.equal(pointsFor(true, 3000, 30000), 960);
  assert.equal(pointsFor(true, 15000, 30000), 800);
  assert.equal(pointsFor(true, 27000, 30000), 640);
  assert.equal(pointsFor(true, 30000, 30000), 0);
  assert.equal(pointsFor(true, 31000, 30000), 0);
  assert.equal(pointsFor(false, 1000, 30000), 0);
});
test('vagas simultâneas e bloqueio de início', () => {
  const e = new GameEngine('ABC234', config, [q]);
  const a = e.join('A'),
    b = e.join('B'),
    c = e.join('C');
  for (const id of [a.id, b.id, c.id]) {
    const error = e.command(id, {
      v: 1,
      roomId: e.state.code,
      matchId: e.state.matchId,
      messageId: crypto.randomUUID(),
      type: 'JOIN_TEAM',
      teamId: 't1',
    });
    assert.equal(!!error, id === c.id);
  }
  assert.equal(e.state.players.filter((p) => p.competitorId === 't1').length, 2);
  assert.throws(() => e.start());
  e.join('D');
  assert.throws(() => e.join('E'), /cheia/);
});
test('primeira resposta da equipe vence; duplicata não soma', () => {
  const { e, players, send } = running();
  e.tick(3000);
  const c = e.state.competitors[0];
  const data = {
    instanceId: c.instanceId,
    optionId: 'a',
    epoch: e.state.epoch,
    messageId: 'mesma-resposta',
  };
  assert.equal(send(0, 'ANSWER', data), null);
  assert.equal(c.score, 960);
  assert.equal(send(0, 'ANSWER', data), null);
  assert.equal(c.score, 960);
  assert.ok(send(1, 'ANSWER', { ...data, messageId: 'outro-envio' }));
  assert.equal(c.history.length, 1);
  assert.ok(send(2, 'ANSWER', { ...data, messageId: 'outra-equipe' }));
  assert.ok(
    e.command(players[1].id, {
      v: 1,
      roomId: e.state.code,
      matchId: e.state.matchId,
      messageId: 'mesma-resposta',
      type: 'ANSWER',
    }),
  );
});
test('avança independente e rejeita instância antiga', () => {
  const { e, send } = running();
  const first = e.state.competitors[0].instanceId;
  send(0, 'ANSWER', { instanceId: first, optionId: 'b', epoch: 0 });
  e.tick(1500);
  assert.equal(e.state.competitors[0].index, 1);
  assert.equal(e.state.competitors[1].index, 0);
  assert.ok(send(0, 'ANSWER', { instanceId: first, optionId: 'a', epoch: 0 }));
  assert.equal(e.state.competitors[0].score, 0);
});
test('pausa congela tempos e invalida envios anteriores', () => {
  const { e, send } = running();
  e.tick(22000);
  const instanceId = e.state.competitors[0].instanceId;
  e.pause();
  e.tick(150000);
  assert.equal(e.state.activeMs, 22000);
  e.resume();
  assert.ok(send(0, 'ANSWER', { instanceId, optionId: 'a', epoch: 0 }));
  e.tick(7999);
  assert.equal(e.state.competitors[0].phase, 'question');
  e.tick(1);
  assert.equal(e.state.competitors[0].expired, 1);
});
test('prazo checado ao receber resposta sem depender do timer visual', () => {
  const { e, send } = running();
  const c = e.state.competitors[0];
  e.state.activeMs = 30000;
  assert.ok(send(0, 'ANSWER', { instanceId: c.instanceId, optionId: 'a', epoch: 0 }));
  assert.equal(c.expired, 1);
  assert.equal(c.score, 0);
});
test('fim global e manual excluem questão aberta das estatísticas', () => {
  const { e } = running();
  e.tick(180000);
  assert.equal(e.state.status, 'ended');
  assert.equal(e.state.competitors[0].expired, 0);
  const { e: manual } = running();
  manual.tick(1000);
  manual.end();
  assert.equal(manual.state.competitors[0].history.length, 0);
  const snapshot = JSON.stringify(manual.state);
  manual.tick(10000);
  manual.end();
  assert.equal(JSON.stringify(manual.state), snapshot);
});
test('desconexão pausa; token inválido falha; retomada preserva vaga', () => {
  const { e, players } = running();
  e.tick(5000);
  e.disconnect(players[0].id);
  assert.equal(e.state.status, 'paused');
  assert.throws(() => e.resume());
  assert.throws(() => e.rejoin(players[0].id, 'fake'));
  e.rejoin(players[0].id, players[0].token);
  e.resume();
  assert.equal(e.state.activeMs, 5000);
  assert.equal(e.state.players.length, 4);
});
test('mudança de equipe cancela prontidão de seus integrantes', () => {
  const { e, send } = setup();
  send(0, 'SET_READY', { ready: false });
  assert.equal(send(0, 'SET_TEAM', { name: 'Robôs', color: '#94a9ff' }), null);
  assert.equal(e.state.players[1].ready, false);
  assert.equal(e.state.players[2].ready, true);
  assert.ok(send(0, 'SET_TEAM', { name: 'Robôs', color: e.state.competitors[1].color }));
});
test('snapshot de jogador não contém gabarito, tokens ou outras perguntas', () => {
  const { e, players } = running();
  const v = e.view(players[0].id);
  const json = JSON.stringify(v);
  assert.ok(v.currentQuestion);
  assert.ok(!json.includes('correctOptionId'));
  assert.ok(!json.includes('explanation'));
  assert.ok(!json.includes(players[1].token));
  assert.ok(!e.view().currentQuestion);
});
test('revanche gera matchId novo, zera placar e exige prontidão', () => {
  const { e, send } = running();
  const id = e.state.matchId;
  send(0, 'ANSWER', { instanceId: e.state.competitors[0].instanceId, optionId: 'a', epoch: 0 });
  e.end();
  e.rematch();
  assert.notEqual(e.state.matchId, id);
  assert.equal(e.state.competitors[0].score, 0);
  assert.equal(e.state.players.length, 4);
  assert.ok(e.state.players.every((p) => !p.ready));
});
test('desempate usa pontos, acertos, tempo e permite igualdade', () => {
  const { e } = setup();
  const a = e.state.competitors[0],
    b = e.state.competitors[1];
  assert.equal(compare(a, b), 0);
  a.score = 100;
  assert.ok(compare(a, b) < 0);
  b.score = 100;
  a.correct = 1;
  assert.ok(compare(a, b) < 0);
  b.correct = 1;
  a.correctTime = 1000;
  b.correctTime = 2000;
  assert.ok(compare(a, b) < 0);
});
test('validador rejeita rascunho, IDs duplicados e alternativas inválidas', () => {
  assert.throws(() => validateBank({ questions: [{ ...q, reviewStatus: 'rascunho' }] }));
  assert.equal(validateBank({ questions: [{ ...q, reviewStatus: 'rascunho' }] }, true).length, 1);
  assert.throws(() => validateBank({ questions: [q, q] }));
  assert.throws(() => validateBank({ questions: [{ ...q, correctOptionId: 'z' }] }));
  assert.throws(() => validateBank({ questions: [{ ...q, options: q.options.slice(1) }] }));
  assert.throws(() => validateBank({ questions: [] }));
});
test('códigos aleatórios têm seis caracteres sem símbolos ambíguos', () => {
  for (let i = 0; i < 50; i++) assert.match(roomCode(), /^[A-HJ-NP-Z2-9]{6}$/);
});
