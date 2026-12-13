import crypto from 'crypto';
import { Question } from '@/core/entities/quiz.entity';

interface SignedQuizPayload {
  quizId: string;
  quizTitle: string;
  passScorePercent: number;
  questions: Question[];
  exp: number;
}

function getSigningSecret(): string {
  return (
    process.env.QUIZ_SIGNING_SECRET ??
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    'linguacore-dev-signing-secret-change-in-prod'
  );
}

export function signGradingPayload(payload: {
  quizId: string;
  quizTitle: string;
  passScorePercent: number;
  questions: Question[];
}): string {
  const data: SignedQuizPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 6, // 6 hours
  };
  const encoded = Buffer.from(JSON.stringify(data), 'utf8').toString(
    'base64url'
  );
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyGradingPayload(token: string): SignedQuizPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as SignedQuizPayload;
    if (Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
