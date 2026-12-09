import type { Peer, DataConnection } from 'peerjs';
import { GameEngine, roomCode, uid } from '../game/engine';
import type { Command, Config, Question, View } from '../game/types';

type Identity = { code: string; id: string; token: string; name: string };
type Wire = {
  v: 1;
  type: string;
  roomId: string;
  matchId?: string;
  messageId?: string;
  name?: string;
  id?: string;
  token?: string;
  state?: View;
  error?: string;
  command?: Command;
};
export type SessionSnapshot = {
  role: 'host' | 'player' | 'demo' | null;
  view: View | null;
  connecting: boolean;
  online: boolean;
  error: string;
};
const initial: SessionSnapshot = {
  role: null,
  view: null,
  connecting: false,
  online: false,
  error: '',
};
const PREFIX = 'arducom-quiz-v1-';

export class Session {
  snapshot: SessionSnapshot = initial;
  private listeners = new Set<() => void>();
  private peer?: Peer;
  private hostConnection?: DataConnection;
  private connections = new Map<string, DataConnection>();
  private lastSeen = new Map<string, number>();
  private lastHost = 0;
  private identity?: Identity;
  private engine?: GameEngine;
  private timer?: ReturnType<typeof setInterval>;
  private lastTick = 0;
  private lastBroadcast = 0;
  private generation = 0;
  private reconnectAt = 0;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  getSnapshot = () => this.snapshot;
  getServerSnapshot = () => initial;
  private update(data: Partial<SessionSnapshot>) {
    this.snapshot = { ...this.snapshot, ...data };
    this.listeners.forEach((l) => l());
  }
  clearError = () => this.update({ error: '' });
  private fail(error: unknown) {
    this.update({
      error: error instanceof Error ? error.message : String(error),
      connecting: false,
    });
  }
  private send(conn: DataConnection | undefined, data: Omit<Wire, 'v' | 'roomId'>) {
    if (conn?.open)
      try {
        conn.send({ ...data, v: 1, roomId: this.engine?.state.code || this.identity?.code || '' });
      } catch {
        /* Heartbeat detects connection loss. */
      }
  }
  private publish() {
    if (!this.engine) return;
    this.update({
      view: this.engine.view(this.snapshot.role === 'demo' ? this.identity?.id : undefined),
    });
    this.connections.forEach((conn, id) =>
      this.send(conn, { type: 'STATE', state: this.engine!.view(id) }),
    );
  }
  private syncClock() {
    if (!this.engine) return;
    const now = performance.now(),
      delta = now - this.lastTick;
    this.lastTick = now;
    if (delta > 4000 && this.engine.state.status === 'playing')
      this.engine.pause(
        'O computador do mediador ficou inativo. Confira as conexões antes de retomar.',
      );
    else this.engine.tick(delta);
  }
  private runHost() {
    this.lastTick = performance.now();
    this.timer = setInterval(() => {
      this.syncClock();
      const now = performance.now();
      if (this.snapshot.role === 'demo' && this.engine?.state.status === 'playing') {
        const bot = this.engine.state.players[1],
          c = this.engine.state.competitors[1];
        if (c.phase === 'question' && this.engine.state.activeMs - c.openedAt > 7000)
          this.engine.command(
            bot.id,
            this.makeCommand('ANSWER', {
              instanceId: c.instanceId,
              optionId: this.engine.questions[c.index].options[c.index % 4].id,
              epoch: this.engine.state.epoch,
            }),
          );
      }
      this.connections.forEach((conn, id) => {
        if (
          now - (this.lastSeen.get(id) || now) > 6000 &&
          this.engine?.state.players.find((p) => p.id === id)?.connected
        ) {
          this.engine.disconnect(id);
          conn.close();
        }
      });
      if (now - this.lastBroadcast >= 200) {
        this.lastBroadcast = now;
        this.publish();
      }
    }, 100);
  }
  async create(config: Config, questions: Question[]) {
    this.leave();
    const generation = this.generation;
    this.update({ connecting: true, role: 'host', error: '' });
    try {
      const { default: Peer } = await import('peerjs');
      for (let attempt = 0; attempt < 4; attempt++) {
        const code = roomCode(),
          peer = new Peer(PREFIX + code);
        this.peer = peer;
        try {
          await new Promise<void>((resolve, reject) => {
            const timeout = setTimeout(
              () =>
                reject(
                  new Error(
                    'O serviço de conexão não respondeu. Verifique a internet e tente novamente.',
                  ),
                ),
              15000,
            );
            peer.once('open', () => {
              clearTimeout(timeout);
              resolve();
            });
            peer.once('error', (e) => {
              clearTimeout(timeout);
              reject(e);
            });
          });
        } catch (e) {
          peer.destroy();
          if ((e as { type?: string }).type === 'unavailable-id' && attempt < 3) continue;
          throw e;
        }
        if (generation !== this.generation) {
          peer.destroy();
          return;
        }
        this.engine = new GameEngine(code, config, questions);
        peer.on('connection', (conn) => this.accept(conn));
        peer.on('disconnected', () => {
          if (!peer.destroyed) peer.reconnect();
        });
        peer.on('error', (e) =>
          this.fail(new Error(`Falha de conexão: ${e.type}. Confira a rede e tente novamente.`)),
        );
        this.update({ connecting: false, online: true });
        this.publish();
        this.runHost();
        return;
      }
    } catch (e) {
      if (generation === this.generation) {
        this.peer?.destroy();
        this.fail(e);
        this.update({ role: null, online: false });
      }
      throw e;
    }
  }
  private accept(conn: DataConnection) {
    let authenticated: string | undefined;
    const timeout = setTimeout(() => {
      if (!authenticated) conn.close();
    }, 10000);
    conn.on('data', (raw) => {
      try {
        if (!raw || typeof raw !== 'object' || JSON.stringify(raw).length > 4096) return;
        const message = raw as Wire;
        if (message.v !== 1 || message.roomId !== this.engine?.state.code) {
          this.send(conn, { type: 'ERROR', error: 'Código ou versão incompatível.' });
          return;
        }
        if (message.type === 'JOIN' && !authenticated) {
          this.syncClock();
          let identity: { id: string; token: string };
          if (message.id && message.token) {
            this.engine!.rejoin(message.id, message.token);
            identity = { id: message.id, token: message.token };
          } else identity = this.engine!.join(typeof message.name === 'string' ? message.name : '');
          const old = this.connections.get(identity.id);
          this.connections.set(identity.id, conn);
          authenticated = identity.id;
          if (old && old !== conn) old.close();
          this.lastSeen.set(identity.id, performance.now());
          this.send(conn, { type: 'ACCEPTED', ...identity, state: this.engine!.view(identity.id) });
          this.publish();
        } else if (authenticated && this.connections.get(authenticated) === conn) {
          this.lastSeen.set(authenticated, performance.now());
          if (message.type === 'PING') this.send(conn, { type: 'PONG' });
          if (message.type === 'COMMAND' && message.command) {
            this.syncClock();
            const error = this.engine!.command(authenticated, message.command);
            this.send(conn, {
              type: 'ACK',
              messageId: message.command.messageId,
              error: error || undefined,
            });
            this.publish();
            if (message.command.type === 'LEAVE' && !error) {
              this.connections.delete(authenticated);
              conn.close();
            }
          }
        }
      } catch (e) {
        this.send(conn, { type: 'ERROR', error: (e as Error).message });
      }
    });
    conn.on('close', () => {
      clearTimeout(timeout);
      if (authenticated && this.connections.get(authenticated) === conn) {
        this.engine?.disconnect(authenticated);
        this.connections.delete(authenticated);
        this.publish();
      }
    });
    conn.on('error', () => conn.close());
  }
  async join(code: string, name: string, resume = false) {
    this.leave(false);
    const generation = this.generation;
    this.update({ role: 'player', connecting: true, error: '' });
    try {
      if (!/^[A-HJ-NP-Z2-9]{6}$/.test(code))
        throw new Error('Digite os seis caracteres do código da sala.');
      let stored: Identity | undefined;
      if (resume)
        try {
          stored = JSON.parse(sessionStorage.getItem('arducom-session') || 'null') || undefined;
        } catch {
          /* Invalid browser storage is ignored. */
        }
      this.identity = stored?.code === code ? stored : { code, id: '', token: '', name };
      const { default: Peer } = await import('peerjs');
      if (generation !== this.generation) return;
      const peer = new Peer();
      this.peer = peer;
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(
          () => reject(new Error('Não foi possível acessar o serviço de conexão.')),
          15000,
        );
        peer.once('open', () => {
          clearTimeout(timeout);
          resolve();
        });
        peer.once('error', (e) => {
          clearTimeout(timeout);
          reject(e);
        });
      });
      peer.on('error', (e) =>
        this.fail(
          new Error(
            e.type === 'peer-unavailable'
              ? 'Sala indisponível ou conexão bloqueada. Confira o código e a rede.'
              : `Falha de conexão (${e.type}). Tente novamente.`,
          ),
        ),
      );
      peer.on('disconnected', () => {
        if (!peer.destroyed) peer.reconnect();
      });
      this.connectPlayer();
      this.timer = setInterval(() => {
        const now = performance.now();
        if (now - this.lastHost > 6000) {
          this.update({ online: false });
          if (this.identity?.id && now > this.reconnectAt) {
            this.reconnectAt = now + 4000;
            this.connectPlayer();
          }
        }
        this.send(this.hostConnection, { type: 'PING' });
      }, 2000);
    } catch (e) {
      if (generation === this.generation) this.fail(e);
      throw e;
    }
  }
  private connectPlayer() {
    if (!this.peer || !this.identity) return;
    const conn = this.peer.connect(PREFIX + this.identity.code, {
      reliable: true,
      serialization: 'json',
    });
    const previous = this.hostConnection;
    this.hostConnection = conn;
    previous?.close();
    this.lastHost = performance.now();
    conn.on('open', () =>
      this.send(conn, {
        type: 'JOIN',
        name: this.identity!.name,
        id: this.identity!.id || undefined,
        token: this.identity!.token || undefined,
      }),
    );
    conn.on('data', (raw) => {
      if (this.hostConnection !== conn || !raw || typeof raw !== 'object') return;
      const m = raw as Wire;
      if (m.v !== 1 || m.roomId !== this.identity?.code) return;
      this.lastHost = performance.now();
      if (m.type === 'ACCEPTED' && m.id && m.token && m.state) {
        this.identity = { ...this.identity!, id: m.id, token: m.token };
        try {
          sessionStorage.setItem('arducom-session', JSON.stringify(this.identity));
          localStorage.setItem('arducom-name', this.identity.name);
        } catch {
          /* Storage is optional. */
        }
        this.update({ connecting: false, online: true, view: m.state, error: '' });
      }
      if (
        m.type === 'STATE' &&
        m.state &&
        (!this.snapshot.view || m.state.version >= this.snapshot.view.version)
      )
        this.update({ view: m.state, online: true, connecting: false });
      if (m.type === 'PONG') this.update({ online: true });
      if (m.type === 'REMOVED') {
        this.leave();
        this.fail(new Error(m.error || 'O mediador removeu você da sala.'));
        return;
      }
      if ((m.type === 'ERROR' || m.type === 'ACK') && m.error) this.fail(new Error(m.error));
    });
    conn.on('close', () => {
      if (this.hostConnection === conn) this.update({ online: false, connecting: false });
    });
    conn.on('error', () => {
      if (this.hostConnection === conn)
        this.fail(new Error('Não foi possível conectar à sala. Confira o código e a rede.'));
    });
    setTimeout(() => {
      if (this.hostConnection === conn && !this.snapshot.online)
        this.fail(
          new Error(
            'A sala não respondeu. Confira se o mediador está com a página aberta e tente novamente.',
          ),
        );
    }, 15000);
  }
  demo(questions: Question[]) {
    this.leave();
    this.engine = new GameEngine(
      'DEMO',
      { mode: 'solo', capacity: 2, difficulty: questions[0].difficulty, minutes: 3, pilot: true },
      questions,
    );
    const identity = this.engine.join('Você'),
      bot = this.engine.join('Ardu ⬢ demonstração');
    this.identity = { ...identity, code: 'DEMO', name: 'Você' };
    this.engine.state.players.forEach((p) => (p.ready = true));
    this.engine.start();
    this.update({ role: 'demo', online: true, connecting: false, error: '' });
    this.publish();
    this.runHost();
    void bot;
  }
  makeCommand(type: Command['type'], data: Partial<Command> = {}): Command {
    const state = this.engine?.state || this.snapshot.view;
    return {
      ...data,
      v: 1,
      type,
      roomId: state?.code || '',
      matchId: state?.matchId || '',
      messageId: uid(),
    };
  }
  command(type: Command['type'], data: Partial<Command> = {}) {
    const cmd = this.makeCommand(type, data);
    if (this.snapshot.role === 'demo') {
      this.syncClock();
      const error = this.engine!.command(this.identity!.id, cmd);
      if (error) this.fail(new Error(error));
      this.publish();
    } else this.send(this.hostConnection, { type: 'COMMAND', command: cmd });
  }
  admin(
    action: 'start' | 'pause' | 'resume' | 'end' | 'cancel' | 'rematch' | 'remove',
    id?: string,
  ) {
    if (!this.engine || !['host', 'demo'].includes(this.snapshot.role || '')) return;
    try {
      this.syncClock();
      if (action === 'remove') {
        this.engine.remove(id!);
        this.send(this.connections.get(id!), {
          type: 'REMOVED',
          error: 'O mediador removeu você da sala.',
        });
        const removedConnection = this.connections.get(id!);
        this.connections.delete(id!);
        // Give the reliable data channel time to deliver the removal notice.
        setTimeout(() => removedConnection?.close(), 250);
      } else this.engine[action]();
      this.publish();
    } catch (e) {
      this.fail(e);
    }
  }
  leave(clear = true) {
    this.generation++;
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
    if (this.snapshot.role === 'player')
      this.send(this.hostConnection, { type: 'COMMAND', command: this.makeCommand('LEAVE') });
    this.connections.clear();
    this.peer?.destroy();
    this.peer = undefined;
    this.hostConnection = undefined;
    this.engine = undefined;
    this.identity = undefined;
    this.lastSeen.clear();
    if (clear)
      try {
        sessionStorage.removeItem('arducom-session');
      } catch {
        /* Storage is optional. */
      }
    this.update(initial);
  }
  storedIdentity(): Identity | null {
    try {
      return JSON.parse(sessionStorage.getItem('arducom-session') || 'null');
    } catch {
      return null;
    }
  }
}
