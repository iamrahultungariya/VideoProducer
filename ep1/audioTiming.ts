import type { CaptionBeat } from '../schema/story.schema';

export interface WordTimestamp {
  word: string;
  startSec: number;
  endSec: number;
}

/**
 * Groups word-level timestamps (e.g. from Whisper JSON) into Apple-style
 * chunked CaptionBeats aligned deterministically to fps.
 */
export function captionsFromWordTimestamps(
  words: WordTimestamp[],
  fps = 30,
  wordsPerChunk = 6,
): CaptionBeat[] {
  const beats: CaptionBeat[] = [];
  for (let i = 0; i < words.length; i += wordsPerChunk) {
    const slice = words.slice(i, i + wordsPerChunk);
    if (slice.length === 0) continue;
    const startFrame = Math.max(0, Math.round(slice[0].startSec * fps));
    const endFrame = Math.max(
      startFrame + 12,
      Math.round(slice[slice.length - 1].endSec * fps),
    );
    // Pick longest non-trivial word as Apple blue emphasis word
    const emphasis = [...slice]
      .sort((a, b) => b.word.length - a.word.length)[0]
      ?.word.replace(/[.,!?]/g, '');

    beats.push({
      text: slice.map((w) => w.word).join(' '),
      highlightWord: emphasis,
      startFrame,
      durationFrames: endFrame - startFrame,
    });
  }
  return beats;
}
