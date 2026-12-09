import type { Question, Difficulty } from '../game/types';

export function validateBank(raw: unknown, allowDraft = false): Question[] {
  if (
    !raw ||
    typeof raw !== 'object' ||
    !('questions' in raw) ||
    !Array.isArray(raw.questions) ||
    !raw.questions.length
  )
    throw new Error('O banco precisa conter uma lista de perguntas.');
  const ids = new Set<string>();
  return raw.questions.map((value: unknown, index: number) => {
    const q = value as Question;
    const fail = () => {
      throw new Error(
        `Pergunta ${index + 1}: verifique ID, nível, quatro alternativas distintas, gabarito, explicação e aprovação.`,
      );
    };
    if (
      !q ||
      typeof q.id !== 'string' ||
      !q.id.trim() ||
      ids.has(q.id) ||
      !['facil', 'media', 'dificil'].includes(q.difficulty) ||
      typeof q.question !== 'string' ||
      !q.question.trim() ||
      typeof q.explanation !== 'string' ||
      !q.explanation.trim() ||
      !Array.isArray(q.options) ||
      q.options.length !== 4
    )
      fail();
    ids.add(q.id);
    if (
      q.options.some(
        (o) =>
          !o ||
          typeof o.id !== 'string' ||
          !o.id.trim() ||
          typeof o.text !== 'string' ||
          !o.text.trim(),
      ) ||
      new Set(q.options.map((o) => o.id)).size !== 4 ||
      new Set(q.options.map((o) => o.text.trim().toLowerCase())).size !== 4 ||
      !q.options.some((o) => o.id === q.correctOptionId)
    )
      fail();
    if (q.reviewStatus !== 'aprovada' && !(allowDraft && q.reviewStatus === 'rascunho')) fail();
    return q;
  });
}

export async function loadPilot(difficulty: Difficulty) {
  const response = await fetch(`/questions/${difficulty}.json`);
  if (!response.ok) throw new Error('Não foi possível carregar o banco de perguntas.');
  return validateBank(await response.json(), true);
}
