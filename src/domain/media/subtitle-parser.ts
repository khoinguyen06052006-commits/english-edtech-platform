export type SubtitleFormat = 'srt' | 'vtt' | 'unknown';

export interface SubtitleCue {
  id: number;
  startTime: number;
  endTime: number;
  text: string;
}

export interface ParsedSubtitles {
  format: SubtitleFormat;
  cues: SubtitleCue[];
}

export interface ClozeSegment {
  type: 'text' | 'blank';
  content: string;
  blankIndex?: number;
  answer?: string;
}

export interface CueClozeChallenge {
  cueId: number;
  segments: ClozeSegment[];
  answers: string[];
}

const HTML_ENTITY_MAP: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
};

const CLOZE_STOPWORDS = new Set([
  'that',
  'this',
  'with',
  'from',
  'have',
  'been',
  'were',
  'they',
  'them',
  'their',
  'there',
  'these',
  'those',
  'what',
  'when',
  'where',
  'which',
  'while',
  'would',
  'could',
  'should',
  'about',
  'after',
  'before',
  'because',
  'into',
  'just',
  'like',
  'more',
  'some',
  'than',
  'then',
  'very',
  'will',
  'your',
  'ours',
  'here',
  'only',
  'also',
  'much',
  'such',
  'each',
  'both',
]);

/**
 * Parses an SRT or VTT timestamp (`00:01:23,450`, `00:01:23.450`, or `01:23.450`) into seconds.
 */
export function parseSubtitleTimestamp(raw: string): number | null {
  const cleaned = raw.trim().replace(',', '.');
  const parts = cleaned.split(':');
  if (parts.length < 2 || parts.length > 3) return null;

  let hours = 0;
  let minutes = 0;
  let seconds = 0;

  if (parts.length === 3) {
    hours = Number(parts[0]);
    minutes = Number(parts[1]);
    seconds = Number(parts[2]);
  } else {
    minutes = Number(parts[0]);
    seconds = Number(parts[1]);
  }

  if (
    !Number.isFinite(hours) ||
    !Number.isFinite(minutes) ||
    !Number.isFinite(seconds) ||
    hours < 0 ||
    minutes < 0 ||
    seconds < 0
  ) {
    return null;
  }

  return Number((hours * 3600 + minutes * 60 + seconds).toFixed(3));
}

/**
 * Removes HTML/VTT inline tags (`<i>`, `<b>`, `<font>`, `<c.color>`, `<00:01:02.000>`),
 * decodes common entities, and collapses whitespace cleanly.
 */
export function cleanSubtitleText(lines: string[]): string {
  const joined = lines
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join(' ');

  // Remove WebVTT/SRT styling tags and SSA/ASS brace tags like {\an8}
  let stripped = joined
    .replace(/\{\\[^}]+\}/g, '')
    .replace(/<\/?[a-zA-Z0-9._-]+(?:\s+[^>]*)?>/g, '')
    .replace(/<\d{1,2}:\d{2}(?::\d{2})?[.,]\d{3}>/g, '');

  for (const [entity, replacement] of Object.entries(HTML_ENTITY_MAP)) {
    stripped = stripped.split(entity).join(replacement);
  }

  return stripped.replace(/\s+/g, ' ').trim();
}

/**
 * Parses both `.srt` and `.vtt` subtitle text into clean chronological `SubtitleCue[]`.
 */
export function parseSubtitles(rawContent: string): ParsedSubtitles {
  const normalized = rawContent
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();

  if (!normalized) {
    return { format: 'unknown', cues: [] };
  }

  const isVtt = /^WEBVTT(?:\s|$|-)/i.test(normalized);
  const format: SubtitleFormat = isVtt ? 'vtt' : 'srt';

  const blocks = normalized.split(/\n{2,}/);
  const cues: SubtitleCue[] = [];

  for (const rawBlock of blocks) {
    const lines = rawBlock
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    if (lines.length === 0) continue;

    // Skip WEBVTT headers and metadata blocks (NOTE, STYLE, REGION)
    if (
      /^WEBVTT/i.test(lines[0]) ||
      /^NOTE(?:\s|$)/i.test(lines[0]) ||
      /^STYLE(?:\s|$)/i.test(lines[0]) ||
      /^REGION(?:\s|$)/i.test(lines[0])
    ) {
      continue;
    }

    // Locate the timing line containing `-->`
    let timingLineIdx = -1;
    for (let i = 0; i < Math.min(lines.length, 3); i += 1) {
      if (lines[i].includes('-->')) {
        timingLineIdx = i;
        break;
      }
    }

    if (timingLineIdx === -1) continue;

    const timingLine = lines[timingLineIdx];
    const match = timingLine.match(
      /^(\d{1,2}:\d{2}(?::\d{2})?[.,]\d{1,3})\s*-->\s*(\d{1,2}:\d{2}(?::\d{2})?[.,]\d{1,3})/
    );
    if (!match) continue;

    const startTime = parseSubtitleTimestamp(match[1]);
    const endTime = parseSubtitleTimestamp(match[2]);
    if (startTime === null || endTime === null || endTime <= startTime) {
      continue;
    }

    const textLines = lines.slice(timingLineIdx + 1);
    const text = cleanSubtitleText(textLines);
    if (!text) continue;

    cues.push({
      id: cues.length + 1,
      startTime,
      endTime,
      text,
    });
  }

  // Ensure chronological order & sequential IDs
  cues.sort((a, b) => a.startTime - b.startTime);
  cues.forEach((cue, idx) => {
    cue.id = idx + 1;
  });

  return { format, cues };
}

export function formatSecondsToClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Returns the index of the cue covering `currentTimeSec`, or `-1` if in a silent gap.
 */
export function findActiveCueIndex(
  cues: readonly SubtitleCue[],
  currentTimeSec: number
): number {
  if (cues.length === 0) return -1;
  let lo = 0;
  let hi = cues.length - 1;

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const cue = cues[mid]!;
    if (currentTimeSec < cue.startTime) {
      hi = mid - 1;
    } else if (currentTimeSec > cue.endTime) {
      lo = mid + 1;
    } else {
      return mid;
    }
  }
  return -1;
}

/**
 * Deterministically blanks 1–2 meaningful English keywords in a subtitle cue for Dictation Cloze mode.
 */
export function buildCueClozeChallenge(cue: SubtitleCue): CueClozeChallenge {
  const tokens = cue.text.split(/(\s+)/);
  const candidateTokenIndices: number[] = [];

  tokens.forEach((token, idx) => {
    const core = token.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '');
    if (
      core.length >= 4 &&
      /^[A-Za-z'-]+$/.test(core) &&
      !CLOZE_STOPWORDS.has(core.toLowerCase())
    ) {
      candidateTokenIndices.push(idx);
    }
  });

  // Fallback to any >= 3 letter English word if short cue
  if (candidateTokenIndices.length === 0) {
    tokens.forEach((token, idx) => {
      const core = token.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '');
      if (core.length >= 3 && /^[A-Za-z]+$/.test(core)) {
        candidateTokenIndices.push(idx);
      }
    });
  }

  const chosenSet = new Set<number>();
  if (candidateTokenIndices.length > 0) {
    const firstPick =
      candidateTokenIndices[cue.id % candidateTokenIndices.length]!;
    chosenSet.add(firstPick);

    if (candidateTokenIndices.length >= 4) {
      const secondPick =
        candidateTokenIndices[
          (cue.id * 3 + 2) % candidateTokenIndices.length
        ]!;
      if (secondPick !== firstPick) {
        chosenSet.add(secondPick);
      }
    }
  }

  const segments: ClozeSegment[] = [];
  const answers: string[] = [];

  tokens.forEach((token, idx) => {
    if (!chosenSet.has(idx)) {
      segments.push({ type: 'text', content: token });
      return;
    }

    const match = token.match(/^([^A-Za-z]*)([A-Za-z'-]+)([^A-Za-z]*)$/);
    if (!match) {
      segments.push({ type: 'text', content: token });
      return;
    }

    const [, prefix, core, suffix] = match;
    if (prefix) segments.push({ type: 'text', content: prefix });
    const blankIndex = answers.length;
    answers.push(core);
    segments.push({
      type: 'blank',
      content: core,
      blankIndex,
      answer: core,
    });
    if (suffix) segments.push({ type: 'text', content: suffix });
  });

  return {
    cueId: cue.id,
    segments,
    answers,
  };
}

/**
 * Sample SRT preview so learners can explore shadowing, blur, cloze, and word lookup
 * right away before loading their own local MP4/MP3 + SRT/VTT files.
 */
export const SAMPLE_SHADOW_CINEMA_SRT = `1
00:00:00,500 --> 00:00:04,200
<i>Welcome back to our morning podcast!</i>
Today we are talking about building consistent habits.

2
00:00:04,600 --> 00:00:08,900
Have you ever wondered why small daily steps matter so much?

3
00:00:09,300 --> 00:00:13,800
Instead of studying for three hours once a week, try fifteen minutes every day.

4
00:00:14,200 --> 00:00:18,700
When you shadow native speakers, pay close attention to rhythm and intonation.

5
00:00:19,100 --> 00:00:23,500
Don't worry about making mistakes — fluency grows through active repetition.

6
00:00:24,000 --> 00:00:28,500
Pause after each sentence, mimic the melody, and gradually increase the speed.
`;
