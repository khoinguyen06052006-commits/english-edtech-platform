# English EdTech Platform (Next.js 14+ · Clean Architecture · Supabase)

Nền tảng học tiếng Anh đa năng (Từ vựng, Ngữ pháp, Luyện thi) tích hợp:
- **Flashcard thông minh (SRS - SuperMemo SM-2)**
- **Hệ thống Bài test tự động** (Trắc nghiệm 4 đáp án, Điền từ vào chỗ trống, Sắp xếp câu) + lưu vết lỗi sai để ôn tập lại.

## Kiến trúc thư mục (Clean Architecture)

- `src/core/`: Domain Entities, Value Objects, Pure Domain Services (`SM2AlgorithmService`, `QuizGraderService`), Repository Ports, Domain Errors.
- `src/application/`: Use Cases & Zod DTOs.
- `src/infrastructure/`: Supabase Clients (`@supabase/ssr`), Database Types, Repository Implementations, Data Mappers, Composition Root (`container.ts`).
- `src/presentation/`: Thin Next.js Server Actions & Feature UI Components.
- `src/app/`: Next.js App Router pages & layouts.
- `supabase/`: File migration SQL (`0001_initial_schema.sql`) và seed mẫu (`seed.sql`).

## Cài đặt nhanh

1. Chạy file `supabase/migrations/0001_initial_schema.sql` trong **Supabase SQL Editor**.
2. (Tùy chọn) Chạy `supabase/seed.sql` để tạo bộ flashcard & bài quiz mẫu.
3. Sao chép `.env.example` thành `.env.local` và điền `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, cùng `GEMINI_API_KEY` (hoặc `OPENAI_API_KEY`).
4. Chạy `npm install && npm run dev`.

## Sinh dữ liệu mẫu tự động bằng AI (`scripts/seed-data.ts`)

```bash
# Sinh 10 flashcards + 10 câu hỏi quiz chủ đề IELTS Vocabulary trình độ B2 (dùng Gemini mặc định)
npm run seed:ai -- --topic "IELTS Vocabulary" --level B2 --count 10

# Dùng OpenAI hoặc chạy thử không ghi DB (--dry-run)
npx tsx scripts/seed-data.ts --topic "Business English" --level B1 --count 15 --provider openai --dry-run

# Sinh thêm bộ từ vựng bằng Gemini Structured Output (chống trùng từ trong cùng deck)
npm run seed:vocab -- --topic "Medical English" --level B2 --count 20

# Sinh trọn bộ giáo trình 25 chủ đề A1–C2 (30 từ/chủ đề = 750 thẻ) kèm progress bar
npx tsx scripts/generate-full-curriculum.ts
```
