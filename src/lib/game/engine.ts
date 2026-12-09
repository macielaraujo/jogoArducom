import {
  COLORS,
  QUESTION_MS,
  type Config,
  type State,
  type Question,
  type Command,
  type View,
  type Competitor,
} from './types';

export const uid = () => crypto.randomUUID();
export function roomCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(
    crypto.getRandomValues(new Uint8Array(6)),
    (n) => alphabet[n % alphabet.length],
  ).join('');
}
export function pointsFor(correct: boolean, elapsed: number, duration: number) {
  return correct && elapsed >= 0 && elapsed < duration
    ? Math.round(600 + 400 * Math.max(0, Math.min(1, (duration - elapsed) / duration)))
    : 0;
}
export function compare(a: Competitor, b: Competitor) {
  return b.score - a.score || b.correct - a.correct || a.correctTime - b.correctTime;
}
export class GameEngine {
  state: State;
  questions: Question[];
  private tokens = new Map<string, string>();
  private processed = new Map<string, { playerId: string; error: string | null }>();
  constructor(code: string, config: Config, questions: Question[]) {
    if (
      !questions.length ||
      ![2, 4, 6, 8, 10, 12].includes(config.capacity) ||
      (config.mode === 'teams' && config.capacity < 4) ||
      ![3, 5, 8, 10].includes(config.minutes) ||
      questions.some((q) => q.difficulty !== config.difficulty)
    )
      throw new Error('Configuração ou banco inválido.');
    this.questions = [...questions];
    for (let i = this.questions.length - 1; i > 0; i--) {
      const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
      [this.questions[i], this.questions[j]] = [this.questions[j], this.questions[i]];
    }
    this.state = {
      code,
      config,
      matchId: uid(),
      version: 0,
      epoch: 0,
      status: 'lobby',
      activeMs: 0,
      countdownMs: 3000,
      reason: '',
      questionCount: questions.length,
      bankVersion: config.pilot ? 'piloto-1' : config.bankVersion || 'importado-sem-versao',
      players: [],
      competitors:
        config.mode === 'teams'
          ? [
              this.competitor('t1', 'Circuito', COLORS[0]),
              this.competitor('t2', 'Faísca', COLORS[1]),
            ]
          : [],
    };
  }
  private competitor(id: string, name: string, color: string): Competitor {
    return {
      id,
      name,
      color,
      score: 0,
      correct: 0,
      wrong: 0,
      expired: 0,
      correctTime: 0,
      index: 0,
      phase: 'question',
      openedAt: 0,
      feedbackUntil: 0,
      instanceId: uid(),
      history: [],
    };
  }
  private changed() {
    this.state.version++;
  }
  join(name: string) {
    if (this.state.status !== 'lobby')
      throw new Error('A partida já começou. Apenas reconexões são permitidas.');
    if (this.state.players.length >= this.state.config.capacity)
      throw new Error('Esta sala está cheia.');
    if (!name.trim() || name.trim().length > 24)
      throw new Error('Use um apelido de 1 a 24 caracteres.');
    const id = uid(),
      token = uid();
    this.tokens.set(id, token);
    if (this.state.config.mode === 'solo')
      this.state.competitors.push(
        this.competitor(id, name.trim(), COLORS[this.state.players.length]),
      );
    this.state.players.push({
      id,
      name: name.trim(),
      competitorId: this.state.config.mode === 'solo' ? id : '',
      ready: false,
      connected: true,
    });
    this.changed();
    return { id, token };
  }
  rejoin(id: string, token: string) {
    if (this.tokens.get(id) !== token || !this.state.players.some((p) => p.id === id))
      throw new Error('Sessão de retomada inválida. Entre novamente.');
    const p = this.state.players.find((p) => p.id === id)!;
    p.connected = true;
    p.disconnectedAt = undefined;
    this.changed();
  }
  disconnect(id: string) {
    const p = this.state.players.find((p) => p.id === id);
    if (!p) return;
    p.connected = false;
    p.disconnectedAt = Date.now();
    if (this.state.status === 'playing')
      this.pause(`A conexão de ${p.name} foi interrompida. Aguardando reconexão.`);
    if (this.state.status === 'countdown') {
      this.state.status = 'lobby';
      this.state.countdownMs = 3000;
    }
    this.changed();
  }
  remove(id: string) {
    if (this.state.status !== 'lobby') return;
    this.state.players = this.state.players.filter((p) => p.id !== id);
    this.tokens.delete(id);
    if (this.state.config.mode === 'solo')
      this.state.competitors = this.state.competitors.filter((c) => c.id !== id);
    this.changed();
  }
  canStart() {
    const s = this.state;
    if (s.players.length !== s.config.capacity)
      return `Aguardando ${s.config.capacity - s.players.length} participante(s).`;
    if (s.players.some((p) => !p.connected)) return 'Aguardando a reconexão dos participantes.';
    if (s.players.some((p) => !p.competitorId)) return 'Todos precisam escolher uma equipe.';
    if (s.players.some((p) => !p.ready)) return 'Todos precisam confirmar que estão prontos.';
    return '';
  }
  start() {
    const reason = this.canStart();
    if (reason) throw new Error(reason);
    if (this.state.status !== 'lobby') return;
    this.state.status = 'countdown';
    this.state.countdownMs = 3000;
    this.changed();
  }
  pause(reason = 'Pausa do mediador. Respire e combine a próxima jogada.') {
    if (this.state.status !== 'playing') return;
    this.state.status = 'paused';
    this.state.epoch++;
    this.state.reason = reason;
    this.changed();
  }
  resume() {
    if (this.state.status !== 'paused') return;
    if (this.state.players.some((p) => !p.connected))
      throw new Error('Todos os participantes precisam estar conectados para retomar.');
    this.state.status = 'playing';
    this.state.reason = '';
    this.changed();
  }
  end(reason = 'Partida encerrada pelo mediador') {
    if (['ended', 'cancelled'].includes(this.state.status)) return;
    this.state.status = 'ended';
    this.state.reason = reason;
    this.state.epoch++;
    this.changed();
  }
  cancel() {
    this.state.status = 'cancelled';
    this.state.reason = 'Sala cancelada pelo mediador.';
    this.changed();
  }
  rematch() {
    if (this.state.status !== 'ended') return;
    this.state.matchId = uid();
    this.state.status = 'lobby';
    this.state.activeMs = 0;
    this.state.countdownMs = 3000;
    this.state.epoch++;
    this.state.reason = '';
    this.state.competitors = this.state.competitors.map((c) =>
      this.competitor(c.id, c.name, c.color),
    );
    this.state.players.forEach((p) => (p.ready = false));
    this.processed.clear();
    this.changed();
  }
  tick(delta: number) {
    const s = this.state;
    if (s.status === 'countdown') {
      s.countdownMs = Math.max(0, s.countdownMs - delta);
      if (!s.countdownMs) {
        s.status = 'playing';
        s.activeMs = 0;
      }
      this.changed();
      return;
    }
    if (s.status !== 'playing') return;
    s.activeMs += Math.max(0, delta);
    if (s.activeMs >= s.config.minutes * 60000) {
      s.activeMs = s.config.minutes * 60000;
      this.end('Tempo da partida esgotado');
      return;
    }
    for (const c of s.competitors) {
      if (c.phase === 'question' && s.activeMs >= c.openedAt + QUESTION_MS[s.config.difficulty])
        this.closeQuestion(c, null, '');
      if (c.phase === 'feedback' && s.activeMs >= c.feedbackUntil) {
        c.index++;
        c.instanceId = uid();
        c.openedAt = s.activeMs;
        c.phase = c.index >= this.questions.length ? 'finished' : 'question';
      }
    }
    if (s.competitors.every((c) => c.phase === 'finished'))
      this.end('Todos concluíram as perguntas');
    this.changed();
  }
  private closeQuestion(c: Competitor, optionId: string | null, by: string) {
    const s = this.state,
      q = this.questions[c.index],
      elapsed = s.activeMs - c.openedAt;
    const correct = optionId === q.correctOptionId,
      points = pointsFor(correct, elapsed, QUESTION_MS[s.config.difficulty]);
    c.score += points;
    if (!optionId) c.expired++;
    else if (correct) {
      c.correct++;
      c.correctTime += elapsed;
    } else c.wrong++;
    c.history.push({ questionId: q.id, optionId, correct, points, elapsed, by });
    c.phase = 'feedback';
    c.feedbackUntil = s.activeMs + 1500;
  }
  command(playerId: string, cmd: Command): string | null {
    if (
      cmd.v !== 1 ||
      cmd.roomId !== this.state.code ||
      cmd.matchId !== this.state.matchId ||
      typeof cmd.messageId !== 'string' ||
      cmd.messageId.length > 100
    )
      return 'Pedido incompatível com esta partida.';
    const cached = this.processed.get(cmd.messageId);
    if (cached) return cached.playerId === playerId ? cached.error : 'Pedido inválido.';
    let error: string | null = null;
    try {
      this.apply(playerId, cmd);
    } catch (e) {
      error = (e as Error).message;
    }
    this.processed.set(cmd.messageId, { playerId, error });
    if (this.processed.size > 5000) this.processed.delete(this.processed.keys().next().value!);
    return error;
  }
  private apply(id: string, cmd: Command) {
    const s = this.state,
      p = s.players.find((p) => p.id === id);
    if (!p || !p.connected) throw new Error('Participante não conectado.');
    if (cmd.type === 'ANSWER') {
      if (s.status !== 'playing' || cmd.epoch !== s.epoch)
        throw new Error('A partida está pausada ou este envio é antigo.');
      if (s.activeMs >= s.config.minutes * 60000) {
        this.end('Tempo da partida esgotado');
        throw new Error('O tempo acabou.');
      }
      const c = s.competitors.find((c) => c.id === p.competitorId)!;
      if (!c || c.phase !== 'question' || cmd.instanceId !== c.instanceId)
        throw new Error('Esta questão já foi encerrada.');
      if (s.activeMs >= c.openedAt + QUESTION_MS[s.config.difficulty]) {
        this.closeQuestion(c, null, '');
        this.changed();
        throw new Error('Tempo da questão esgotado.');
      }
      if (!this.questions[c.index].options.some((o) => o.id === cmd.optionId))
        throw new Error('Alternativa inválida.');
      this.closeQuestion(c, cmd.optionId!, p.name);
      this.changed();
      return;
    }
    if (s.status !== 'lobby') throw new Error('A organização fica bloqueada após o início.');
    if (cmd.type === 'LEAVE') {
      this.remove(id);
      return;
    }
    if (cmd.type === 'SET_READY') {
      if (!p.competitorId) throw new Error('Escolha uma equipe primeiro.');
      p.ready = cmd.ready === true;
      this.changed();
      return;
    }
    if (p.ready) throw new Error('Retire a prontidão antes de editar.');
    if (cmd.type === 'SET_NAME') {
      if (typeof cmd.name !== 'string' || !cmd.name.trim() || cmd.name.trim().length > 24)
        throw new Error('Use um apelido de 1 a 24 caracteres.');
      p.name = cmd.name.trim();
      if (s.config.mode === 'solo') s.competitors.find((c) => c.id === id)!.name = p.name;
    } else if (cmd.type === 'JOIN_TEAM' && s.config.mode === 'teams') {
      if (
        !s.competitors.some((c) => c.id === cmd.teamId) ||
        s.players.filter((p) => p.competitorId === cmd.teamId).length >= s.config.capacity / 2
      )
        throw new Error('Essa equipe não tem vagas.');
      p.competitorId = cmd.teamId!;
    } else if (cmd.type === 'SET_TEAM' && s.config.mode === 'teams') {
      const c = s.competitors.find((c) => c.id === p.competitorId);
      if (
        !c ||
        typeof cmd.name !== 'string' ||
        !cmd.name.trim() ||
        cmd.name.trim().length > 24 ||
        !COLORS.includes(cmd.color || '') ||
        s.competitors.some((other) => other.id !== c.id && other.color === cmd.color)
      )
        throw new Error('Escolha um nome e uma cor diferente da outra equipe.');
      c.name = cmd.name.trim();
      c.color = cmd.color!;
      s.players.filter((p) => p.competitorId === c.id).forEach((p) => (p.ready = false));
    } else throw new Error('Comando não permitido.');
    p.ready = false;
    this.changed();
  }
  view(playerId?: string): View {
    const state = structuredClone(this.state);
    // During the game only the latest feedback is public; no submitted alternatives.
    if (state.status !== 'ended')
      state.competitors.forEach(
        (c) => (c.history = c.history.slice(-1).map((h) => ({ ...h, optionId: null }))),
      );
    const c = this.state.competitors.find(
      (c) => c.id === this.state.players.find((p) => p.id === playerId)?.competitorId,
    );
    const q = c && c.phase === 'question' ? this.questions[c.index] : undefined;
    const currentQuestion = q
      ? {
          id: q.id,
          difficulty: q.difficulty,
          category: q.category,
          question: q.question,
          options: q.options,
        }
      : undefined;
    return {
      ...state,
      playerId,
      currentQuestion,
      ...(state.status === 'ended' ? { review: this.questions } : {}),
    };
  }
}
