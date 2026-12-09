'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Bolt,
  Users,
  Trophy,
  Gamepad2,
  Radio,
  Plus,
  LogIn,
  Check,
  Clock3,
  Monitor,
  Copy,
  Play,
  Pause,
  Square,
  Maximize,
  Minimize,
  Sparkles,
  ChevronLeft,
  ShieldCheck,
  RotateCcw,
  Download,
  Upload,
  CheckCircle2,
  X,
  WifiOff,
  CircleHelp,
  Target,
  Cpu,
  BookOpen,
} from 'lucide-react';
import { useSession } from './session-provider';
import {
  COLORS,
  DIFFICULTIES,
  QUESTION_MS,
  type Config,
  type Difficulty,
  type Question,
  type Competitor,
} from '@/lib/game/types';
import { compare } from '@/lib/game/engine';
import { questionSeconds } from '@/lib/audio/events';
import { loadPilot, validateBank } from '@/lib/questions/bank';

const time = (ms: number) => {
  const seconds = Math.ceil(Math.max(0, ms) / 1000);
  return `${Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
};
const fmt = (n: number) => Math.round(n).toLocaleString('pt-BR');
const paint = (color: string): CSSProperties => ({ '--team': color }) as CSSProperties;
function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <div className="eyebrow">
      <span className="tiny-square" />
      {children}
    </div>
  );
}
function PageHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="page-heading">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  );
}
function Back({ href = '/jogar/', children = 'Voltar' }: { href?: string; children?: ReactNode }) {
  return (
    <Link href={href} className="back">
      <ChevronLeft size={16} />
      {children}
    </Link>
  );
}

export function Home() {
  const { session, view } = useSession(),
    router = useRouter();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  async function demo() {
    if (view) {
      setError(
        'Há uma sessão aberta. Acesse “O jogo” para continuar ou sair antes de experimentar.',
      );
      return;
    }
    setBusy(true);
    try {
      session.demo(await loadPilot('facil'));
      router.push('/partida/');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="home">
      <section className="hero">
        <div className="hero-copy">
          <Eyebrow>O DESAFIO DE CONHECIMENTO DA ARDUCOM</Eyebrow>
          <h1>
            Conecte ideias.
            <br />
            Ative o <span>jogo.</span>
            <span className="title-spark">✳</span>
          </h1>
          <p>
            Uma pergunta. Muitas descobertas.
            <br />
            Junte sua equipe e transforme conhecimento
            <br className="desktop-break" /> em uma disputa cheia de conexões.
          </p>
          <div className="hero-actions">
            <Link href="/jogar/" className="button primary">
              <Gamepad2 size={21} />
              Vamos jogar
            </Link>
            <Link href="/regras/" className="button secondary">
              <Play size={17} />
              Como funciona
            </Link>
          </div>
          <div className="hero-note">
            <ShieldCheck size={16} />
            Sem cadastro. Só um apelido e vontade de participar.
          </div>
        </div>
        <div className="hero-art" aria-label="Ardu, o mascote da ARDUCOM, pronto para o desafio">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="art-grid" />
          <span className="art-cross cross-one">+</span>
          <span className="art-cross cross-two">+</span>
          <div className="float-chip chip-top">
            <Bolt size={18} />
            <span>IDEIAS EM MOVIMENTO</span>
          </div>
          <div className="mascot-glow" />
          <img
            className="hero-mascot"
            src="/images/mascot.png"
            alt="Mascote sorridente da ARDUCOM"
            width="430"
            height="430"
          />
          <div className="float-chip chip-bottom">
            <span className="avatar-letter">A</span>
            <div>
              <small>STATUS DO DESAFIO</small>
              <strong>Pronto para conectar?</strong>
            </div>
            <span className="chip-check">
              <Check size={16} />
            </span>
          </div>
          <span className="art-coordinate">ARDUCOM // PLAY MODE</span>
        </div>
      </section>
      <section className="feature-strip" aria-label="Destaques do jogo">
        <div>
          <span className="feature-icon">
            <Users size={22} />
          </span>
          <p>
            <strong>Juntos no desafio</strong>
            <span>Em equipes ou cada um por si</span>
          </p>
        </div>
        <div>
          <span className="feature-icon">
            <Bolt size={22} />
          </span>
          <p>
            <strong>Pense rápido, pontue mais</strong>
            <span>Até 1.000 pontos por acerto</span>
          </p>
        </div>
        <div>
          <span className="feature-icon">
            <Monitor size={22} />
          </span>
          <p>
            <strong>A disputa ganha a tela</strong>
            <span>Placar ao vivo para todo mundo</span>
          </p>
        </div>
      </section>
      <section className="home-bottom">
        <div className="section-intro">
          <Eyebrow>DO PRIMEIRO CLIQUE À PRIMEIRA CONQUISTA</Eyebrow>
          <h2>
            Fácil de entrar.
            <br />
            <span>Difícil de querer parar.</span>
          </h2>
          <button className="text-button" onClick={demo} disabled={busy}>
            <Play size={15} />
            {busy ? 'Preparando…' : 'Experimentar uma demonstração'}
          </button>
          {error && (
            <p className="error-text" role="alert">
              {error}
            </p>
          )}
        </div>
        <div className="steps-inline">
          <div>
            <span className="step-icon">
              <LogIn size={22} />
            </span>
            <h3>Entre na conexão</h3>
            <p>
              Use o código da sala
              <br />e escolha seu apelido.
            </p>
          </div>
          <div>
            <span className="step-icon">
              <Cpu size={22} />
            </span>
            <h3>Ative suas ideias</h3>
            <p>
              Converse, escolha a resposta
              <br />e conquiste pontos.
            </p>
          </div>
          <div>
            <span className="step-icon">
              <Trophy size={22} />
            </span>
            <h3>Celebre a descoberta</h3>
            <p>
              Acompanhe o placar.
              <br />
              Aprender é a maior conquista.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export function Choose() {
  const { view, session } = useSession();
  return (
    <div className="page narrow">
      <Back href="/" children="Início" />
      <PageHeading
        eyebrow="ESTABELECENDO A CONEXÃO"
        title="Qual é o seu próximo movimento?"
        description="Quem organiza cria a sala. Quem vai jogar entra com o código."
      />
      {view && (
        <div className="notice">
          Você tem uma sessão aberta.{' '}
          <Link
            href={
              view.status === 'lobby'
                ? '/sala/'
                : view.status === 'ended'
                  ? '/resultados/'
                  : '/partida/'
            }
          >
            Continuar na sala {view.code}
          </Link>
          <button className="text-button" onClick={() => session.leave()}>
            Sair da sessão
          </button>
        </div>
      )}
      <div className="choice-grid">
        <Link href="/criar/" className="choice-card">
          <span className="large-icon">
            <Plus size={30} />
          </span>
          <span className="badge">PARA O MEDIADOR</span>
          <h2>Crie a sua sala</h2>
          <p>Prepare a disputa, reúna os participantes e acompanhe tudo pelo placar.</p>
          <span className="button primary">Criar sala</span>
        </Link>
        <Link href="/entrar/" className="choice-card orange">
          <span className="large-icon">
            <LogIn size={30} />
          </span>
          <span className="badge">PARA QUEM VAI JOGAR</span>
          <h2>Entre no desafio</h2>
          <p>Já tem um código? Escolha seu apelido e conecte-se à sua equipe.</p>
          <span className="button secondary">Entrar na sala</span>
        </Link>
      </div>
      <p className="center muted small">
        Mantenha a página aberta durante a atividade. O mediador não ocupa vaga de jogador.
      </p>
    </div>
  );
}

export function Create() {
  const { session, connecting, view } = useSession(),
    router = useRouter();
  const [config, setConfig] = useState<Config>({
    mode: 'teams',
    capacity: 6,
    difficulty: 'facil',
    minutes: 5,
    pilot: false,
  });
  const [questions, setQuestions] = useState<Question[]>([]),
    [custom, setCustom] = useState<Question[] | null>(null),
    [error, setError] = useState('');
  useEffect(() => {
    let current = true;
    if (custom) {
      setQuestions(custom.filter((q) => q.difficulty === config.difficulty));
      return;
    }
    loadPilot(config.difficulty)
      .then((q) => {
        if (current) setQuestions(q);
      })
      .catch((e) => {
        if (current) setError(e.message);
      });
    return () => {
      current = false;
    };
  }, [config.difficulty, custom]);
  function set<K extends keyof Config>(key: K, value: Config[K]) {
    setConfig((c) => ({
      ...c,
      [key]: value,
      ...(key === 'mode' && value === 'teams' && c.capacity === 2 ? { capacity: 4 } : {}),
    }));
  }
  async function create() {
    if (view) {
      setError('Você já está em uma sessão. Volte ao jogo para continuar ou sair.');
      return;
    }
    setError('');
    try {
      await session.create({ ...config, pilot: !custom }, questions);
      router.push('/sala/');
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function importBank(file?: File) {
    if (!file) return;
    try {
      const raw = JSON.parse(await file.text());
      const bank = validateBank(raw);
      setCustom(bank);
      setConfig((previous) => ({
        ...previous,
        bankVersion:
          typeof raw.bankVersion === 'string'
            ? raw.bankVersion.slice(0, 100)
            : 'importado-sem-versao',
      }));
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <div className="page">
      <Back />
      <PageHeading
        eyebrow="PAINEL DO MEDIADOR"
        title="Toda boa disputa começa aqui."
        description="Escolha o formato. O resto é conexão, conhecimento e um pouco de adrenalina."
      />
      <div className="setup-layout">
        <div className="panel setup-panel">
          <fieldset disabled={connecting}>
            <legend>Como vamos jogar?</legend>
            <div className="segment mode-segment">
              {[
                { v: 'teams', name: 'Duas equipes', detail: 'Conexões que somam', icon: Users },
                { v: 'solo', name: 'Todos contra todos', detail: 'Cada ideia conta', icon: Target },
              ].map((o) => (
                <button
                  key={o.v}
                  onClick={() => set('mode', o.v as Config['mode'])}
                  aria-pressed={config.mode === o.v}
                  className={config.mode === o.v ? 'selected' : ''}
                >
                  <o.icon size={24} />
                  <strong>{o.name}</strong>
                  <small>{o.detail}</small>
                  {config.mode === o.v && <CheckCircle2 className="selected-check" size={18} />}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset disabled={connecting}>
            <legend>Quantos vão participar?</legend>
            <div className="segment numbers">
              {(config.mode === 'teams' ? [4, 6, 8, 10, 12] : [2, 4, 6, 8, 10, 12]).map((n) => (
                <button
                  key={n}
                  aria-pressed={config.capacity === n}
                  className={config.capacity === n ? 'selected' : ''}
                  onClick={() => set('capacity', n)}
                >
                  {n}
                </button>
              ))}
            </div>
            <p className="field-note">
              {config.mode === 'teams'
                ? `Duas equipes de ${config.capacity / 2} estudantes.`
                : 'Um celular ou computador por participante.'}
            </p>
          </fieldset>
          <div className="two-fields">
            <fieldset disabled={connecting}>
              <legend>Nível do desafio</legend>
              <select
                value={config.difficulty}
                onChange={(e) => set('difficulty', e.target.value as Difficulty)}
              >
                {Object.entries(DIFFICULTIES).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </fieldset>
            <fieldset disabled={connecting}>
              <legend>Duração máxima</legend>
              <select value={config.minutes} onChange={(e) => set('minutes', +e.target.value)}>
                {[3, 5, 8, 10].map((n) => (
                  <option key={n} value={n}>
                    {n} minutos
                  </option>
                ))}
              </select>
            </fieldset>
          </div>
          <div className="bank-box">
            <BookOpen size={20} />
            <div>
              <strong>{custom ? 'Banco importado' : 'Banco piloto de demonstração'}</strong>
              <p>
                {questions.length} perguntas neste nível • {QUESTION_MS[config.difficulty] / 1000}s
                por questão
              </p>
              <small>
                {custom
                  ? 'Perguntas com status “aprovada”.'
                  : 'Conteúdo provisório para ensaio. Revise antes do evento.'}
              </small>
            </div>
          </div>
          <div className="bank-tools">
            <label className="text-button upload">
              <Upload size={15} />
              Importar banco aprovado
              <input
                type="file"
                accept=".json,application/json"
                disabled={connecting}
                onChange={(e) => void importBank(e.target.files?.[0])}
              />
            </label>
            {custom && (
              <button className="text-button" disabled={connecting} onClick={() => setCustom(null)}>
                Usar banco piloto
              </button>
            )}
          </div>
        </div>
        <aside className="panel summary">
          <span className="badge">
            <Radio size={13} />
            SUA PRÓXIMA DISPUTA
          </span>
          <h2>
            Conexão
            <br />
            <span>configurada.</span>
          </h2>
          <dl>
            <div>
              <dt>Formato</dt>
              <dd>{config.mode === 'teams' ? 'Duas equipes' : 'Individual'}</dd>
            </div>
            <div>
              <dt>Participantes</dt>
              <dd>{config.capacity} estudantes</dd>
            </div>
            <div>
              <dt>Dificuldade</dt>
              <dd>{DIFFICULTIES[config.difficulty]}</dd>
            </div>
            <div>
              <dt>Tempo máximo</dt>
              <dd>{config.minutes} minutos</dd>
            </div>
            <div>
              <dt>Banco de questões</dt>
              <dd>{questions.length} disponíveis</dd>
            </div>
          </dl>
          <p className="small muted">
            A partida pode terminar antes do tempo se todos concluírem as perguntas.
          </p>
          {!custom && (
            <label className="checkbox">
              <input
                type="checkbox"
                checked={config.pilot}
                onChange={(e) => set('pilot', e.target.checked)}
                disabled={connecting}
              />
              Entendo que este banco é provisório e será usado para ensaio.
            </label>
          )}
          <button
            className="button primary full"
            disabled={connecting || !questions.length || (!custom && !config.pilot)}
            onClick={create}
          >
            {connecting ? <span className="spinner" /> : <Plus size={20} />}{' '}
            {connecting ? 'Conectando a sala…' : 'Criar sala'}
          </button>
          <p className="small muted center">Os participantes entram pelo código ou QR code.</p>
        </aside>
      </div>
      {error && (
        <p role="alert" className="notice error-text">
          {error}
        </p>
      )}
    </div>
  );
}

export function Join() {
  const { session, connecting, view } = useSession(),
    router = useRouter();
  const [code, setCode] = useState(''),
    [name, setName] = useState(''),
    [error, setError] = useState('');
  useEffect(() => {
    setCode(new URLSearchParams(window.location.search).get('codigo')?.toUpperCase() || '');
    try {
      setName(localStorage.getItem('arducom-name') || '');
    } catch {}
  }, []);
  useEffect(() => {
    if (view)
      router.replace(
        view.status === 'lobby' ? '/sala/' : view.status === 'ended' ? '/resultados/' : '/partida/',
      );
  }, [view, router]);
  async function join(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await session.join(code.trim().toUpperCase(), name.trim());
    } catch (e) {
      setError((e as Error).message);
    }
  }
  const stored = () => {
    const identity = session.storedIdentity();
    if (identity)
      void session.join(identity.code, identity.name, true).catch((e) => setError(e.message));
    else setError('Não há uma sessão anterior neste navegador.');
  };
  return (
    <div className="page join-page">
      <Back />
      <div className="join-layout">
        <div className="join-art">
          <img src="/images/mascot.png" width="300" height="300" alt="Ardu, mascote do evento" />
          <Eyebrow>O PRÓXIMO PONTO PODE SER SEU</Eyebrow>
          <h1>
            Você faz parte
            <br />
            dessa <span>conexão.</span>
          </h1>
          <p>
            Prepare as ideias.
            <br />
            Seu lugar no desafio está esperando.
          </p>
        </div>
        <form className="panel join-form" onSubmit={join}>
          <span className="large-icon">
            <LogIn size={28} />
          </span>
          <h2>Entre no desafio</h2>
          <p className="muted">Peça o código ao mediador e vamos nessa.</p>
          <label htmlFor="nickname">Como quer ser chamado?</label>
          <input
            id="nickname"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={24}
            placeholder="Seu apelido"
            required
            autoComplete="nickname"
            disabled={connecting}
          />
          <label htmlFor="roomcode">Código da sala</label>
          <input
            className="code-input"
            id="roomcode"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            maxLength={6}
            minLength={6}
            placeholder="K7M4Q2"
            required
            autoCapitalize="characters"
            spellCheck={false}
            disabled={connecting}
          />
          <p className="field-note">Seis caracteres. Uma nova conexão.</p>
          <button
            className="button primary full"
            disabled={connecting || !name.trim() || code.length !== 6}
          >
            {connecting ? <span className="spinner" /> : <Gamepad2 size={20} />}{' '}
            {connecting ? 'Procurando a sala…' : 'Entrar na sala'}
          </button>
          {connecting && (
            <button
              type="button"
              className="text-button center"
              onClick={() => session.leave(false)}
            >
              Cancelar tentativa
            </button>
          )}
          <button
            type="button"
            className="text-button center"
            disabled={connecting}
            onClick={stored}
          >
            <RotateCcw size={14} />
            Reconectar à sessão anterior
          </button>
          {error && (
            <p className="error-text" role="alert">
              {error}
            </p>
          )}
          <p className="privacy-note">
            <ShieldCheck size={15} />
            Seu apelido basta. Não precisamos de dados pessoais.
          </p>
        </form>
      </div>
    </div>
  );
}

function useGameRoute(page: 'sala' | 'partida' | 'resultados') {
  const data = useSession(),
    router = useRouter();
  useEffect(() => {
    if (!data.view) return;
    const s = data.view.status;
    const target =
      s === 'lobby'
        ? 'sala'
        : s === 'ended'
          ? 'resultados'
          : s === 'cancelled'
            ? 'sala'
            : 'partida';
    if (page !== target) router.replace(`/${target}/`);
  }, [data.view, page, router]);
  return data;
}
function NoSession() {
  return (
    <div className="page empty-state">
      <WifiOff size={40} />
      <h1>Vamos nos conectar?</h1>
      <p>
        Não há uma sala ativa neste navegador. Se você recarregou a página, tente reconectar usando
        sua sessão anterior.
      </p>
      <Link href="/entrar/" className="button primary">
        Entrar ou reconectar
      </Link>
      <Link href="/jogar/" className="text-button">
        Voltar ao jogo
      </Link>
    </div>
  );
}
function Confirm({
  title,
  description,
  onConfirm,
  onCancel,
}: {
  title: string;
  description: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const modal = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    modal.current?.querySelector<HTMLButtonElement>('button')?.focus();
    return () => previous?.focus();
  }, []);
  return (
    <div className="modal-backdrop">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="panel modal"
        ref={modal}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            onCancel();
          }
          if (event.key !== 'Tab') return;
          const buttons = modal.current?.querySelectorAll<HTMLButtonElement>('button');
          if (!buttons?.length) return;
          const first = buttons[0],
            last = buttons[buttons.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }}
      >
        <h2 id="confirm-title">{title}</h2>
        <p>{description}</p>
        <div className="button-row">
          <button autoFocus className="button secondary" onClick={onCancel}>
            Voltar
          </button>
          <button className="button danger" onClick={onConfirm}>
            Confirmar
          </button>
        </div>
      </div>
    </div>
  );
}

export function Lobby() {
  const { session, view, role, online } = useGameRoute('sala'),
    router = useRouter();
  const [copied, setCopied] = useState(false),
    [url, setUrl] = useState(''),
    [confirm, setConfirm] = useState('');
  useEffect(() => {
    if (view) setUrl(`${window.location.origin}/entrar/?codigo=${view.code}`);
  }, [view]);
  if (!view) return <NoSession />;
  const me = view.players.find((p) => p.id === view.playerId),
    host = role === 'host',
    teams = view.config.mode === 'teams';
  const missing =
    view.players.length !== view.config.capacity
      ? `Aguardando ${view.config.capacity - view.players.length} participante(s).`
      : view.players.some((p) => !p.connected)
        ? 'Aguardando reconexão.'
        : view.players.some((p) => !p.competitorId)
          ? 'Todos precisam escolher uma equipe.'
          : view.players.some((p) => !p.ready)
            ? 'Aguardando todos confirmarem prontidão.'
            : '';
  const team = view.competitors.find((c) => c.id === me?.competitorId);
  async function copy() {
    try {
      await navigator.clipboard.writeText(view!.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      session.clearError();
    }
  }
  if (view.status === 'cancelled')
    return (
      <div className="page empty-state">
        <h1>Sala cancelada</h1>
        <p>{view.reason}</p>
        <button
          className="button primary"
          onClick={() => {
            session.leave();
            router.push('/jogar/');
          }}
        >
          Voltar ao jogo
        </button>
      </div>
    );
  return (
    <div className="page">
      <div className="lobby-top">
        <div>
          <Eyebrow>{host ? 'PAINEL DO MEDIADOR' : 'VOCÊ ESTÁ NA SALA'}</Eyebrow>
          <h1>A conexão está começando.</h1>
          <p className="muted">
            {teams
              ? 'Escolha seu lado. Conhecimento fica melhor quando é compartilhado.'
              : 'Prepare suas ideias. Cada participante segue no próprio ritmo.'}
          </p>
        </div>
        <span className={`connection ${online ? '' : 'offline'}`}>
          {online ? <Radio size={14} /> : <WifiOff size={14} />}{' '}
          {online ? 'Conectado' : 'Conexão interrompida'}
        </span>
      </div>
      <div className="lobby-layout">
        <div>
          <div className="room-meta">
            <span>
              <Users size={16} />
              {view.players.length}/{view.config.capacity} participantes
            </span>
            <span>{DIFFICULTIES[view.config.difficulty]}</span>
            <span>
              <Clock3 size={16} />
              {view.config.minutes} min
            </span>
            <span>
              {view.questionCount} perguntas{view.config.pilot ? ' • piloto' : ''}
            </span>
          </div>
          {teams ? (
            <div className="teams-grid">
              {view.competitors.map((c) => (
                <div className="panel team-card" style={paint(c.color)} key={c.id}>
                  <div className="team-heading">
                    <span className="team-emblem">
                      <Cpu size={24} />
                    </span>
                    <div>
                      <small>EQUIPE</small>
                      <h2>{c.name}</h2>
                    </div>
                    <span className="muted small">
                      {view.players.filter((p) => p.competitorId === c.id).length}/
                      {view.config.capacity / 2}
                    </span>
                  </div>
                  <div className="slots">
                    {Array.from({ length: view.config.capacity / 2 }, (_, i) => {
                      const p = view.players.filter((p) => p.competitorId === c.id)[i];
                      return (
                        <div className={`slot ${p ? 'occupied' : ''}`} key={i}>
                          {p ? (
                            <>
                              <span className="player-avatar">
                                {p.name.slice(0, 1).toUpperCase()}
                              </span>
                              <span className="slot-name">
                                {p.name}
                                {p.id === me?.id && <small>Você</small>}
                              </span>
                              <span className={`player-status ${p.ready ? 'ready' : ''}`}>
                                {!p.connected ? (
                                  'Desconectado'
                                ) : p.ready ? (
                                  <>
                                    <Check size={14} />
                                    Pronto
                                  </>
                                ) : (
                                  'Configurando'
                                )}
                              </span>
                              {host && (
                                <button
                                  className="remove-button"
                                  title={`Remover ${p.name}`}
                                  onClick={() => setConfirm(p.id)}
                                >
                                  <X size={15} />
                                </button>
                              )}
                            </>
                          ) : (
                            <>
                              <span className="empty-avatar">+</span>
                              <span>Esperando uma conexão…</span>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  {!host && me?.competitorId !== c.id && (
                    <button
                      className="button secondary full"
                      disabled={
                        me?.ready ||
                        !online ||
                        view.players.filter((p) => p.competitorId === c.id).length >=
                          view.config.capacity / 2
                      }
                      onClick={() => session.command('JOIN_TEAM', { teamId: c.id })}
                    >
                      Entrar na equipe
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="panel individual-lobby">
              {Array.from({ length: view.config.capacity }, (_, i) => {
                const p = view.players[i];
                return (
                  <div className="slot" key={i}>
                    {p ? (
                      <>
                        <span className="player-avatar" style={{ color: COLORS[i] }}>
                          {p.name[0].toUpperCase()}
                        </span>
                        <strong className="slot-name">
                          {p.name}
                          {p.id === me?.id ? ' (você)' : ''}
                        </strong>
                        <span className="small muted">
                          {!p.connected ? 'Desconectado' : p.ready ? 'Pronto' : 'Configurando'}
                        </span>
                        {host && (
                          <button
                            className="icon-button"
                            aria-label={`Remover ${p.name}`}
                            onClick={() => setConfirm(p.id)}
                          >
                            <X size={15} />
                          </button>
                        )}
                      </>
                    ) : (
                      <>
                        <span className="empty-avatar">+</span>
                        <span className="muted">Aguardando participante</span>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          {!host && me && (
            <div className="panel my-settings">
              <h3>Sua conexão</h3>
              <label>
                Seu apelido
                <input
                  aria-label="Editar seu apelido"
                  key={me.name}
                  defaultValue={me.name}
                  disabled={me.ready || !online}
                  maxLength={24}
                  onBlur={(e) => {
                    if (e.target.value !== me.name)
                      session.command('SET_NAME', { name: e.target.value });
                  }}
                />
              </label>
              {teams && team && (
                <div className="team-edit">
                  <label>
                    Nome da equipe
                    <input
                      aria-label="Nome da equipe"
                      key={team.name}
                      defaultValue={team.name}
                      disabled={me.ready || !online}
                      maxLength={24}
                      onBlur={(e) => {
                        if (e.target.value !== team.name)
                          session.command('SET_TEAM', { name: e.target.value, color: team.color });
                      }}
                    />
                  </label>
                  <div className="palette" aria-label="Cor da equipe">
                    {COLORS.slice(0, 6).map((color) => (
                      <button
                        key={color}
                        style={{ background: color }}
                        className={color === team.color ? 'chosen' : ''}
                        disabled={
                          me.ready ||
                          !online ||
                          view.competitors.some((c) => c.id !== team.id && c.color === color)
                        }
                        onClick={() => session.command('SET_TEAM', { name: team.name, color })}
                        aria-label={`Cor ${color}`}
                        aria-pressed={color === team.color}
                      />
                    ))}
                  </div>
                </div>
              )}
              <button
                className={`button ${me.ready ? 'secondary' : 'primary'} full`}
                disabled={!online || !me.competitorId}
                onClick={() => session.command('SET_READY', { ready: !me.ready })}
              >
                <CheckCircle2 size={19} />
                {me.ready ? 'Estou pronto! Retirar prontidão' : 'Tudo certo. Estou pronto!'}
              </button>
              <p className="small muted">
                {me.ready
                  ? 'Retire a prontidão para editar seus dados.'
                  : teams
                    ? 'Qualquer integrante pode responder. A primeira resposta aceita vale para toda a equipe.'
                    : 'Confira seu apelido e confirme que está pronto.'}
              </p>
            </div>
          )}
          <div className="notice">
            <ShieldCheck size={19} />
            <p>
              Mantenha esta página aberta.{' '}
              {host
                ? 'Seu computador controla a sala e precisa permanecer ligado.'
                : 'Aguarde o mediador iniciar quando todos estiverem prontos.'}
            </p>
          </div>
        </div>
        <aside className="panel invite-panel">
          <span className="badge">{host ? 'COMPARTILHE A CONEXÃO' : 'CÓDIGO DA SUA SALA'}</span>
          <button className="room-code" onClick={copy} aria-label={`Copiar código ${view.code}`}>
            {view.code}
            <Copy size={17} />
          </button>
          <p className="small muted">
            {copied ? 'Código copiado!' : 'Entre com o código ou escaneie abaixo'}
          </p>
          {url && (
            <div className="qr">
              <QRCodeSVG value={url} size={172} level="M" title="QR code para entrar na sala" />
            </div>
          )}
          {host ? (
            <>
              <button
                className="button primary full"
                disabled={!!missing}
                onClick={() => session.admin('start')}
              >
                <Play size={18} />
                Começar o desafio
              </button>
              <p className="field-note center">{missing || 'Tudo pronto. Vamos nessa!'}</p>
              <button className="text-button center" onClick={() => setConfirm('cancel')}>
                Cancelar sala
              </button>
            </>
          ) : (
            <button className="text-button center" onClick={() => setConfirm('leave')}>
              Sair da sala
            </button>
          )}
          <div className="small muted invite-tip">
            <CircleHelp size={16} />
            No celular, use o endereço publicado com HTTPS. QR de localhost só funciona neste
            computador.
          </div>
        </aside>
      </div>
      {confirm && (
        <Confirm
          title={
            confirm === 'cancel'
              ? 'Cancelar esta sala?'
              : confirm === 'leave'
                ? 'Sair desta sala?'
                : 'Remover participante?'
          }
          description={
            confirm === 'cancel'
              ? 'Todos os participantes serão avisados.'
              : confirm === 'leave'
                ? 'Sua vaga será liberada se a partida ainda não começou.'
                : 'O participante precisará entrar novamente para ocupar uma vaga.'
          }
          onCancel={() => setConfirm('')}
          onConfirm={() => {
            if (confirm === 'cancel') session.admin('cancel');
            else if (confirm === 'leave') {
              session.leave();
              router.push('/jogar/');
            } else session.admin('remove', confirm);
            setConfirm('');
          }}
        />
      )}
    </div>
  );
}

export function Match() {
  const { view, role, session, online } = useGameRoute('partida');
  const [confirm, setConfirm] = useState(false),
    [projection, setProjection] = useState(false),
    [pending, setPending] = useState('');
  useEffect(() => {
    setPending('');
  }, [view?.competitors.map((c) => `${c.instanceId}-${c.phase}`).join(), view?.epoch, online]);
  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => setPending(''), 4000);
    return () => clearTimeout(timer);
  }, [pending]);
  useEffect(() => {
    const change = () => {
      if (!document.fullscreenElement) setProjection(false);
    };
    document.addEventListener('fullscreenchange', change);
    return () => document.removeEventListener('fullscreenchange', change);
  }, []);
  if (!view) return <NoSession />;
  const host = role === 'host',
    demo = role === 'demo',
    me = view.players.find((p) => p.id === view.playerId),
    c = view.competitors.find((c) => c.id === me?.competitorId),
    q = view.currentQuestion;
  async function project() {
    try {
      if (!projection) {
        await document.documentElement.requestFullscreen();
        setProjection(true);
      } else {
        await document.exitFullscreen();
        setProjection(false);
      }
    } catch {
      setProjection(!projection);
    }
  }
  const sorted = [...view.competitors].sort(compare),
    total = sorted.reduce((n, c) => n + c.score, 0),
    leader = sorted[0],
    second = sorted[1];
  const tied = !second || leader.score === second.score;
  return (
    <div className={`page game-page ${projection ? 'projecting' : ''}`}>
      <div className="match-top">
        <div>
          <Eyebrow>
            {demo
              ? 'DEMONSTRAÇÃO LOCAL • SEM SALA REAL'
              : host
                ? 'CONEXÕES EM DISPUTA'
                : c?.name.toUpperCase() || 'ARDUCOM QUIZ'}
          </Eyebrow>
          <h1>{host ? 'O conhecimento está em jogo.' : 'Sua próxima descoberta.'}</h1>
        </div>
        <div
          className={`global-clock ${view.status === 'playing' && view.config.minutes * 60000 - view.activeMs <= 10000 ? 'clock-urgent' : ''}`}
        >
          <Clock3 size={21} />
          <div>
            <small>TEMPO DA PARTIDA</small>
            <strong>{time(view.config.minutes * 60000 - view.activeMs)}</strong>
          </div>
        </div>
      </div>
      {demo && (
        <div className="demo-notice">
          <Sparkles size={18} />
          Você está experimentando o jogo contra o Ardu. Perguntas e resultados de demonstração.
        </div>
      )}
      {host ? (
        <>
          <div className="leader-banner" key={tied ? 'tied' : leader.id}>
            <Trophy size={21} />
            {tied
              ? 'Disputa empatada. Cada conexão conta.'
              : `${leader.name} na liderança por ${fmt(leader.score - second.score)} pontos.`}
          </div>
          <div className={`score-grid ${view.config.mode === 'solo' ? 'solo-scores' : ''}`}>
            {sorted.map((comp, i) => (
              <ScoreCard
                key={comp.id}
                c={comp}
                rank={i + 1}
                members={view.players
                  .filter((p) => p.competitorId === comp.id)
                  .map((p) => p.name + (p.connected ? '' : ' • desconectado'))
                  .join(', ')}
                count={view.questionCount}
              />
            ))}
          </div>
          <div className="panel score-share">
            <div>
              <h3>Participação na pontuação</h3>
              <span className="small muted">Proporção do total de pontos conquistados</span>
            </div>
            <div className="share-bar">
              {sorted.map((c) => (
                <div
                  key={c.id}
                  style={{
                    background: c.color,
                    width: `${total ? (c.score / total) * 100 : 100 / sorted.length}%`,
                  }}
                  title={`${c.name}: ${total ? Math.round((c.score / total) * 100) : 0}%`}
                />
              ))}
            </div>
            <div className="share-labels">
              {sorted.map((c) => (
                <span key={c.id} style={{ color: c.color }}>
                  {c.name} · {total ? Math.round((c.score / total) * 100) : '—'}%
                </span>
              ))}
            </div>
          </div>
        </>
      ) : c ? (
        <div className="question-layout">
          <section
            key={c.instanceId}
            className={`panel question-panel ${view.status === 'playing' && c.phase === 'question' && (questionSeconds(view) ?? 99) <= 5 ? 'question-urgent' : ''}`}
            style={paint(c.color)}
          >
            <div className="question-meta">
              <span className="badge">
                QUESTÃO {Math.min(c.index + 1, view.questionCount)} DE {view.questionCount}
              </span>
              <span className="question-timer">
                <Clock3 size={17} />
                {c.phase === 'question'
                  ? `${Math.ceil(Math.max(0, QUESTION_MS[view.config.difficulty] - (view.activeMs - c.openedAt)) / 1000)}s`
                  : c.phase === 'feedback'
                    ? 'Resposta registrada'
                    : 'Concluído'}
              </span>
            </div>
            <div className="question-progress">
              <div
                style={{
                  width: `${c.phase === 'question' ? Math.max(0, 1 - (view.activeMs - c.openedAt) / QUESTION_MS[view.config.difficulty]) * 100 : 0}%`,
                }}
              />
            </div>
            {c.phase === 'question' && q ? (
              <>
                <span className="question-category">{q.category.replaceAll('_', ' ')}</span>
                <h2>{q.question}</h2>
                <div className="answers">
                  {q.options.map((o, i) => (
                    <button
                      key={o.id}
                      className={`answer ${pending === o.id ? 'sending' : ''}`}
                      disabled={!!pending || view.status !== 'playing' || !online}
                      onClick={() => {
                        setPending(o.id);
                        session.command('ANSWER', {
                          instanceId: c.instanceId,
                          optionId: o.id,
                          epoch: view.epoch,
                        });
                      }}
                    >
                      <span>{'ABCD'[i]}</span>
                      <strong>{o.text}</strong>
                      {pending === o.id && <span className="spinner" />}
                    </button>
                  ))}
                </div>
                <p className="small muted center">
                  {pending
                    ? 'Enviando resposta. Aguardando confirmação do mediador…'
                    : view.config.mode === 'teams'
                      ? 'A primeira resposta aceita vale para toda a equipe.'
                      : 'Escolha com atenção: não é possível trocar a resposta.'}
                </p>
              </>
            ) : c.phase === 'feedback' ? (
              <div
                className={`feedback ${c.history.at(-1)?.correct ? 'feedback-correct' : 'feedback-miss'}`}
                role="status"
              >
                {c.history.at(-1)?.correct && <Celebration />}
                {c.history.at(-1)?.correct ? (
                  <>
                    <span className="feedback-icon correct">
                      <Check size={40} />
                    </span>
                    <h2>Conexão certa!</h2>
                    <strong className="feedback-points">
                      +{fmt(c.history.at(-1)!.points)} pontos
                    </strong>
                  </>
                ) : (
                  <>
                    <span className="feedback-icon">
                      <Target size={40} />
                    </span>
                    <h2>{c.history.at(-1)?.by ? 'Resposta incorreta' : 'Tempo esgotado'}</h2>
                    <p>+0 pontos. A próxima descoberta está chegando.</p>
                  </>
                )}
                {c.history.at(-1)?.by && (
                  <p className="small muted">Resposta registrada por {c.history.at(-1)?.by}.</p>
                )}
                <span className="small muted">
                  O gabarito fica para o final. Prepare a próxima ideia!
                </span>
              </div>
            ) : (
              <div className="feedback">
                <Trophy size={56} />
                <h2>Você completou o desafio!</h2>
                <p>Aguardando os outros competidores ou o fim do tempo.</p>
              </div>
            )}
          </section>
          <aside>
            <div className="panel player-score" style={paint(c.color)}>
              <span className="badge">SEUS PONTOS</span>
              <strong key={c.score} className={c.score > 0 ? 'score-pop' : ''}>
                {fmt(c.score)}
              </strong>
              <p>{c.name}</p>
              {view.config.mode === 'teams' && (
                <p className="small muted">
                  {view.players
                    .filter((p) => p.competitorId === c.id)
                    .map((p) => p.name)
                    .join(', ')}
                </p>
              )}
              <div className="mini-stats">
                <div>
                  <strong>{c.correct}</strong>
                  <small>Acertos</small>
                </div>
                <div>
                  <strong>{c.wrong}</strong>
                  <small>Erros</small>
                </div>
                <div>
                  <strong>{c.expired}</strong>
                  <small>Expiradas</small>
                </div>
              </div>
            </div>
            <div className="panel live-ranking">
              <span className="badge">PLACAR AO VIVO</span>
              {sorted.map((comp, i) => (
                <div key={comp.id}>
                  <span style={{ color: comp.color }}>
                    {i + 1}. {comp.name}
                  </span>
                  <strong>{fmt(comp.score)}</strong>
                </div>
              ))}
            </div>
          </aside>
        </div>
      ) : (
        <p>Sincronizando sua equipe…</p>
      )}
      {(host || demo) && (
        <div className={`admin-controls ${projection ? 'hidden-controls' : ''}`}>
          <span className="small muted">
            <Radio size={14} /> {demo ? 'Ambiente de demonstração' : `Sala ${view.code} • mediador`}
          </span>
          <div className="button-row">
            <button
              className="button secondary compact"
              onClick={() => session.admin(view.status === 'paused' ? 'resume' : 'pause')}
              disabled={view.status === 'countdown'}
            >
              {view.status === 'paused' ? <Play size={16} /> : <Pause size={16} />}{' '}
              {view.status === 'paused' ? 'Retomar' : 'Pausar'}
            </button>
            {host && (
              <button className="button secondary compact" onClick={project}>
                {projection ? <Minimize size={16} /> : <Maximize size={16} />}{' '}
                {projection ? 'Sair da projeção' : 'Projetar'}
              </button>
            )}
            <button className="button ghost compact" onClick={() => setConfirm(true)}>
              <Square size={14} />
              Encerrar
            </button>
          </div>
        </div>
      )}
      {projection && (
        <button
          className="exit-projection icon-button"
          aria-label="Sair do modo projeção"
          onClick={project}
        >
          <Minimize size={20} />
        </button>
      )}
      {view.status === 'countdown' && (
        <div className="game-overlay countdown">
          <Eyebrow>ATIVE SUAS IDEIAS</Eyebrow>
          <strong key={Math.ceil(view.countdownMs / 1000)}>
            {Math.max(1, Math.ceil(view.countdownMs / 1000))}
          </strong>
          <h2>O desafio vai começar!</h2>
        </div>
      )}
      {(view.status === 'paused' || (!online && !host)) && (
        <div className="game-overlay">
          <span className="large-icon">{online ? <Pause size={32} /> : <WifiOff size={32} />}</span>
          <h2>{online ? 'Uma pausa na conexão.' : 'Conexão interrompida.'}</h2>
          <p>
            {online
              ? view.reason
              : 'As respostas estão bloqueadas. Tentando reconectar ao mediador…'}
          </p>
          <p className="small muted">Os cronômetros ficam congelados durante a pausa.</p>
          {host || demo ? (
            <div className="button-row">
              <button
                className="button primary"
                disabled={view.players.some((p) => !p.connected)}
                onClick={() => session.admin('resume')}
              >
                <Play size={18} />
                Retomar partida
              </button>
              <button className="button secondary" onClick={() => setConfirm(true)}>
                Encerrar partida
              </button>
            </div>
          ) : (
            <p>Aguarde o mediador retomar a partida.</p>
          )}
          {view.players
            .filter((p) => !p.connected)
            .map((p) => (
              <p key={p.id} className="small muted">
                {p.name}:{' '}
                {p.disconnectedAt && Date.now() - p.disconnectedAt < 30000
                  ? 'janela inicial de reconexão de 30s'
                  : 'sem conexão — mediador pode aguardar ou encerrar'}
              </p>
            ))}
        </div>
      )}
      {confirm && (
        <Confirm
          title="Encerrar o desafio agora?"
          description="Os resultados serão definitivos. Questões em andamento ficam sem pontuação e não contam como erro."
          onCancel={() => setConfirm(false)}
          onConfirm={() => {
            session.admin('end');
            setConfirm(false);
          }}
        />
      )}
    </div>
  );
}
function Celebration({ final = false }: { final?: boolean }) {
  return (
    <div className={`celebration ${final ? 'celebration-final' : ''}`} aria-hidden="true">
      {Array.from({ length: final ? 24 : 12 }, (_, i) => (
        <i
          key={i}
          style={
            {
              '--particle': i,
              '--angle': `${i * (360 / (final ? 24 : 12))}deg`,
              '--distance': `${90 + (i % 4) * 24}px`,
              '--delay': `${(i % 5) * 0.035}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

function ScoreCard({
  c,
  rank,
  members,
  count,
}: {
  c: Competitor;
  rank: number;
  members: string;
  count: number;
}) {
  return (
    <article className="panel score-card" style={paint(c.color)}>
      <div className="score-card-heading">
        <span className="team-emblem">
          <Cpu size={25} />
        </span>
        <div>
          <small>{rank}º NO PLACAR</small>
          <h2>{c.name}</h2>
        </div>
      </div>
      <p className="small muted members">{members}</p>
      <div key={c.score} className={`big-score ${c.score > 0 ? 'score-pop' : ''}`}>
        {fmt(c.score)}
        <small>pontos</small>
      </div>
      <div className="mini-stats">
        <div>
          <strong>{c.correct}</strong>
          <small>Acertos</small>
        </div>
        <div>
          <strong>{c.wrong}</strong>
          <small>Erros</small>
        </div>
        <div>
          <strong>{c.expired}</strong>
          <small>Expiradas</small>
        </div>
      </div>
      <div className="progress-caption">
        <span>
          {c.phase === 'finished' ? 'Desafio concluído' : `Questão ${c.index + 1} de ${count}`}
        </span>
        <strong>{Math.round(((c.correct + c.wrong + c.expired) / count) * 100)}%</strong>
      </div>
      <div className="progress-track">
        <div style={{ width: `${((c.correct + c.wrong + c.expired) / count) * 100}%` }} />
      </div>
    </article>
  );
}

export function Results() {
  const { view, session, role } = useGameRoute('resultados'),
    router = useRouter();
  const [reviewId, setReviewId] = useState('');
  if (!view) return <NoSession />;
  const sorted = [...view.competitors].sort(compare),
    winner = sorted[0],
    tie = sorted.length > 1 && compare(sorted[0], sorted[1]) === 0;
  const selected =
    sorted.find((c) => c.id === reviewId) ||
    sorted.find((c) => c.id === view.players.find((p) => p.id === view.playerId)?.competitorId) ||
    sorted[0];
  function download(format: 'json' | 'csv') {
    const text =
      format === 'json'
        ? JSON.stringify(
            {
              matchId: view!.matchId,
              bankVersion: view!.bankVersion,
              reason: view!.reason,
              activeMs: view!.activeMs,
              ranking: sorted,
            },
            null,
            2,
          )
        : '\uFEFF' +
          [
            ['Competidor', 'Pontos', 'Acertos', 'Erros', 'Expiradas', 'Tempo correto (ms)'],
            ...sorted.map((c) => [c.name, c.score, c.correct, c.wrong, c.expired, c.correctTime]),
          ]
            .map((row) =>
              row
                .map(
                  (value) =>
                    `"${String(value)
                      .replace(/^[=+@\-]/, "'$&")
                      .replaceAll('"', '""')}"`,
                )
                .join(';'),
            )
            .join('\r\n');
    const a = document.createElement('a'),
      url = URL.createObjectURL(
        new Blob([text], {
          type: format === 'json' ? 'application/json' : 'text/csv;charset=utf-8',
        }),
      );
    a.href = url;
    a.download = `arducom-${view!.code}-${view!.matchId.slice(0, 8)}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <div className="page results-page">
      <div className="results-hero">
        <Celebration final />
        <span className="winner-icon">
          <Trophy size={44} />
        </span>
        <Eyebrow>
          {role === 'demo' ? 'DEMONSTRAÇÃO CONCLUÍDA' : 'CONHECIMENTO QUE MERECE SER CELEBRADO'}
        </Eyebrow>
        <h1>
          {tie ? (
            'Essa conexão deu empate!'
          ) : (
            <>
              Deu <span style={{ color: winner.color }}>{winner.name}</span>!
            </>
          )}
        </h1>
        <p>
          {tie
            ? 'Mesmos pontos, acertos e tempo nas respostas corretas. Vitória compartilhada.'
            : 'Ideias conectadas. Desafio conquistado. Parabéns a todos que participaram.'}
        </p>
        <div className="result-meta">
          <span>{view.reason}</span>
          <span>Tempo ativo: {time(view.activeMs)}</span>
          {view.config.pilot && <span>Banco piloto</span>}
        </div>
      </div>
      <div className="panel result-table-wrap">
        <table className="result-table">
          <caption>Classificação final</caption>
          <thead>
            <tr>
              <th>Competidor</th>
              <th>Pontos</th>
              <th>Acertos</th>
              <th>Erros</th>
              <th>Expiradas</th>
              <th>Aproveitamento</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((c, i) => {
              const n = c.correct + c.wrong + c.expired;
              const rank = sorted.findIndex((other) => compare(c, other) === 0) + 1;
              return (
                <tr key={c.id}>
                  <td>
                    <span className="rank">{rank === 1 ? <Trophy size={17} /> : rank}</span>
                    <strong style={{ color: c.color }}>{c.name}</strong>
                  </td>
                  <td>
                    <strong>{fmt(c.score)}</strong>
                  </td>
                  <td>{c.correct}</td>
                  <td>{c.wrong}</td>
                  <td>{c.expired}</td>
                  <td>{n ? `${Math.round((c.correct / n) * 100)}%` : 'Sem respostas'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="small muted center">
        Desempate: pontos, acertos e menor soma do tempo das respostas corretas. Igualdade nos três
        critérios é empate.
      </p>
      <div className="result-actions">
        {role === 'host' ? (
          <>
            <button className="button primary" onClick={() => session.admin('rematch')}>
              <RotateCcw size={18} />
              Jogar novamente
            </button>
            <button className="button secondary" onClick={() => download('csv')}>
              <Download size={17} />
              Baixar CSV
            </button>
            <button className="button secondary" onClick={() => download('json')}>
              Baixar JSON
            </button>
          </>
        ) : role === 'demo' ? (
          <button
            className="button primary"
            onClick={() => {
              session.leave();
              router.push('/regras/');
            }}
          >
            <RotateCcw size={18} />
            Experimentar de novo
          </button>
        ) : (
          <p className="muted">Aguarde o mediador preparar uma revanche.</p>
        )}
        <button
          className="button ghost"
          onClick={() => {
            session.leave();
            router.push('/');
          }}
        >
          Voltar ao início
        </button>
      </div>
      {role === 'host' && (
        <p className="small muted center">
          A revanche preserva a sala e exige nova prontidão. O banco será repetido.
        </p>
      )}
      <section className="panel review-section">
        <div className="review-heading">
          <div>
            <Eyebrow>APRENDER TAMBÉM FAZ PARTE DO JOGO</Eyebrow>
            <h2>Reveja as descobertas.</h2>
          </div>
          <select
            aria-label="Revisar competidor"
            value={selected?.id || ''}
            onChange={(e) => setReviewId(e.target.value)}
          >
            {sorted.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        {selected.history.length ? (
          selected.history.map((h, i) => {
            const q = view.review?.find((q) => q.id === h.questionId);
            if (!q) return null;
            return (
              <details key={q.id}>
                <summary>
                  <span className={`review-status ${h.correct ? 'correct' : ''}`}>
                    {h.correct ? <Check size={17} /> : <X size={17} />}
                  </span>
                  <strong>
                    {i + 1}. {q.question}
                  </strong>
                  <span className="small muted">+{h.points}</span>
                </summary>
                <div className="review-body">
                  <p>
                    Sua resposta:{' '}
                    <strong>
                      {q.options.find((o) => o.id === h.optionId)?.text || 'Tempo esgotado'}
                    </strong>
                  </p>
                  <p className="correct-text">
                    Resposta correta: {q.options.find((o) => o.id === q.correctOptionId)?.text}
                  </p>
                  <p>{q.explanation}</p>
                  <small className="muted">
                    {h.by
                      ? `Respondida por ${h.by} em ${(h.elapsed / 1000).toFixed(1)}s.`
                      : 'Sem resposta no prazo.'}
                  </small>
                </div>
              </details>
            );
          })
        ) : (
          <p className="muted">
            Nenhuma questão concluída. Questões interrompidas não entram nas estatísticas.
          </p>
        )}
      </section>
    </div>
  );
}

export function Rules() {
  const { session, view } = useSession(),
    router = useRouter();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  async function demo() {
    if (view) {
      setError(
        'Já existe uma sessão aberta. Volte ao jogo para continuar ou sair antes de experimentar.',
      );
      return;
    }
    setBusy(true);
    try {
      session.demo(await loadPilot('facil'));
      router.push('/partida/');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const steps = [
    {
      icon: LogIn,
      title: 'Entre na conexão',
      text: 'O mediador cria a sala. No seu aparelho, entre pelo QR code ou digite o código e escolha um apelido.',
    },
    {
      icon: Users,
      title: 'Encontre sua equipe',
      text: 'Escolha uma vaga livre e confirme “Estou pronto”. No individual, basta confirmar sua prontidão.',
    },
    {
      icon: Bolt,
      title: 'Ative suas ideias',
      text: 'Leia a pergunta e toque em uma das quatro alternativas. Em equipe, a primeira resposta aceita vale para todos.',
    },
    {
      icon: Trophy,
      title: 'Celebre cada descoberta',
      text: 'Ganhe pontos por acerto e rapidez. Veja a classificação e confira as explicações ao final.',
    },
  ];
  return (
    <div className="page rules-page">
      <Back href="/" children="Início" />
      <PageHeading
        eyebrow="ANTES DE APERTAR O PLAY"
        title="Boas ideias. Regras simples."
        description="O objetivo é aprender junto. A emoção é descobrir quem conecta as ideias mais rápido."
      />
      <div className="tutorial-grid">
        {steps.map((s, i) => (
          <article className="panel tutorial-card" key={s.title}>
            <div className="tutorial-illustration">
              <s.icon size={46} />
              <span>
                {
                  [
                    'CÓDIGO + APELIDO',
                    'EQUIPE + PRONTIDÃO',
                    'PERGUNTA + CONEXÃO',
                    'PONTOS + DESCOBERTAS',
                  ][i]
                }
              </span>
            </div>
            <h2>{s.title}</h2>
            <p>{s.text}</p>
          </article>
        ))}
      </div>
      <div className="rules-layout">
        <section className="panel rules-details">
          <h2>O que vale durante o jogo</h2>
          <details open>
            <summary>Como os pontos funcionam?</summary>
            <div>
              <p>
                Cada acerto rende de 600 a 1.000 pontos. Quanto mais rápido a resposta chega ao
                mediador, maior o bônus. Erros e tempo esgotado valem zero.
              </p>
              <p className="formula">Pontos = 600 + 400 × fração de tempo restante</p>
              <p>
                Em uma pergunta de 30s: acertar em 3s rende 960 pontos; em 15s, 800; em 27s, 640. No
                instante limite, a resposta já não é aceita.
              </p>
            </div>
          </details>
          <details>
            <summary>Qual resposta vale para a equipe?</summary>
            <div>
              <p>
                Qualquer integrante pode responder. A primeira resposta válida aceita pelo mediador
                encerra a questão para toda a equipe, mesmo se estiver errada. Não há votação,
                segunda tentativa ou troca de alternativa.
              </p>
              <p>
                Depois de 1,5s de retorno, a próxima questão aparece. Cada equipe ou jogador avança
                no próprio ritmo, com o mesmo conjunto e ordem de perguntas.
              </p>
            </div>
          </details>
          <details>
            <summary>Quanto tempo tenho?</summary>
            <div>
              <p>
                Fácil: 30s por pergunta. Médio: 35s. Difícil: 40s. O tempo global é escolhido pelo
                mediador: 3, 5, 8 ou 10 minutos.
              </p>
              <p>
                A disputa termina pelo limite global, quando todos concluem o banco ou por decisão
                do mediador. Pausas congelam os cronômetros.
              </p>
            </div>
          </details>
          <details>
            <summary>Como é decidido o vencedor?</summary>
            <div>
              <p>
                Vence a maior pontuação. Em caso de igualdade, comparamos o número de acertos e
                depois a menor soma do tempo das respostas corretas. Se tudo for igual, é empate.
              </p>
              <p>
                Questões em andamento no encerramento não contam como erro. O aproveitamento
                considera acertos, erros e questões expiradas.
              </p>
            </div>
          </details>
          <details>
            <summary>E se alguém perder a conexão?</summary>
            <div>
              <p>
                A partida pausa automaticamente quando o mediador detecta a desconexão. A vaga e os
                pontos são preservados. A tentativa de reconexão usa a identidade temporária deste
                navegador.
              </p>
              <p>
                O mediador aguarda o retorno de todos ou encerra a partida. Se o computador do
                mediador fechar a página ou recarregar, será necessário criar outra sala.
              </p>
            </div>
          </details>
          <details>
            <summary>O que preciso para jogar?</summary>
            <div>
              <p>
                Um aparelho por participante e um computador para o mediador. A versão publicada
                deve usar HTTPS. Mantenha a página aberta e não deixe o computador do mediador
                suspender.
              </p>
              <p>
                A conexão entre aparelhos usa WebRTC e sinalização externa PeerJS. A rede do evento
                precisa ser testada: algumas redes podem exigir um serviço TURN adicional.
              </p>
            </div>
          </details>
        </section>
        <aside className="panel try-demo">
          <span className="large-icon">
            <Gamepad2 size={32} />
          </span>
          <span className="badge">APRENDA JOGANDO</span>
          <h2>
            Uma rodada
            <br />
            para aquecer?
          </h2>
          <p>
            Experimente as alternativas, o cronômetro e os pontos contra o Ardu. Sem criar sala e
            sem resultado oficial.
          </p>
          <button className="button primary full" disabled={busy} onClick={demo}>
            <Play size={18} />
            {busy ? 'Preparando…' : 'Experimentar o jogo'}
          </button>
          {error && (
            <p role="alert" className="error-text">
              {error}
            </p>
          )}
          <Link href="/jogar/" className="text-button center">
            Já entendi. Vamos jogar!
          </Link>
          <div className="notice small">
            <ShieldCheck size={18} />
            Ninguém precisa compartilhar nome completo, escola ou contato.
          </div>
        </aside>
      </div>
    </div>
  );
}
