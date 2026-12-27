import { NextResponse } from 'next/server';
import {
  createSupabaseAdminClient,
  isSupabaseAdminConfigured,
} from '@/infrastructure/supabase/admin';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';

export const dynamic = 'force-dynamic';

const REQUIRED_CONFIRMATION_PHRASE = 'XOA TAI KHOAN';

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: 'Supabase chưa được cấu hình.' },
      { status: 503 }
    );
  }

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      {
        error:
          'Máy chủ chưa cấu hình SUPABASE_SERVICE_ROLE_KEY nên chưa thể xóa tài khoản tự động. Vui lòng liên hệ quản trị viên.',
      },
      { status: 503 }
    );
  }

  const supabase = createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: 'Bạn cần đăng nhập để thực hiện thao tác này.' },
      { status: 401 }
    );
  }

  let confirmation = '';
  try {
    const body = (await request.json()) as { confirmation?: unknown };
    if (typeof body?.confirmation === 'string') {
      confirmation = body.confirmation.trim();
    }
  } catch {
    return NextResponse.json(
      { error: 'Dữ liệu xác nhận không hợp lệ.' },
      { status: 400 }
    );
  }

  if (confirmation !== REQUIRED_CONFIRMATION_PHRASE) {
    return NextResponse.json(
      {
        error: `Vui lòng nhập chính xác cụm từ "${REQUIRED_CONFIRMATION_PHRASE}" để xác nhận xóa tài khoản.`,
      },
      { status: 400 }
    );
  }

  const adminClient = createSupabaseAdminClient();
  const { error: deleteError } = await adminClient.auth.admin.deleteUser(
    user.id
  );

  if (deleteError) {
    return NextResponse.json(
      {
        error:
          'Không thể xóa tài khoản lúc này. Vui lòng thử lại sau ít phút.',
      },
      { status: 500 }
    );
  }

  // Clear local auth session cookies cleanly
  try {
    await supabase.auth.signOut();
  } catch {
    // User is already deleted; ignore signOut cookie cleanup errors
  }

  return NextResponse.json(
    { ok: true },
    {
      status: 200,
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    }
  );
}
