import { NextResponse } from 'next/server';
import { AiTutorRequestSchema } from '@/application/dtos/ai-quiz.dto';
import { askAiTutorForMistake } from '@/infrastructure/ai/ai-quiz.service';
import { requireApiUser } from '@/infrastructure/supabase/require-auth';

export async function POST(request: Request) {
  try {
    const auth = await requireApiUser();
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const parsed = AiTutorRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Câu hỏi gửi gia sư AI chưa hợp lệ.' },
        { status: 400 }
      );
    }

    const response = await askAiTutorForMistake(parsed.data);
    return NextResponse.json(response);
  } catch (err) {
    console.error('[/api/quiz/tutor Error]', err);
    return NextResponse.json(
      { error: 'Gia sư AI tạm thời bận. Vui lòng thử lại sau.' },
      { status: 500 }
    );
  }
}
