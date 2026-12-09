export type Difficulty = 'facil' | 'media' | 'dificil';
export type Status = 'lobby' | 'countdown' | 'playing' | 'paused' | 'ended' | 'cancelled';
export type Option = { id: string; text: string };
export type Question = {
  id: string;
  difficulty: Difficulty;
  category: string;
  question: string;
  options: Option[];
  correctOptionId: string;
  explanation: string;
  reviewStatus: 'rascunho' | 'aprovada';
};
export type Config = {
  mode: 'teams' | 'solo';
  capacity: number;
  difficulty: Difficulty;
  minutes: number;
  pilot: boolean;
  bankVersion?: string;
};
export type Player = {
  id: string;
  name: string;
  competitorId: string;
  ready: boolean;
  connected: boolean;
  disconnectedAt?: number;
};
export type RecordAnswer = {
  questionId: string;
  optionId: string | null;
  correct: boolean;
  points: number;
  elapsed: number;
  by: string;
};
export type Competitor = {
  id: string;
  name: string;
  color: string;
  score: number;
  correct: number;
  wrong: number;
  expired: number;
  correctTime: number;
  index: number;
  phase: 'question' | 'feedback' | 'finished';
  openedAt: number;
  feedbackUntil: number;
  instanceId: string;
  history: RecordAnswer[];
};
export type State = {
  code: string;
  config: Config;
  matchId: string;
  version: number;
  epoch: number;
  status: Status;
  activeMs: number;
  countdownMs: number;
  reason: string;
  questionCount: number;
  players: Player[];
  competitors: Competitor[];
  bankVersion: string;
};
export type SafeQuestion = Omit<Question, 'correctOptionId' | 'explanation' | 'reviewStatus'>;
export type View = State & {
  currentQuestion?: SafeQuestion;
  review?: Question[];
  playerId?: string;
};
export type Command = {
  v: 1;
  roomId: string;
  matchId: string;
  messageId: string;
  type: 'SET_NAME' | 'JOIN_TEAM' | 'SET_TEAM' | 'SET_READY' | 'ANSWER' | 'LEAVE';
  name?: string;
  color?: string;
  teamId?: string;
  ready?: boolean;
  instanceId?: string;
  optionId?: string;
  epoch?: number;
};
export const COLORS = [
  '#20d9c5',
  '#ff9549',
  '#94a9ff',
  '#f2cc60',
  '#e991ce',
  '#70c9ff',
  '#a9df7b',
  '#ffa1a1',
  '#c1a3ff',
  '#6de0b2',
  '#f4b87b',
  '#bacad6',
];
export const QUESTION_MS: Record<Difficulty, number> = {
  facil: 30000,
  media: 35000,
  dificil: 40000,
};
export const DIFFICULTIES: Record<Difficulty, string> = {
  facil: 'Fácil',
  media: 'Média',
  dificil: 'Difícil',
};
