'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  notifySpeechEnd,
  notifySpeechStart,
} from '@/lib/audio/speech-ducking';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';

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

export function selectBestVoiceForLang(
  voices: SpeechSynthesisVoice[],
  targetLang: string
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;
  const normTarget = normalizeLangTag(targetLang);

  if (normTarget === 'en-us') {
    return selectBestEnUSVoice(voices);
  }

  const targetPrefix = normTarget.split('-')[0];
  let bestVoice: SpeechSynthesisVoice | null = null;
  let bestScore = -1;

  for (const voice of voices) {
    const vLang = normalizeLangTag(voice.lang);
    const name = voice.name.toLowerCase();
    let score = 0;

    if (vLang === normTarget) {
      score += 120;
    } else if (vLang.startsWith(`${targetPrefix}-`) || vLang === targetPrefix) {
      score += 45;
    } else {
      continue;
    }

    if (
      NATURAL_VOICE_KEYWORDS.some((kw) => name.includes(kw)) ||
      name.includes('viet') ||
      name.includes('british') ||
      name.includes('libby') ||
      name.includes('sonia') ||
      name.includes('ryan') ||
      name.includes('hoaimy') ||
      name.includes('namminh')
    ) {
      score += 55;
    }
    if (!voice.localService) {
      score += 25;
    }
    if (voice.default && vLang === normTarget) {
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
  const { accent: globalAccent } = useAccentPreference();
  const {
    lang = globalAccent,
    rate = 0.94,
    pitch = 1.0,
  } = defaultOptions;

  const [isSupported, setIsSupported] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeVoiceName, setActiveVoiceName] = useState<string | null>(null);
  const [hasVietnameseVoice, setHasVietnameseVoice] = useState(false);
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const activeRunTokenRef = useRef(0);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }

    setIsSupported(true);

    const resolveVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      const selected = selectBestVoiceForLang(voices, lang);
      voiceRef.current = selected;
      setActiveVoiceName(selected?.name ?? null);
      setHasVietnameseVoice(Boolean(selectBestVoiceForLang(voices, 'vi-VN')));
    };

    resolveVoices();
    window.speechSynthesis.addEventListener('voiceschanged', resolveVoices);

    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', resolveVoices);
      window.speechSynthesis.cancel();
    };
  }, [lang]);

  const stop = useCallback(() => {
    activeRunTokenRef.current += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    notifySpeechEnd(true);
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

      activeRunTokenRef.current += 1;
      window.speechSynthesis.cancel();

      const resolvedLang = overrideOptions?.lang ?? lang;
      const utterance = new SpeechSynthesisUtterance(trimmed);
      utterance.lang = resolvedLang;
      utterance.rate = overrideOptions?.rate ?? rate;
      utterance.pitch = overrideOptions?.pitch ?? pitch;

      const voices = window.speechSynthesis.getVoices();
      const matchedVoice = selectBestVoiceForLang(voices, resolvedLang);
      if (matchedVoice) {
        utterance.voice = matchedVoice;
        if (normalizeLangTag(resolvedLang) === normalizeLangTag(lang)) {
          voiceRef.current = matchedVoice;
          setActiveVoiceName(matchedVoice.name);
        }
      }

      utterance.onstart = () => {
        notifySpeechStart();
        setIsSpeaking(true);
      };
      utterance.onend = () => {
        notifySpeechEnd();
        setIsSpeaking(false);
      };
      utterance.onerror = () => {
        notifySpeechEnd();
        setIsSpeaking(false);
      };

      window.speechSynthesis.speak(utterance);
    },
    [lang, pitch, rate]
  );

  const speakAsync = useCallback(
    (
      text: string,
      overrideOptions?: SpeakOptions
    ): Promise<'completed' | 'no-voice' | 'cancelled'> => {
      const trimmed = text.trim();
      if (
        !trimmed ||
        typeof window === 'undefined' ||
        !('speechSynthesis' in window)
      ) {
        return Promise.resolve('no-voice');
      }

      const resolvedLang = overrideOptions?.lang ?? lang;
      const resolvedRate = overrideOptions?.rate ?? rate;
      const voices = window.speechSynthesis.getVoices();
      const matchedVoice = selectBestVoiceForLang(voices, resolvedLang);

      // Avoid speaking Vietnamese text with an English voice when no Vietnamese voice is installed
      if (normalizeLangTag(resolvedLang).startsWith('vi') && !matchedVoice) {
        return Promise.resolve('no-voice');
      }

      const runToken = ++activeRunTokenRef.current;
      window.speechSynthesis.cancel();

      return new Promise((resolve) => {
        let settled = false;
        let safetyTimer: ReturnType<typeof setTimeout> | null = null;

        const finish = (status: 'completed' | 'cancelled') => {
          if (settled) return;
          settled = true;
          if (safetyTimer) clearTimeout(safetyTimer);
          if (activeRunTokenRef.current === runToken) {
            setIsSpeaking(false);
          }
          resolve(
            activeRunTokenRef.current !== runToken ? 'cancelled' : status
          );
        };

        const utterance = new SpeechSynthesisUtterance(trimmed);
        utterance.lang = resolvedLang;
        utterance.rate = resolvedRate;
        utterance.pitch = overrideOptions?.pitch ?? pitch;
        if (matchedVoice) {
          utterance.voice = matchedVoice;
        }

        utterance.onstart = () => {
          if (activeRunTokenRef.current === runToken) {
            setIsSpeaking(true);
          }
        };
        utterance.onend = () => finish('completed');
        utterance.onerror = () => finish('completed');

        const estimatedMs = Math.max(
          4500,
          Math.min(28000, Math.round((trimmed.length * 145) / Math.max(0.5, resolvedRate)))
        );
        safetyTimer = setTimeout(() => finish('completed'), estimatedMs);

        window.speechSynthesis.speak(utterance);
      });
    },
    [lang, pitch, rate]
  );

  return {
    isSupported,
    isSpeaking,
    activeVoiceName,
    hasVietnameseVoice,
    speak,
    speakAsync,
    stop,
  };
}
