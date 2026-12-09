import { QUESTION_MS, type View } from '../game/types';

export type SoundCue =
  | 'tap'
  | 'select'
  | 'join'
  | 'ready'
  | 'countdown'
  | 'start'
  | 'correct'
  | 'incorrect'
  | 'timeout'
  | 'tick'
  | 'tick-final'
  | 'question'
  | 'complete'
  | 'pause'
  | 'resume'
  | 'disconnect'
  | 'leader'
  | 'finish'
  | 'global-warning';
export type AudioRole = 'host' | 'player' | 'demo' | null;

export function ownCompetitor(view: View) {
  return view.competitors.find(
    (c) => c.id === view.players.find((p) => p.id === view.playerId)?.competitorId,
  );
}
export function questionSeconds(view: View) {
  const c = ownCompetitor(view);
  return c?.phase === 'question'
    ? Math.max(
        0,
        Math.ceil((QUESTION_MS[view.config.difficulty] - (view.activeMs - c.openedAt)) / 1000),
      )
    : null;
}
function leader(view: View) {
  const sorted = [...view.competitors].sort((a, b) => b.score - a.score);
  return sorted.length > 1 && sorted[0].score > sorted[1].score ? sorted[0].id : null;
}

// Compare confirmed snapshots only. Repeated snapshots and reconnection baselines are silent.
export function soundEvents(
  previous: View | null,
  current: View | null,
  role: AudioRole,
): SoundCue[] {
  if (
    !previous ||
    !current ||
    previous.matchId !== current.matchId ||
    current.version < previous.version
  )
    return [];
  const events: SoundCue[] = [];
  if (current.status !== previous.status) {
    if (current.status === 'playing')
      events.push(previous.status === 'paused' ? 'resume' : 'start');
    if (current.status === 'paused') events.push('pause');
    if (current.status === 'ended') return ['finish'];
  }
  if (current.status === 'countdown') {
    const seconds = Math.ceil(current.countdownMs / 1000);
    if (
      seconds > 0 &&
      (previous.status !== 'countdown' || seconds !== Math.ceil(previous.countdownMs / 1000))
    )
      events.push('countdown');
  }
  if (current.status === 'lobby') {
    if (current.players.some((p) => !previous.players.some((old) => old.id === p.id)))
      events.push('join');
    else if (
      current.players.some(
        (p) => p.ready && !previous.players.find((old) => old.id === p.id)?.ready,
      )
    )
      events.push('ready');
  }
  if (current.status !== 'playing' || previous.status !== 'playing') return events;
  if (role === 'host') {
    const nextLeader = leader(current);
    if (nextLeader && nextLeader !== leader(previous)) events.push('leader');
    const remaining = Math.ceil((current.config.minutes * 60000 - current.activeMs) / 1000);
    const oldRemaining = Math.ceil((previous.config.minutes * 60000 - previous.activeMs) / 1000);
    if (remaining > 0 && remaining <= 10 && remaining !== oldRemaining)
      events.push('global-warning');
    // Projection never announces an opponent's correct/incorrect answer.
    return events;
  }
  const c = ownCompetitor(current),
    old = ownCompetitor(previous);
  if (!c || !old) return events;
  if (c.phase === 'feedback' && (old.phase !== 'feedback' || old.instanceId !== c.instanceId)) {
    const answer = c.history.at(-1);
    if (answer) events.push(answer.correct ? 'correct' : answer.by ? 'incorrect' : 'timeout');
  } else if (c.phase === 'finished' && old.phase !== 'finished') events.push('complete');
  else if (c.phase === 'question' && old.instanceId !== c.instanceId) events.push('question');
  else if (c.phase === 'question' && old.phase === 'question') {
    const seconds = questionSeconds(current),
      oldSeconds = questionSeconds(previous);
    if (seconds !== null && seconds > 0 && seconds <= 5 && seconds !== oldSeconds)
      events.push(seconds <= 2 ? 'tick-final' : 'tick');
  }
  return events;
}
