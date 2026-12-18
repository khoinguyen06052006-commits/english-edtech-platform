import { GrammarTopic } from '@/core/entities/grammar.entity';
import { DELEXICAL_NOMINALIZATION_ELLIPSIS_TOPICS } from './delexical-nominalization-ellipsis';
import { FOCUS_CLEFTS_AND_SUBJUNCTIVE_TOPICS } from './focus-clefts-and-subjunctive';
import { PARONYMS_AND_HEDGING_TOPICS } from './paronyms-and-hedging';

/**
 * Modular Advanced Grammar Curriculum (GR-ADV-01 .. GR-ADV-24).
 * Add new topic modules under `src/data/grammar-advanced/*.ts` and register them here
 * to scale cleanly to 300+ topics without single oversized files.
 */
export const ADVANCED_GRAMMAR_TOPICS: GrammarTopic[] = [
  ...PARONYMS_AND_HEDGING_TOPICS,
  ...FOCUS_CLEFTS_AND_SUBJUNCTIVE_TOPICS,
  ...DELEXICAL_NOMINALIZATION_ELLIPSIS_TOPICS,
];
