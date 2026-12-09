'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Music2, SlidersHorizontal, Volume2, VolumeX, X, Play, Square } from 'lucide-react';
import { useSession } from './session-provider';
import {
  GameAudio,
  DEFAULT_AUDIO,
  readAudioPreferences,
  type AudioPreferences,
} from '@/lib/audio/engine';
import { soundEvents } from '@/lib/audio/events';
import type { SessionSnapshot } from '@/lib/transport/session';

export function AudioControls() {
  const { view, role, online } = useSession(),
    pathname = usePathname();
  const [settings, setSettings] = useState<AudioPreferences>({ ...DEFAULT_AUDIO });
  const [loaded, setLoaded] = useState(false),
    [open, setOpen] = useState(false);
  const [available, setAvailable] = useState(true),
    [preview, setPreview] = useState(false);
  const engine = useRef<GameAudio | null>(null),
    panel = useRef<HTMLDivElement>(null);
  const previous = useRef<Pick<SessionSnapshot, 'view' | 'role' | 'online'> | null>(null);
  const previewTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sampleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentSettings = useRef(settings);
  currentSettings.current = settings;
  const ambientMatch =
    role === 'host' && view?.status === 'playing' && online && pathname === '/partida/';

  useEffect(() => {
    const audio = new GameAudio();
    engine.current = audio;
    try {
      setSettings(readAudioPreferences(localStorage));
    } catch {
      /* Browser storage can be unavailable. */
    }
    setLoaded(true);
    return () => {
      audio.dispose();
      engine.current = null;
      if (previewTimer.current) clearTimeout(previewTimer.current);
      if (sampleTimer.current) clearTimeout(sampleTimer.current);
    };
  }, []);
  useEffect(() => {
    engine.current?.configure(settings);
    if (loaded)
      try {
        localStorage.setItem('arducom-audio-v2', JSON.stringify(settings));
      } catch {
        /* Preferences are optional. */
      }
  }, [settings, loaded]);
  useEffect(() => {
    engine.current?.setAmbience(ambientMatch || preview);
  }, [ambientMatch, preview]);
  useEffect(() => {
    // Restore a persisted preference only after a gesture, as required by mobile browsers.
    const unlock = () => {
      if (currentSettings.current.enabled) void engine.current?.unlock().then(setAvailable);
    };
    const interact = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const control = target?.closest('button,a,select');
      if (!control || control.closest('[data-audio-silent]') || control.matches(':disabled'))
        return;
      if (control.classList.contains('answer')) engine.current?.play('select');
      else engine.current?.play('tap');
    };
    document.addEventListener('pointerdown', unlock);
    document.addEventListener('keydown', unlock);
    document.addEventListener('click', interact);
    return () => {
      document.removeEventListener('pointerdown', unlock);
      document.removeEventListener('keydown', unlock);
      document.removeEventListener('click', interact);
    };
  }, []);
  useEffect(() => {
    const old = previous.current;
    if (old?.online && !online && role === 'player') engine.current?.play('disconnect');
    if (online && old?.online && old.role === role) {
      for (const cue of soundEvents(old.view, view, role)) engine.current?.play(cue);
    }
    previous.current = { view, role, online };
  }, [view, role, online]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !panel.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  async function enable() {
    const next = { ...currentSettings.current, enabled: true };
    engine.current?.configure(next);
    setSettings(next);
    const ready = await engine.current?.unlock();
    setAvailable(ready ?? false);
    return ready;
  }
  async function toggle() {
    if (settings.enabled) {
      setSettings((s) => ({ ...s, enabled: false }));
      setPreview(false);
    } else if (await enable()) engine.current?.play('ready');
  }
  async function sample() {
    if (!(await enable())) return;
    if (sampleTimer.current) clearTimeout(sampleTimer.current);
    engine.current?.play('correct');
    sampleTimer.current = setTimeout(() => engine.current?.play('incorrect'), 1100);
  }
  async function previewAmbient() {
    if (previewTimer.current) clearTimeout(previewTimer.current);
    if (preview) {
      setPreview(false);
      return;
    }
    // enable() reads a ref; include music here before scheduling the preview.
    const next = { ...currentSettings.current, music: true, enabled: true };
    currentSettings.current = next;
    setSettings(next);
    engine.current?.configure(next);
    const ready = await engine.current?.unlock();
    setAvailable(ready ?? false);
    if (!ready) return;
    setPreview(true);
    previewTimer.current = setTimeout(() => setPreview(false), 10000);
  }
  function volume(key: 'master' | 'effects' | 'ambience', value: number) {
    setSettings((s) => ({ ...s, [key]: value }));
  }
  return (
    <div
      className="audio-tools"
      ref={panel}
      data-audio-silent
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          setOpen(false);
          panel.current?.querySelector<HTMLButtonElement>('.audio-settings-toggle')?.focus();
        }
      }}
    >
      <button
        className={`icon-button ${settings.enabled ? 'enabled' : ''}`}
        onClick={() => void toggle()}
        title={settings.enabled ? 'Silenciar todos os sons' : 'Ativar sons do jogo'}
        aria-label={settings.enabled ? 'Silenciar todos os sons' : 'Ativar sons do jogo'}
        aria-pressed={settings.enabled}
      >
        {settings.enabled ? <Volume2 size={19} /> : <VolumeX size={19} />}
      </button>
      <button
        className={`icon-button audio-settings-toggle ${open ? 'enabled' : ''}`}
        aria-label="Configurar áudio"
        aria-expanded={open}
        aria-controls="audio-settings"
        onClick={() => setOpen(!open)}
      >
        <SlidersHorizontal size={17} />
      </button>
      {open && (
        <section className="audio-panel panel" id="audio-settings" aria-label="Áudio do jogo">
          <div className="audio-panel-heading">
            <div>
              <span className="badge">DÊ VOLUME À CONEXÃO</span>
              <h2>Som do jogo</h2>
            </div>
            <button
              className="icon-button"
              aria-label="Fechar áudio"
              onClick={() => setOpen(false)}
            >
              <X size={17} />
            </button>
          </div>
          <button
            className={`button ${settings.enabled ? 'secondary' : 'primary'} full compact`}
            onClick={() => void toggle()}
          >
            {settings.enabled ? <VolumeX size={17} /> : <Volume2 size={17} />}{' '}
            {settings.enabled ? 'Silenciar tudo' : 'Ativar sons'}
          </button>
          {!available && (
            <p className="audio-help" role="status">
              O navegador não liberou o áudio. Tente “Ativar sons” após conferir o volume do
              aparelho. O jogo continua normalmente.
            </p>
          )}
          <label className="audio-slider">
            <span>
              Volume geral <output>{settings.master}%</output>
            </span>
            <input
              type="range"
              min="0"
              max="100"
              value={settings.master}
              onChange={(e) => volume('master', +e.target.value)}
            />
          </label>
          <label className="audio-slider">
            <span>
              Efeitos e interações <output>{settings.effects}%</output>
            </span>
            <input
              type="range"
              min="0"
              max="100"
              value={settings.effects}
              onChange={(e) => volume('effects', +e.target.value)}
            />
          </label>
          <label className="audio-music-switch">
            <span>
              <Music2 size={17} />
              Trilha ambiente do mediador
            </span>
            <input
              type="checkbox"
              checked={settings.music}
              onChange={(e) => {
                setSettings((s) => ({ ...s, music: e.target.checked }));
                if (!e.target.checked) setPreview(false);
              }}
            />
          </label>
          <label className="audio-slider">
            <span>
              Volume do ambiente <output>{settings.ambience}%</output>
            </span>
            <input
              type="range"
              min="0"
              max="100"
              disabled={!settings.music}
              value={settings.ambience}
              onChange={(e) => volume('ambience', +e.target.value)}
            />
          </label>
          <p className="audio-help">
            A trilha acompanha a partida no painel do mediador e silencia na pausa. Nos jogadores,
            os efeitos acompanham as respostas e os últimos 5 segundos da pergunta.
          </p>
          <div className="audio-test-buttons">
            <button className="button secondary compact" onClick={() => void sample()}>
              <Play size={14} />
              Ouvir efeitos
            </button>
            <button className="button secondary compact" onClick={() => void previewAmbient()}>
              {preview ? <Square size={14} /> : <Music2 size={14} />}{' '}
              {preview ? 'Parar prévia' : 'Ouvir ambiente'}
            </button>
          </div>
          <p className="audio-status" role="status">
            {!settings.enabled
              ? 'Sons desligados neste aparelho.'
              : preview
                ? 'Prévia do ambiente por 10 segundos.'
                : ambientMatch && settings.music
                  ? 'Trilha ambiente acompanhando a partida.'
                  : 'Preferências salvas neste aparelho.'}
          </p>
        </section>
      )}
    </div>
  );
}
