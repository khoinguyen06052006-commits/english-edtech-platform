'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export interface SpeakOptions {
  rate?: number;
  pitch?: number;
  lang?: string;
}

const NATURAL_VOICE_KEYWORDS = [
  'natural',
  'neural',
  'google us english',
  'aria',
  'jenny',
  'guy',
  'samantha',
  'ava',
  'allison',
  'zoe',
];

function normalizeLangTag(lang: string): string {
  return lang.replace('_', '-').toLowerCase();
}

export function selectBestEnUSVoice(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;

  let bestVoice: SpeechSynthesisVoice | null = null;
  let bestScore = -1;

  for (const voice of voices) {
    const lang = normalizeLangTag(voice.lang);
    const name = voice.name.toLowerCase();
    let score = 0;

    if (lang === 'en-us') {
      score += 100;
    } else if (lang.startsWith('en-')) {
      score += 40;
    } else if (lang === 'en') {
      score += 20;
    } else {
      continue;
    }

    if (NATURAL_VOICE_KEYWORDS.some((kw) => name.includes(kw))) {
      score += 60;
    }
    if (!voice.localService) {
      // Cloud/neural voices on Chrome/Edge typically have higher fidelity
      score += 25;
    }
    if (voice.default && lang === 'en-us') {
      score += 10;
    }

    if (score > bestScore) {
      bestScore = score;
      bestVoice = voice;
    }
  }

  return bestVoice;
}

export function useSpeech(defaultOptions: SpeakOptions = {}) {
  const {
    lang = 'en-US',
    rate = 0.94,
    pitch = 1.0,
  } = defaultOptions;

  const [isSupported, setIsSupported] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeVoiceName, setActiveVoiceName] = useState<string | null>(null);
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }

    setIsSupported(true);

    const resolveVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      const selected = selectBestEnUSVoice(voices);
      voiceRef.current = selected;
      setActiveVoiceName(selected?.name ?? null);
    };

    resolveVoices();
    window.speechSynthesis.addEventListener('voiceschanged', resolveVoices);

    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', resolveVoices);
      window.speechSynthesis.cancel();
    };
  }, []);

  const stop = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const speak = useCallback(
    (text: string, overrideOptions?: SpeakOptions) => {
      const trimmed = text.trim();
      if (
        !trimmed ||
        typeof window === 'undefined' ||
        !('speechSynthesis' in window)
      ) {
        return;
      }

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(trimmed);
      utterance.lang = overrideOptions?.lang ?? lang;
      utterance.rate = overrideOptions?.rate ?? rate;
      utterance.pitch = overrideOptions?.pitch ?? pitch;

      if (!voiceRef.current) {
        const selected = selectBestEnUSVoice(window.speechSynthesis.getVoices());
        voiceRef.current = selected;
        setActiveVoiceName(selected?.name ?? null);
      }

      if (voiceRef.current) {
        utterance.voice = voiceRef.current;
      }

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    },
    [lang, pitch, rate]
  );

  return {
    isSupported,
    isSpeaking,
    activeVoiceName,
    speak,
    stop,
  };
}
