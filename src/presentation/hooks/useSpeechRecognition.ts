'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: BrowserSpeechRecognitionResult;
  };
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

interface BrowserSpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type BrowserSpeechRecognitionCtor = new () => BrowserSpeechRecognitionInstance;

function getSpeechRecognitionConstructor(): BrowserSpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: BrowserSpeechRecognitionCtor;
    webkitSpeechRecognition?: BrowserSpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export interface UseSpeechRecognitionOptions {
  lang?: 'en-US' | 'en-GB';
  onFinalTranscript?: (transcript: string) => void;
}

export function useSpeechRecognition(
  options: UseSpeechRecognitionOptions = {}
) {
  const { lang = 'en-US', onFinalTranscript } = options;

  const [isSupported, setIsSupported] = useState(false);
  const [checkedSupport, setCheckedSupport] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [finalTranscript, setFinalTranscript] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const recognitionRef = useRef<BrowserSpeechRecognitionInstance | null>(null);
  const onFinalRef = useRef(onFinalTranscript);
  onFinalRef.current = onFinalTranscript;

  useEffect(() => {
    setIsSupported(Boolean(getSpeechRecognitionConstructor()));
    setCheckedSupport(true);

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup errors
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    setIsListening(false);
  }, []);

  const resetTranscript = useCallback(() => {
    setInterimTranscript('');
    setFinalTranscript('');
    setErrorMessage(null);
  }, []);

  const startListening = useCallback(() => {
    const Ctor = getSpeechRecognitionConstructor();
    if (!Ctor) {
      setErrorMessage(
        'Trình duyệt hiện tại không hỗ trợ nhận diện giọng nói SpeechRecognition.'
      );
      return;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors
      }
    }

    setErrorMessage(null);
    setInterimTranscript('');
    setFinalTranscript('');

    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    let collectedFinal = '';

    rec.onstart = () => {
      setIsListening(true);
    };

    rec.onresult = (event) => {
      let interim = '';
      let finalChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const res = event.results[i];
        const piece = res[0]?.transcript ?? '';
        if (res.isFinal) {
          finalChunk += `${piece} `;
        } else {
          interim += piece;
        }
      }

      if (finalChunk.trim()) {
        collectedFinal = `${collectedFinal} ${finalChunk}`.trim();
        setFinalTranscript(collectedFinal);
      }
      setInterimTranscript(interim.trim());
    };

    rec.onerror = (event) => {
      setIsListening(false);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setErrorMessage(
          'Trình duyệt chưa được cấp quyền Microphone. Hãy bật quyền Micro trên thanh địa chỉ và thử lại.'
        );
      } else if (event.error === 'no-speech') {
        setErrorMessage(
          'Chưa nghe thấy giọng nói nào. Hãy nói gần micro hơn và bấm thử lại nhé!'
        );
      } else if (event.error !== 'aborted') {
        setErrorMessage(`Không thể nhận diện giọng nói (${event.error}). Hãy thử lại.`);
      }
    };

    rec.onend = () => {
      setIsListening(false);
      if (collectedFinal.trim()) {
        onFinalRef.current?.(collectedFinal.trim());
      }
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      setIsListening(false);
      setErrorMessage('Không thể khởi động Micro. Vui lòng thử bấm lại.');
    }
  }, [lang]);

  return {
    isSupported,
    checkedSupport,
    isListening,
    interimTranscript,
    finalTranscript,
    errorMessage,
    startListening,
    stopListening,
    resetTranscript,
  };
}
