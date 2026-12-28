export type PrimaryNavId = 'today' | 'learn' | 'practice' | 'games' | 'explore';

export interface PrimaryNavItem {
  id: PrimaryNavId;
  label: string;
  href: string;
  description: string;
  routes: readonly string[];
}

/**
 * Single source of truth for primary navigation across Desktop Sidebar,
 * Mobile 5-Tab Bottom Bar, and Active Route Highlighting.
 */
export const NAV_ROUTE_MAP: ReadonlyArray<PrimaryNavItem> = [
  {
    id: 'today',
    label: 'Hôm nay',
    href: '/dashboard',
    description: 'Tổng quan lộ trình, nhiệm vụ ngày và thẻ đến hạn',
    routes: ['/', '/dashboard'],
  },
  {
    id: 'learn',
    label: 'Học',
    href: '/learn',
    description: 'Từ vựng, Cây Mindmap, Bài Đọc A1–C2, Ngữ Pháp và Kiểm tra',
    routes: [
      '/learn',
      '/mindmap',
      '/flashcards',
      '/decks',
      '/reading',
      '/grammar',
      '/quiz',
      '/quizzes',
      '/mistakes',
      '/review-mistakes',
      '/placement-test',
    ],
  },
  {
    id: 'practice',
    label: 'Luyện',
    href: '/practice',
    description: 'Phòng Lab 4 kỹ năng, IPA, Shadowing, Viết, Thi thử & Phản xạ',
    routes: [
      '/practice',
      '/speaking',
      '/ipa-lab',
      '/connected-speech',
      '/numbers-lab',
      '/pa-simulator',
      '/shadow-cinema',
      '/roleplay',
      '/my-reader',
      '/journal',
      '/linter',
      '/headlines',
      '/realia-lab',
      '/mock-exams',
      '/tense-map',
      '/syntax-lab',
      '/phrasal-reactor',
      '/modifier-oops',
      '/preposition-compass',
      '/noun-lab',
      '/register-dj',
      '/subtext-lab',
      '/punctuation-lab',
      '/drills',
      '/timebox',
      '/essay-studio',
      '/interview-sim',
      '/email-clinic',
      '/verb-patterns',
      '/reported-studio',
      '/what-if-lab',
      '/accent-atlas',
    ],
  },
  {
    id: 'games',
    label: 'Game',
    href: '/games',
    description: 'Mini-Game ngôn ngữ, Đối kháng 1v1, Trinh thám & Phiêu lưu RPG',
    routes: ['/games', '/duel', '/mystery', '/quest-story', '/party-quiz'],
  },
  {
    id: 'explore',
    label: 'Khám phá',
    href: '/explore',
    description: 'Vũ trụ Từ vựng, Lâu đài 3D, Rap từ vựng, Truyện chat & Phòng tự học',
    routes: [
      '/explore',
      '/galaxy',
      '/palace',
      '/beat-lab',
      '/chat-stories',
      '/roots',
      '/study-room',
      '/cat-garden',
    ],
  },
];

function routeMatches(pathname: string, routePrefix: string): boolean {
  if (routePrefix === '/') {
    return pathname === '/';
  }
  return pathname === routePrefix || pathname.startsWith(`${routePrefix}/`);
}

/**
 * Resolves which of the 5 primary navigation tabs should be highlighted for any pathname.
 */
export function resolveActiveNavId(
  pathname: string | null | undefined
): PrimaryNavId | null {
  if (!pathname) return null;
  for (const item of NAV_ROUTE_MAP) {
    if (item.routes.some((route) => routeMatches(pathname, route))) {
      return item.id;
    }
  }
  return null;
}
