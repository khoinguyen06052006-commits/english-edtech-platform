import {
  MINDMAP_SEEDS_PART_1,
  SeedTopicWordEntry,
} from '@/shared/constants/vocabulary-tree-seeds-part1';
import { MINDMAP_SEEDS_PART_2 } from '@/shared/constants/vocabulary-tree-seeds-part2';
import { MINDMAP_SEEDS_PART_3 } from '@/shared/constants/vocabulary-tree-seeds-part3';

export type { SeedTopicWordEntry };

function mergeTopicSeeds(): Record<string, SeedTopicWordEntry[]> {
  const base: Record<string, SeedTopicWordEntry[]> = {
    ...MINDMAP_SEEDS_PART_1,
    ...MINDMAP_SEEDS_PART_2,
  };

  for (const [slug, extraList] of Object.entries(MINDMAP_SEEDS_PART_3)) {
    const existing = base[slug] ?? [];
    const seen = new Set(existing.map((e) => e.word.trim().toLowerCase()));
    const combined = [...existing];
    for (const item of extraList) {
      const k = item.word.trim().toLowerCase();
      if (!seen.has(k)) {
        seen.add(k);
        combined.push(item);
      }
    }
    base[slug] = combined;
  }

  return base;
}

export const MINDMAP_TOPIC_SEEDS: Record<string, SeedTopicWordEntry[]> =
  mergeTopicSeeds();
