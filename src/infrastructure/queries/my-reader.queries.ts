import { createServerContainer } from '@/infrastructure/di/container';
import { formatFriendlyDisplayName } from '@/shared/utils/display-name';

export interface PersonalDeckOption {
  id: string;
  slug: string;
  title: string;
  cardsCount: number;
}

export interface MyReaderServerData {
  userId: string;
  userDisplayName: string;
  knownFrontTexts: string[];
  studiedCount: number;
  personalDecks: PersonalDeckOption[];
  defaultReaderDeckId: string | null;
}

export async function loadMyReaderData(): Promise<MyReaderServerData | null> {
  const container = createServerContainer();
  const {
    data: { user },
  } = await container.supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const [profileRes, progressRes, decksRes] = await Promise.all([
    container.supabase
      .from('profiles')
      .select('full_name')
      .eq('id', user.id)
      .maybeSingle(),
    container.supabase
      .from('user_card_progress')
      .select('card_id, status')
      .eq('user_id', user.id)
      .in('status', ['learning', 'review', 'mastered'])
      .limit(1800),
    container.supabase
      .from('decks')
      .select('id, slug, title, cards_count')
      .eq('created_by', user.id)
      .order('updated_at', { ascending: false })
      .limit(60),
  ]);

  const rawName =
    profileRes.data?.full_name ||
    (user.user_metadata?.full_name as string | undefined) ||
    user.email?.split('@')[0] ||
    'bạn';
  const userDisplayName = formatFriendlyDisplayName(rawName) || 'bạn';

  const cardIds = Array.from(
    new Set((progressRes.data ?? []).map((row) => row.card_id).filter(Boolean))
  );

  // Fetch ONLY front_text in safe chunks (zero heavy payload)
  const knownFrontTexts: string[] = [];
  const CHUNK_SIZE = 350;
  for (let i = 0; i < cardIds.length; i += CHUNK_SIZE) {
    const chunk = cardIds.slice(i, i + CHUNK_SIZE);
    const { data: cardRows } = await container.supabase
      .from('cards')
      .select('front_text')
      .in('id', chunk);

    for (const row of cardRows ?? []) {
      if (row.front_text) {
        knownFrontTexts.push(row.front_text);
      }
    }
  }

  const personalDecks: PersonalDeckOption[] = (decksRes.data ?? []).map(
    (d) => ({
      id: d.id,
      slug: d.slug,
      title: d.title,
      cardsCount: d.cards_count,
    })
  );

  const defaultReaderDeck = personalDecks.find(
    (d) =>
      d.slug.startsWith('my-reader-vocab-') ||
      d.title.toLowerCase() === 'my reader vocab'
  );

  return {
    userId: user.id,
    userDisplayName,
    knownFrontTexts,
    studiedCount: knownFrontTexts.length,
    personalDecks,
    defaultReaderDeckId: defaultReaderDeck?.id ?? null,
  };
}
