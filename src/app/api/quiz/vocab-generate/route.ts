import { NextResponse } from 'next/server';
import { GenerateVocabQuizRequestSchema } from '@/application/dtos/vocab-quiz.dto';
import { DomainError } from '@/core/errors/domain.error';
import { buildVocabQuizSessionFromRequest } from '@/infrastructure/services/vocab-quiz-session.service';
import { requireApiUser } from '@/infrastructure/supabase/require-auth';

export async function POST(request: Request) {
  try {
    const auth = await requireApiUser();
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const parsed = GenerateVocabQuizRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Cấu hình đề thi từ vựng không hợp lệ.' },
        { status: 400 }
      );
    }

    const session = await buildVocabQuizSessionFromRequest(parsed.data);
    return NextResponse.json(session);
  } catch (err) {
    const status = err instanceof DomainError ? 400 : 500;
    const message =
      err instanceof Error
        ? err.message
        : 'Không thể tạo bài test từ kho từ vựng.';
    return NextResponse.json({ error: message }, { status });
  }
}
