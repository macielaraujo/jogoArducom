'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { HelpCircle, Cpu, X } from 'lucide-react';
import { useSession } from './session-provider';
import { AudioControls } from './audio-controls';
export function Brand() {
  return (
    <span className="brand">
      <img src="/images/mascot.png" alt="" width="48" height="48" />
      <span>
        ARDU<span>COM</span>
        <small>QUIZ INTERATIVO</small>
      </span>
    </span>
  );
}
export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname(),
    { error, session } = useSession();
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    try {
      setReduce(localStorage.getItem('arducom-reduce') === 'true');
    } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.dataset.reduceMotion = String(reduce);
    try {
      localStorage.setItem('arducom-reduce', String(reduce));
    } catch {}
  }, [reduce]);
  const nav = [
    { href: '/', label: 'Início' },
    { href: '/regras/', label: 'Como jogar' },
    { href: '/jogar/', label: 'O jogo' },
  ];
  return (
    <>
      <a href="#main" className="skip-link">
        Pular para o conteúdo
      </a>
      <header className="site-header">
        <Link href="/" aria-label="ARDUCOM Quiz, início">
          <Brand />
        </Link>
        <nav aria-label="Principal">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className={pathname === n.href ? 'active' : ''}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="header-tools">
          <AudioControls />
          <Link className="help-button" href="/regras/" aria-label="Ajuda">
            <HelpCircle size={19} />
          </Link>
          <span className="header-tag">APRENDA. CONECTE. JOGUE.</span>
        </div>
      </header>
      {error && (
        <div className="global-error" role="alert">
          <span>{error}</span>
          <button aria-label="Fechar mensagem" onClick={session.clearError}>
            <X size={18} />
          </button>
        </div>
      )}
      <main id="main">{children}</main>
      <footer className="site-footer">
        <span>
          <Cpu size={16} /> Uma experiência ARDUCOM
        </span>
        <span>Conhecimento que conecta pessoas.</span>
        <button onClick={() => setReduce(!reduce)} aria-pressed={reduce}>
          {reduce ? 'Efeitos reduzidos' : 'Reduzir efeitos'}
        </button>
      </footer>
    </>
  );
}
