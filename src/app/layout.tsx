import type { Metadata } from 'next';
import { SessionProvider } from '@/components/session-provider';
import { Shell } from '@/components/shell';
import './globals.css';
export const metadata: Metadata = {
  title: 'ARDUCOM Quiz — Conecte ideias. Ative o jogo.',
  description:
    'O desafio de conhecimento da ARDUCOM. Reúna sua equipe e explore tecnologia, robótica e pensamento computacional.',
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" data-scroll-behavior="smooth">
      <body>
        <SessionProvider>
          <Shell>{children}</Shell>
        </SessionProvider>
      </body>
    </html>
  );
}
