'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  notifySpeechEnd,
  notifySpeechStart,
} from '@/lib/audio/speech-ducking';

export interface SpeechSequenceItem {
  key: string;
  text: string;
}

const PREFERRED_US_VOICES = [
  'Google US English',
  'Microsoft Aria Online (Natural) - English (United States)',
  'Microsoft Guy Online (Natural) - English (United States)',
  'Microsoft Jenny Online (Natural) - English (United States)',
  'Samantha',
  'Alex',
  'Aaron',
  'Nicky',
];

function pickBestUsVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;
  for (const preferred of PREFERRED_US_VOICES) {
    const found = voices.find((v) => v.name === preferred);
    if (found) return found;
  }
  const usVoices = voices.filter((v) =>
    v.lang.toLowerCase().startsWith('en-us')
  );
  if (usVoices.length > 0) {
    return (
      usVoices.find((v) => /natural|online|google|neural/i.test(v.name)) ??
      usVoices[0]!
    );
  }
  return voices.find((v) => v.lang.toLowerCase().startsWith('en')) ?? null;
}

export function useReadingSpeech() {
  const [isSupported, setIsSupported] = useState(false);
  const [isPlayingSequence, setIsPlayingSequence] = useState(false);
  const [activeSentenceKey, setActiveSentenceKey] = useState<string | null>(
    null
  );
  const [rate, setRate] = useState<0.75 | 1 | 1.25>(1);

  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const sequenceRunIdRef = useRef(0);
  const sequenceItemsRef = useRef<SpeechSequenceItem[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }

    setIsSupported(true);
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      voiceRef.current = pickBestUsVoice(voices);
    };

    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      sequenceRunIdRef.current += 1;
      window.speechSynthesis.cancel();
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, []);

  const stop = useCallback(() => {
    sequenceRunIdRef.current += 1;
    setIsPlayingSequence(false);
    setActiveSentenceKey(null);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    notifySpeechEnd(true);
  }, []);

  const speakSingle = useCallback(
    (text: string, customRate?: number) => {
      if (
        !text.trim() ||
        typeof window === 'undefined' ||
        !('speechSynthesis' in window)
      ) {
        return;
      }

      sequenceRunIdRef.current += 1;
      setIsPlayingSequence(false);
      setActiveSentenceKey(null);
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = customRate ?? rate;
      if (voiceRef.current) {
        utterance.voice = voiceRef.current;
      }
      utterance.onstart = () => notifySpeechStart();
      utterance.onend = () => notifySpeechEnd();
      utterance.onerror = () => notifySpeechEnd();
      window.speechSynthesis.speak(utterance);
    },
    [rate]
  );

  const playFromIndex = useCallback(
    (items: SpeechSequenceItem[], startIndex: number, playbackRate: number) => {
      if (
        typeof window === 'undefined' ||
        !('speechSynthesis' in window) ||
        items.length === 0
      ) {
        return;
      }

      sequenceItemsRef.current = items;
      const runId = sequenceRunIdRef.current + 1;
      sequenceRunIdRef.current = runId;
      window.speechSynthesis.cancel();

      setIsPlayingSequence(true);

      const step = (idx: number) => {
        if (sequenceRunIdRef.current !== runId) return;
        if (idx >= items.length) {
          setIsPlayingSequence(false);
          setActiveSentenceKey(null);
          return;
        }

        const current = items[idx]!;
        setActiveSentenceKey(current.key);

        const utterance = new SpeechSynthesisUtterance(current.text);
        utterance.lang = 'en-US';
        utterance.rate = playbackRate;
        if (voiceRef.current) {
          utterance.voice = voiceRef.current;
        }

        utterance.onstart = () => notifySpeechStart();
        utterance.onend = () => {
          notifySpeechEnd();
          if (sequenceRunIdRef.current !== runId) return;
          step(idx + 1);
        };
        utterance.onerror = () => {
          notifySpeechEnd();
          if (sequenceRunIdRef.current !== runId) return;
          setIsPlayingSequence(false);
          setActiveSentenceKey(null);
        };

        window.speechSynthesis.speak(utterance);
      };

      step(startIndex);
    },
    []
  );

  const playSequence = useCallback(
    (items: SpeechSequenceItem[], startKey?: string) => {
      const startIndex = startKey
        ? Math.max(
            0,
            items.findIndex((i) => i.key === startKey)
          )
        : 0;
      playFromIndex(items, startIndex, rate);
    },
    [playFromIndex, rate]
  );

  const changeRate = useCallback(
    (nextRate: 0.75 | 1 | 1.25) => {
      setRate(nextRate);
      if (isPlayingSequence && activeSentenceKey && sequenceItemsRef.current.length > 0) {
        const idx = Math.max(
          0,
          sequenceItemsRef.current.findIndex((i) => i.key === activeSentenceKey)
        );
        playFromIndex(sequenceItemsRef.current, idx, nextRate);
      }
    },
    [activeSentenceKey, isPlayingSequence, playFromIndex]
  );

  return {
    isSupported,
    isPlayingSequence,
    activeSentenceKey,
    rate,
    changeRate,
    speakSingle,
    playSequence,
    stop,
  };
}
