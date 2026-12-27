import React from 'react';

export const OG_IMAGE_SIZE = {
  width: 1200,
  height: 630,
};

export const OG_IMAGE_ALT =
  'LinguaCore — Nền tảng tự học tiếng Anh toàn diện A1–C2';

const FEATURE_CHIPS = [
  'Cây Từ Vựng 114+ chủ đề',
  'Bài Đọc tương tác',
  '116+ Ngữ pháp',
];

/**
 * Pure flexbox Satori-compatible Open Graph & Twitter card design.
 * Zero external font or image network dependencies so Edge builds never fail.
 */
export function renderLinguaCoreOgCard() {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: '#0B1120',
        backgroundImage:
          'radial-gradient(circle at 18% 15%, rgba(16, 185, 129, 0.34), transparent 52%), radial-gradient(circle at 86% 20%, rgba(56, 189, 248, 0.22), transparent 48%), radial-gradient(circle at 75% 90%, rgba(99, 102, 241, 0.24), transparent 52%)',
        padding: '56px 64px',
        color: '#F8FAFC',
        fontFamily:
          'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      }}
    >
      {/* Top Row: Brand Logo + CEFR Pill */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
          }}
        >
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '18px',
              background:
                'linear-gradient(135deg, #10B981 0%, #059669 60%, #047857 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 10px 30px rgba(16, 185, 129, 0.35)',
            }}
          >
            <svg
              width="30"
              height="30"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#022C22"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3l1.9 5.3L19 10.2l-5.1 1.9L12 17.4l-1.9-5.3L5 10.2l5.1-1.9L12 3z" />
              <path d="M19 16l.9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16z" />
            </svg>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <span
              style={{
                fontSize: '34px',
                fontWeight: 800,
                letterSpacing: '-0.02em',
                color: '#FFFFFF',
                lineHeight: 1.1,
              }}
            >
              LinguaCore
            </span>
            <span
              style={{
                fontSize: '16px',
                fontWeight: 600,
                color: '#6EE7B7',
                marginTop: '4px',
              }}
            >
              Học bài bản · Hứng thú · Bền bỉ mỗi ngày
            </span>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            borderRadius: '9999px',
            border: '1px solid rgba(16, 185, 129, 0.45)',
            backgroundColor: 'rgba(16, 185, 129, 0.14)',
            padding: '10px 22px',
            fontSize: '18px',
            fontWeight: 700,
            color: '#A7F3D0',
          }}
        >
          <span>Chuẩn CEFR A1 → C2</span>
        </div>
      </div>

      {/* Center Hero Headline */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
          maxWidth: '980px',
        }}
      >
        <div
          style={{
            display: 'flex',
            fontSize: '58px',
            fontWeight: 800,
            lineHeight: 1.14,
            letterSpacing: '-0.03em',
            color: '#FFFFFF',
          }}
        >
          Nền tảng tự học tiếng Anh toàn diện A1–C2
        </div>
        <div
          style={{
            display: 'flex',
            fontSize: '24px',
            fontWeight: 500,
            lineHeight: 1.45,
            color: '#CBD5E1',
          }}
        >
          Hơn 40 phòng luyện tập từ vựng, đọc hiểu, ngữ pháp và phản xạ 4 kỹ
          năng — chạm thử ngay không cần đăng nhập.
        </div>
      </div>

      {/* Bottom Metric Chips + Brand Line */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
          }}
        >
          {FEATURE_CHIPS.map((chip) => (
            <div
              key={chip}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                borderRadius: '16px',
                border: '1px solid rgba(255, 255, 255, 0.14)',
                backgroundColor: 'rgba(15, 23, 42, 0.82)',
                padding: '12px 20px',
                fontSize: '19px',
                fontWeight: 700,
                color: '#E2E8F0',
              }}
            >
              <div
                style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '9999px',
                  backgroundColor: '#10B981',
                  display: 'flex',
                }}
              />
              <span>{chip}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
