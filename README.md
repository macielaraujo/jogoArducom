# ARDUCOM Quiz

Jogo de integração para a ARDUCOM em **Next.js 16, App Router e TypeScript**, com exportação estática. A aplicação não utiliza API própria, banco de dados ou autenticação por cadastro. O navegador do mediador mantém a autoridade sobre vagas, cronômetros, respostas e pontuação.

## Executar

Requer Node.js 22.14 ou superior.

```sh
npm ci
npm run dev
```

Abra `http://localhost:3000`. No Windows com execução de scripts bloqueada, use `npm.cmd` no lugar de `npm`.

```sh
npm test           # regras do motor e integração do protocolo com conexões simuladas
npm run typecheck  # verificação TypeScript
npm run build      # exporta o site para out/
npm run preview    # serve a exportação estática em localhost:3000
```

Não execute `dev` e `preview` na mesma porta simultaneamente. As dependências estão fixadas no `package-lock.json`. Não é necessário configurar variáveis de ambiente para a demonstração ou para a conexão padrão PeerJS.

## O que está implementado

- Página inicial com identidade ARDUCOM, tutorial e demonstração local contra um participante automático.
- Criação de salas individuais com 2–12 vagas, ou duas equipes iguais com 4–12 vagas.
- Entrada por código aleatório de seis caracteres e QR code.
- Escolha de equipe, edição de apelido, nome e cor da equipe, prontidão e remoção de participantes.
- Início condicionado à sala completa, conectada, equilibrada e pronta; contagem de três segundos.
- Progressão independente por competidor, mesma sequência de perguntas e primeira resposta válida por equipe.
- Acertos de 600–1.000 pontos por rapidez, erro e expiração valendo zero, retorno de 1,5s.
- Relógio monotônico no mediador; pausa congela o tempo global, os prazos das perguntas e o retorno.
- Painel do mediador e projeção em tela cheia, sem mostrar perguntas ou gabaritos durante a disputa.
- Heartbeat, pausa automática por desconexão, retomada com token temporário e bloqueio de conexão anterior.
- Resultados, desempates, revisão das respostas, exportação CSV/JSON e revanche com nova prontidão.
- Trilha ambiente original no painel do mediador, efeitos distintos por evento, mixagem de volumes por aparelho, foco de teclado e opção de reduzir efeitos.

Rotas fixas: `/`, `/jogar/`, `/criar/`, `/entrar/`, `/sala/`, `/partida/`, `/resultados/` e `/regras/`. O código pode ser passado por `/entrar/?codigo=ABC234`. A sessão permanece no layout durante a navegação. A URL não concede privilégios de mediador.

## Conexão entre aparelhos

O site usa **PeerJS 1.5.5 e WebRTC**. O serviço público padrão do PeerJS faz a sinalização. Os dados da sala circulam pelas conexões com o navegador do mediador. Isso atende à proposta de frontend sem backend próprio, mas **não elimina infraestrutura externa**.

- Publique a pasta `out/` em uma hospedagem estática com **HTTPS**, na raiz de um domínio.
- O código da sala é registrado no PeerServer antes de a criação ser confirmada.
- O computador do mediador deve permanecer ligado, com a página aberta e em primeiro plano. Recarregar ou fechar essa página não recupera uma sala em andamento.
- Um QR gerado em `localhost` aponta para o próprio aparelho de quem o abre. Para celulares, use o domínio HTTPS publicado.
- Algumas redes isolam os dispositivos ou bloqueiam WebRTC. O serviço público de sinalização não substitui TURN. Se necessário, configure infraestrutura TURN e sua política de credenciais no adaptador de transporte; credenciais permanentes no frontend ficam públicas. A configuração padrão não fornece um TURN próprio.
- O mediador pode manter a pausa após a janela inicial de 30 segundos ou encerrar. O jogo nunca retoma automaticamente com equipe reduzida.
- Não há histórico central, migração de anfitrião nem funcionamento offline completo garantido. As fontes visuais usam Google Fonts com alternativas locais.

Preferências de áudio, efeitos e último apelido usam `localStorage`. A identidade e o token de retomada do jogador usam `sessionStorage`. A sala e o placar permanecem em memória. O nome não é utilizado como prova de identidade.

## Áudio e animações

No cabeçalho, o alto-falante ativa ou silencia todos os sons. O botão ao lado abre **Configurar áudio**, com volumes independentes para geral, efeitos e ambiente. Há prévias de acerto/erro e de dez segundos da trilha. Os controles permanecem acessíveis durante a projeção. As preferências são locais a cada aparelho e preservam a configuração de volume da versão anterior.

A trilha do mediador é uma composição ambiente original a 48 BPM, com acordes suaves, baixo e notas espaçadas. Inicia durante a partida quando o áudio está habilitado, reduz o volume durante as vinhetas e sai suavemente na pausa, no encerramento, ao sair do painel ou ao silenciar. Retomar a partida retoma o ambiente. Os jogadores não recebem música automaticamente.

Os efeitos incluem toque de interface, seleção de alternativa, entrada de participante, prontidão, contagem de início, acerto, erro, tempo esgotado, nova pergunta, conclusão do banco, pausa, retomada, desconexão, liderança e encerramento. Nos jogadores, os cinco segundos finais da pergunta recebem avisos por segundo, com toque duplo nos últimos dois. No mediador, há avisos nos dez segundos finais da partida. Os eventos vêm de snapshots confirmados: atualizações repetidas não repetem sons e respostas de adversários não geram efeitos de acerto/erro no seu aparelho.

Todo o áudio é gerado por Web Audio no navegador, sem baixar faixas ou adicionar serviços. É necessário clicar em **Ativar sons** ou interagir com a página após restaurar uma preferência ativa para o navegador liberar a reprodução. Se o navegador bloquear áudio, a partida permanece funcional. Referência: [políticas de reprodução e controles de áudio](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices).

As animações destacam chegada de pergunta, pontuação recebida, mudança de liderança, acertos, final de prazo, contagem e resultado. As partículas são moderadas e desaparecem após o efeito. Tudo respeita `prefers-reduced-motion` e o botão **Reduzir efeitos**. Os efeitos não controlam os prazos ou a pontuação.

Código: `src/lib/audio/engine.ts` (síntese, trilha e mixagem), `src/lib/audio/events.ts` (detecção de eventos) e `src/components/audio-controls.tsx` (integração e preferências). Os testes cobrem disparos únicos, prazos, pausas, retomada, isolamento de competidores, reprodução bloqueada, ciclo da trilha e descarte de recursos. Ainda é necessário ouvir o áudio e conferir os efeitos visuais em navegador real, porque a ferramenta de navegador estava indisponível nesta sessão.

## Perguntas

`public/questions/` contém **24 perguntas provisórias**, oito por dificuldade. Todas estão marcadas como `rascunho`. A criação com esse banco exige confirmar na interface que se trata de um ensaio; elas não devem ser consideradas o banco editorial definitivo do evento.

Para usar conteúdo revisado, importe um JSON pela tela de criação. A importação exige `reviewStatus: "aprovada"` em todas as perguntas. Depois escolha um nível que tenha perguntas disponíveis. O arquivo fica na memória do navegador do mediador e não é enviado a um servidor de arquivos.

```json
{
  "schemaVersion": 1,
  "bankVersion": "evento-1",
  "questions": [
    {
      "id": "algoritmo-001",
      "difficulty": "facil",
      "category": "pensamento_computacional",
      "question": "Qual alternativa descreve um algoritmo?",
      "options": [
        { "id": "a", "text": "Uma sequência de passos para resolver uma tarefa." },
        { "id": "b", "text": "Uma peça de alimentação elétrica." },
        { "id": "c", "text": "Um monitor de computador." },
        { "id": "d", "text": "Um cabo de conexão." }
      ],
      "correctOptionId": "a",
      "explanation": "Um algoritmo organiza instruções para realizar uma tarefa.",
      "source": null,
      "reviewStatus": "aprovada"
    }
  ]
}
```

O exemplo acima demonstra o formato; a organização é responsável pela aprovação editorial. Níveis aceitos: `facil`, `media` e `dificil`. Os IDs devem ser únicos; cada questão precisa de exatamente quatro alternativas distintas e um gabarito válido. Tempos: 30s, 35s e 40s, respectivamente. O banco não repete perguntas na mesma partida. A revanche reutiliza o conjunto e avisa sobre a repetição.

Os JSONs de `public/` são públicos e podem ser inspecionados. O protocolo não envia gabaritos aos jogadores antes do resultado, mas uma aplicação inteiramente frontend não garante sigilo das perguntas publicadas.

## Organização do código

- `src/app/`: rotas estáticas, layout, metadados, favicon e estilos responsivos.
- `src/components/`: telas, identidade e provedor da sessão.
- `src/lib/game/`: tipos e motor sem dependência de React.
- `src/lib/questions/`: carregamento e validação do banco.
- `src/lib/transport/`: sessões PeerJS, autenticação temporária, snapshots e heartbeat.
- `public/images/`: arquivos de identidade fornecidos pela organização.
- `tests/`: testes com relógio controlado e conexões simuladas.

O motor rejeita respostas antigas, de outra equipe, fora do prazo ou com época anterior à pausa. Pedidos repetidos com o mesmo ID não somam pontos novamente. O remetente é identificado pela conexão associada ao token, não por um ID livre declarado no comando. A revisão e os gabaritos só são enviados após o encerramento.

## Validação antes do evento

Os testes automatizados não comprovam a conectividade WebRTC em aparelhos físicos. Faça um ensaio com um mediador e dois celulares no endereço HTTPS, depois com a quantidade máxima planejada. Teste QR, equipes, prontidão, cliques simultâneos, suspensão e desconexão, retorno, pausa, áudio e projeção. Avalie também legibilidade, ritmo e quantidade de perguntas aprovadas.

Nesta implementação, a inspeção visual automatizada e o ensaio WebRTC em aparelhos reais ainda precisam ser realizados: a ferramenta de navegador estava indisponível durante o desenvolvimento. A exportação estática e os testes de motor/protocolo podem ser verificados pelos comandos acima.

Referências técnicas: [exportação estática do Next.js](https://nextjs.org/docs/app/guides/static-exports), [PeerJS](https://peerjs.com/client/getting-started) e [API de conexões do PeerJS](https://peerjs.com/client/api/data-connection).
