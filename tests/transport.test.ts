import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import type { DataConnection } from 'peerjs';
import { Session } from '../src/lib/transport/session';
import { GameEngine } from '../src/lib/game/engine';
import type { View } from '../src/lib/game/types';
import bank from '../public/questions/facil.json';
import { validateBank } from '../src/lib/questions/bank';

type Packet = { type: string; id?: string; token?: string; state?: View; error?: string };
class Connection extends EventEmitter {
  open = true;
  sent: Packet[] = [];
  send(data: Packet) {
    this.sent.push(data);
  }
  close() {
    if (this.open) {
      this.open = false;
      this.emit('close');
    }
  }
  receive(data: object) {
    this.emit('data', { v: 1, roomId: 'ABC234', ...data });
  }
}
type Harness = {
  engine: GameEngine;
  accept: (conn: DataConnection) => void;
  connections: Map<string, DataConnection>;
  lastTick: number;
};
function host() {
  const session = new Session(),
    h = session as unknown as Harness;
  h.engine = new GameEngine(
    'ABC234',
    { mode: 'solo', capacity: 2, difficulty: 'facil', minutes: 3, pilot: true },
    validateBank(bank, true),
  );
  h.lastTick = performance.now();
  function connect(name: string) {
    const c = new Connection();
    h.accept(c as unknown as DataConnection);
    c.receive({ type: 'JOIN', name });
    return c;
  }
  return { session, h, connect };
}
test('protocolo: entrada autenticada e snapshot não publica tokens', () => {
  const { h, session, connect } = host(),
    a = connect('Ana'),
    b = connect('Bia');
  const accepted = a.sent.find((m) => m.type === 'ACCEPTED')!;
  assert.ok(accepted.id);
  assert.ok(accepted.token);
  assert.equal(h.engine.state.players.length, 2);
  assert.equal(accepted.state!.playerId, accepted.id);
  const state = b.sent.find((m) => m.type === 'STATE')!;
  assert.ok(!JSON.stringify(state).includes(accepted.token!));
  a.close();
  b.close();
  session.leave();
});
test('protocolo: pedidos não autenticados e poderes de administração são rejeitados', () => {
  const { h, session, connect } = host(),
    a = connect('Ana'),
    b = connect('Bia'),
    id = a.sent.find((m) => m.type === 'ACCEPTED')!.id!;
  const stranger = new Connection();
  h.accept(stranger as unknown as DataConnection);
  stranger.receive({
    type: 'COMMAND',
    command: {
      v: 1,
      type: 'SET_READY',
      roomId: 'ABC234',
      matchId: h.engine.state.matchId,
      messageId: 'estranho',
      ready: true,
    },
  });
  assert.equal(h.engine.state.players.find((p) => p.id === id)!.ready, false);
  a.receive({
    type: 'COMMAND',
    command: {
      v: 1,
      type: 'PAUSE',
      roomId: 'ABC234',
      matchId: h.engine.state.matchId,
      messageId: 'spoof',
    },
  });
  assert.ok(a.sent.find((m) => m.type === 'ACK')?.error);
  assert.equal(h.engine.state.status, 'lobby');
  a.close();
  b.close();
  stranger.close();
  session.leave();
});
test('protocolo: retomada reassocia conexão e conexão anterior perde autoridade', () => {
  const { h, session, connect } = host(),
    a = connect('Ana'),
    identity = a.sent.find((m) => m.type === 'ACCEPTED')!;
  const resumed = new Connection();
  h.accept(resumed as unknown as DataConnection);
  resumed.receive({ type: 'JOIN', id: identity.id, token: identity.token, name: 'Outro nome' });
  assert.equal(a.open, false);
  assert.equal(h.engine.state.players.length, 1);
  assert.equal(h.engine.state.players[0].connected, true);
  a.receive({
    type: 'COMMAND',
    command: {
      v: 1,
      type: 'SET_NAME',
      name: 'Impostor',
      roomId: 'ABC234',
      matchId: h.engine.state.matchId,
      messageId: 'antiga',
    },
  });
  assert.equal(h.engine.state.players[0].name, 'Ana');
  resumed.close();
  session.leave();
});
test('protocolo: token incorreto não ocupa outra vaga nem retoma identidade', () => {
  const { h, session, connect } = host(),
    a = connect('Ana'),
    identity = a.sent.find((m) => m.type === 'ACCEPTED')!;
  const bad = new Connection();
  h.accept(bad as unknown as DataConnection);
  bad.receive({ type: 'JOIN', id: identity.id, token: 'incorreto' });
  assert.ok(bad.sent.some((m) => m.type === 'ERROR'));
  assert.equal(h.engine.state.players.length, 1);
  assert.equal(a.open, true);
  a.close();
  bad.close();
  session.leave();
});
test('protocolo: sala errada e mensagem excessiva não criam participantes', () => {
  const { h, session } = host(),
    c = new Connection();
  h.accept(c as unknown as DataConnection);
  c.receive({ type: 'JOIN', name: 'A', roomId: 'OUTRA2' });
  c.receive({ type: 'JOIN', name: 'A'.repeat(5000) });
  assert.equal(h.engine.state.players.length, 0);
  assert.ok(c.sent.some((m) => m.type === 'ERROR'));
  c.close();
  session.leave();
});
