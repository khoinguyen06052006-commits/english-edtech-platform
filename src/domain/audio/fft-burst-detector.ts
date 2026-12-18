export type FinalConsonantCategory = 'sibilant' | 'stop';

export interface FinalConsonantWord {
  id: string;
  word: string;
  ipaUs: string;
  ipaUk: string;
  meaningVi: string;
  category: FinalConsonantCategory;
  endingPhoneme: string;
  endingLetters: string;
  tipVi: string;
}

export const FINAL_CONSONANT_WORDS: FinalConsonantWord[] = [
  // =========================================================================
  // NHÓM 1: ÂM XÌ / SIBILANT (/s, z, ʃ, tʃ, dʒ/) — 12 từ
  // =========================================================================
  {
    id: 'fc-cats',
    word: 'cats',
    ipaUs: '/kæts/',
    ipaUk: '/kæts/',
    meaningVi: 'những con mèo',
    category: 'sibilant',
    endingPhoneme: '/ts/',
    endingLetters: 'ts',
    tipVi: 'Chặn nhẹ /t/ rồi xì dứt khoát /s/ ở đầu lưỡi, không đọc thành "cát".',
  },
  {
    id: 'fc-books',
    word: 'books',
    ipaUs: '/bʊks/',
    ipaUk: '/bʊks/',
    meaningVi: 'những cuốn sách',
    category: 'sibilant',
    endingPhoneme: '/ks/',
    endingLetters: 'ks',
    tipVi: 'Bật /k/ ở cuống lưỡi nối ngay tiếng xì /s/ sắc gọn.',
  },
  {
    id: 'fc-bus',
    word: 'bus',
    ipaUs: '/bʌs/',
    ipaUk: '/bʌs/',
    meaningVi: 'xe buýt',
    category: 'sibilant',
    endingPhoneme: '/s/',
    endingLetters: 's',
    tipVi: 'Kéo nhẹ hơi xì /s/ sau nguyên âm /ʌ/ (tránh đọc thành "bớt").',
  },
  {
    id: 'fc-price',
    word: 'price',
    ipaUs: '/praɪs/',
    ipaUk: '/praɪs/',
    meaningVi: 'giá cả',
    category: 'sibilant',
    endingPhoneme: '/s/',
    endingLetters: 'ce',
    tipVi: 'Đuôi /s/ vô thanh (không rung cổ họng), ngắn và sắc hơn "prize".',
  },
  {
    id: 'fc-prize',
    word: 'prize',
    ipaUs: '/praɪz/',
    ipaUk: '/praɪz/',
    meaningVi: 'giải thưởng',
    category: 'sibilant',
    endingPhoneme: '/z/',
    endingLetters: 'ze',
    tipVi: 'Kéo dài nguyên âm /aɪ/ hơn "price" và rung cổ họng tạo tiếng ong /z/.',
  },
  {
    id: 'fc-watch',
    word: 'watch',
    ipaUs: '/wɑːtʃ/',
    ipaUk: '/wɒtʃ/',
    meaningVi: 'xem / đồng hồ đeo tay',
    category: 'sibilant',
    endingPhoneme: '/tʃ/',
    endingLetters: 'tch',
    tipVi: 'Chu nhẹ môi và bật luồng gió mạnh /tʃ/ ở cuối từ.',
  },
  {
    id: 'fc-finish',
    word: 'finish',
    ipaUs: '/ˈfɪnɪʃ/',
    ipaUk: '/ˈfɪnɪʃ/',
    meaningVi: 'hoàn thành',
    category: 'sibilant',
    endingPhoneme: '/ʃ/',
    endingLetters: 'sh',
    tipVi: 'Tròn môi đẩy luồng hơi /ʃ/ êm và rộng hơn /s/ (giống suỵt giữ im lặng).',
  },
  {
    id: 'fc-orange',
    word: 'orange',
    ipaUs: '/ˈɔːrɪndʒ/',
    ipaUk: '/ˈɒrɪndʒ/',
    meaningVi: 'quả cam / màu cam',
    category: 'sibilant',
    endingPhoneme: '/dʒ/',
    endingLetters: 'ge',
    tipVi: 'Bật âm /dʒ/ có rung nhẹ, tránh nuốt đuôi thành "o-ren".',
  },
  {
    id: 'fc-office',
    word: 'office',
    ipaUs: '/ˈɔːfɪs/',
    ipaUk: '/ˈɒfɪs/',
    meaningVi: 'văn phòng',
    category: 'sibilant',
    endingPhoneme: '/s/',
    endingLetters: 'ce',
    tipVi: 'Giữ rõ tiếng xì /s/ sau âm tiết yếu /-ɪs/, không đọc mất đuôi thành "óp-phít".',
  },
  {
    id: 'fc-nice',
    word: 'nice',
    ipaUs: '/naɪs/',
    ipaUk: '/naɪs/',
    meaningVi: 'đẹp / tốt bụng',
    category: 'sibilant',
    endingPhoneme: '/s/',
    endingLetters: 'ce',
    tipVi: 'Rất dễ bị mất /s/ nghe thành "nine" — hãy đẩy hơi /s/ rõ ở cuối!',
  },
  {
    id: 'fc-wash',
    word: 'wash',
    ipaUs: '/wɑːʃ/',
    ipaUk: '/wɒʃ/',
    meaningVi: 'rửa / giặt',
    category: 'sibilant',
    endingPhoneme: '/ʃ/',
    endingLetters: 'sh',
    tipVi: 'Mở môi tròn và giữ hơi gió /ʃ/ khoảng 150ms ở cuối từ.',
  },
  {
    id: 'fc-bridge',
    word: 'bridge',
    ipaUs: '/brɪdʒ/',
    ipaUk: '/brɪdʒ/',
    meaningVi: 'cây cầu',
    category: 'sibilant',
    endingPhoneme: '/dʒ/',
    endingLetters: 'dge',
    tipVi: 'Đầu lưỡi chạm lợi trên rồi bật ra hơi gió hữu thanh /dʒ/.',
  },

  // =========================================================================
  // NHÓM 2: ÂM TẮC & ĐUÔI -ED (/t, d, k, p, b, g/) — 16 từ
  // =========================================================================
  {
    id: 'fc-worked',
    word: 'worked',
    ipaUs: '/wɜːrkt/',
    ipaUk: '/wɜːkt/',
    meaningVi: 'đã làm việc',
    category: 'stop',
    endingPhoneme: '/kt/',
    endingLetters: 'ked',
    tipVi: 'Đuôi -ed sau /k/ đọc là /t/ (1 âm tiết duy nhất, KHÔNG đọc "work-kịt").',
  },
  {
    id: 'fc-stopped',
    word: 'stopped',
    ipaUs: '/stɑːpt/',
    ipaUk: '/stɒpt/',
    meaningVi: 'đã dừng lại',
    category: 'stop',
    endingPhoneme: '/pt/',
    endingLetters: 'pped',
    tipVi: 'Khép môi /p/ rồi bật nhanh đầu lưỡi /t/ — chỉ 1 âm tiết /stɑːpt/.',
  },
  {
    id: 'fc-asked',
    word: 'asked',
    ipaUs: '/æskt/',
    ipaUk: '/ɑːskt/',
    meaningVi: 'đã hỏi',
    category: 'stop',
    endingPhoneme: '/skt/',
    endingLetters: 'sked',
    tipVi: 'Cụm khó kinh điển: xì /s/ → chặn /k/ → bật gọn /t/ ở cuối.',
  },
  {
    id: 'fc-helped',
    word: 'helped',
    ipaUs: '/helpt/',
    ipaUk: '/helpt/',
    meaningVi: 'đã giúp đỡ',
    category: 'stop',
    endingPhoneme: '/pt/',
    endingLetters: 'ped',
    tipVi: 'Khép môi tạo /p/ rồi thả hơi bật /t/ rõ ràng.',
  },
  {
    id: 'fc-light',
    word: 'light',
    ipaUs: '/laɪt/',
    ipaUk: '/laɪt/',
    meaningVi: 'ánh sáng / nhẹ',
    category: 'stop',
    endingPhoneme: '/t/',
    endingLetters: 't',
    tipVi: 'Tránh đọc mất đuôi giống "lie" — bật nhẹ đầu lưỡi tạo xung hơi /t/.',
  },
  {
    id: 'fc-card',
    word: 'card',
    ipaUs: '/kɑːrd/',
    ipaUk: '/kɑːd/',
    meaningVi: 'thẻ / thiệp',
    category: 'stop',
    endingPhoneme: '/d/',
    endingLetters: 'd',
    tipVi: 'Khác "car": chạm đầu lưỡi vào lợi trên rồi bật nhẹ /d/.',
  },
  {
    id: 'fc-bag',
    word: 'bag',
    ipaUs: '/bæɡ/',
    ipaUk: '/bæɡ/',
    meaningVi: 'cái túi',
    category: 'stop',
    endingPhoneme: '/ɡ/',
    endingLetters: 'g',
    tipVi: 'Kéo nhẹ /æ/ rồi bật êm âm /ɡ/ ở cuống lưỡi (khác "back").',
  },
  {
    id: 'fc-back',
    word: 'back',
    ipaUs: '/bæk/',
    ipaUk: '/bæk/',
    meaningVi: 'lưng / quay lại',
    category: 'stop',
    endingPhoneme: '/k/',
    endingLetters: 'ck',
    tipVi: 'Bật hơi /k/ dứt khoát từ cuống họng, không thêm nguyên âm "ờ" ở sau.',
  },
  {
    id: 'fc-keep',
    word: 'keep',
    ipaUs: '/kiːp/',
    ipaUk: '/kiːp/',
    meaningVi: 'giữ lại',
    category: 'stop',
    endingPhoneme: '/p/',
    endingLetters: 'p',
    tipVi: 'Khép chặt hai môi rồi thả 1 luồng hơi nhẹ bật âm /p/.',
  },
  {
    id: 'fc-job',
    word: 'job',
    ipaUs: '/dʒɑːb/',
    ipaUk: '/dʒɒb/',
    meaningVi: 'công việc',
    category: 'stop',
    endingPhoneme: '/b/',
    endingLetters: 'b',
    tipVi: 'Khép môi và bật êm /b/ có rung nhẹ (tránh đọc cứng như "dóp").',
  },
  {
    id: 'fc-map',
    word: 'map',
    ipaUs: '/mæp/',
    ipaUk: '/mæp/',
    meaningVi: 'bản đồ',
    category: 'stop',
    endingPhoneme: '/p/',
    endingLetters: 'p',
    tipVi: 'Đọc rõ nguyên âm /æ/ rồi bật hơi /p/ ở hai môi.',
  },
  {
    id: 'fc-test',
    word: 'test',
    ipaUs: '/test/',
    ipaUk: '/test/',
    meaningVi: 'bài kiểm tra',
    category: 'stop',
    endingPhoneme: '/st/',
    endingLetters: 'st',
    tipVi: 'Giữ đủ cả /s/ lẫn cú bật /t/ ở cuối để không bị nhầm thành "tex".',
  },
  {
    id: 'fc-mind',
    word: 'mind',
    ipaUs: '/maɪnd/',
    ipaUk: '/maɪnd/',
    meaningVi: 'tâm trí / bận tâm',
    category: 'stop',
    endingPhoneme: '/nd/',
    endingLetters: 'nd',
    tipVi: 'Sau âm mũi /n/, bật nhẹ đầu lưỡi /d/ để phân biệt với "mine".',
  },
  {
    id: 'fc-cold',
    word: 'cold',
    ipaUs: '/koʊld/',
    ipaUk: '/kəʊld/',
    meaningVi: 'lạnh lẽo',
    category: 'stop',
    endingPhoneme: '/ld/',
    endingLetters: 'ld',
    tipVi: 'Cuộn lưỡi /l/ rồi thả dứt khoát âm /d/ ở đầu lưỡi.',
  },
  {
    id: 'fc-world',
    word: 'world',
    ipaUs: '/wɜːrld/',
    ipaUk: '/wɜːld/',
    meaningVi: 'thế giới',
    category: 'stop',
    endingPhoneme: '/ld/',
    endingLetters: 'ld',
    tipVi: 'Nối chậm /ɜːr/ → /l/ → bật nhẹ /d/ (tránh đọc thành "word").',
  },
  {
    id: 'fc-book',
    word: 'book',
    ipaUs: '/bʊk/',
    ipaUk: '/bʊk/',
    meaningVi: 'cuốn sách',
    category: 'stop',
    endingPhoneme: '/k/',
    endingLetters: 'k',
    tipVi: 'Nguyên âm /ʊ/ ngắn gọn, kết thúc bằng cú bật hơi /k/ sạch sẽ.',
  },
];

export interface AcousticFrameMetrics {
  timestampMs: number;
  rms: number; // 0..1
  totalEnergy: number; // mean normalized 0..1 across 0-10kHz
  sibilantEnergy: number; // mean normalized 0..1 across 4-8 kHz
  sibilantRatio: number; // sibilantEnergy / (totalEnergy + eps)
  burstEnergy: number; // mean normalized 0..1 across 2-5 kHz
  burstRatio: number; // burstEnergy / (totalEnergy + eps)
  peakFreqHz: number;
}

export interface NoiseFloorBaseline {
  calibrated: boolean;
  rmsFloor: number;
  sibilantFloor: number;
  burstFloor: number;
}

export const DEFAULT_NOISE_FLOOR: NoiseFloorBaseline = {
  calibrated: false,
  rmsFloor: 0.018,
  sibilantFloor: 0.035,
  burstFloor: 0.045,
};

export interface FinalConsonantAnalysisResult {
  hasSpeech: boolean;
  sibilantDetected: boolean;
  stopBurstDetected: boolean;
  matchedTarget: boolean;
  confidence: number; // 0..100
  peakSibilantRatio: number;
  peakBurstJump: number;
  headlineVi: string;
  detailVi: string;
}

/**
 * Pure FFT bin analyzer for Web Audio AnalyserNode frames (works identically in unit tests & browser).
 */
export function computeAcousticFrameMetrics(
  frequencyData: Uint8Array,
  timeDomainData: Uint8Array,
  sampleRate: number,
  fftSize: number,
  timestampMs: number
): AcousticFrameMetrics {
  // 1. RMS amplitude from time-domain samples (128 = silence center)
  let sumSq = 0;
  for (let i = 0; i < timeDomainData.length; i += 1) {
    const centered = (timeDomainData[i]! - 128) / 128;
    sumSq += centered * centered;
  }
  const rms =
    timeDomainData.length > 0 ? Math.sqrt(sumSq / timeDomainData.length) : 0;

  // 2. Band energies from frequencyData (0..255 normalized to 0..1)
  const hzPerBin = sampleRate / fftSize;
  const maxBin = Math.min(
    frequencyData.length - 1,
    Math.floor(10000 / hzPerBin)
  );
  const sibStart = Math.max(1, Math.floor(4000 / hzPerBin));
  const sibEnd = Math.min(frequencyData.length - 1, Math.ceil(8000 / hzPerBin));
  const burstStart = Math.max(1, Math.floor(2000 / hzPerBin));
  const burstEnd = Math.min(
    frequencyData.length - 1,
    Math.ceil(5000 / hzPerBin)
  );

  let totalSum = 0;
  let totalCount = 0;
  let peakVal = -1;
  let peakBin = 0;

  for (let b = 1; b <= maxBin; b += 1) {
    const v = frequencyData[b]! / 255;
    totalSum += v;
    totalCount += 1;
    if (v > peakVal) {
      peakVal = v;
      peakBin = b;
    }
  }

  let sibSum = 0;
  let sibCount = 0;
  for (let b = sibStart; b <= sibEnd; b += 1) {
    sibSum += frequencyData[b]! / 255;
    sibCount += 1;
  }

  let burstSum = 0;
  let burstCount = 0;
  for (let b = burstStart; b <= burstEnd; b += 1) {
    burstSum += frequencyData[b]! / 255;
    burstCount += 1;
  }

  const totalEnergy = totalCount > 0 ? totalSum / totalCount : 0;
  const sibilantEnergy = sibCount > 0 ? sibSum / sibCount : 0;
  const burstEnergy = burstCount > 0 ? burstSum / burstCount : 0;

  const eps = 0.004;
  return {
    timestampMs,
    rms,
    totalEnergy,
    sibilantEnergy,
    sibilantRatio: sibilantEnergy / (totalEnergy + eps),
    burstEnergy,
    burstRatio: burstEnergy / (totalEnergy + eps),
    peakFreqHz: Math.round(peakBin * hzPerBin),
  };
}

/**
 * Computes ambient room noise baseline from ~1s of silence frames.
 */
export function calibrateNoiseFloorFromFrames(
  frames: AcousticFrameMetrics[]
): NoiseFloorBaseline {
  if (frames.length === 0) return DEFAULT_NOISE_FLOOR;
  let rmsSum = 0;
  let sibSum = 0;
  let burstSum = 0;
  for (const f of frames) {
    rmsSum += f.rms;
    sibSum += f.sibilantEnergy;
    burstSum += f.burstEnergy;
  }
  const n = frames.length;
  return {
    calibrated: true,
    rmsFloor: Math.max(0.01, (rmsSum / n) * 1.35),
    sibilantFloor: Math.max(0.02, (sibSum / n) * 1.45),
    burstFloor: Math.max(0.025, (burstSum / n) * 1.45),
  };
}

/**
 * Analyzes a rolling buffer of acoustic frames to detect final-consonant energy
 * within the ~400ms trailing window right after the main vowel RMS peak.
 */
export function analyzeFinalConsonantTrail(
  frames: AcousticFrameMetrics[],
  baseline: NoiseFloorBaseline,
  targetCategory: FinalConsonantCategory
): FinalConsonantAnalysisResult {
  if (frames.length < 6) {
    return {
      hasSpeech: false,
      sibilantDetected: false,
      stopBurstDetected: false,
      matchedTarget: false,
      confidence: 0,
      peakSibilantRatio: 0,
      peakBurstJump: 0,
      headlineVi: 'Đang lắng nghe...',
      detailVi: 'Hãy đọc to, rõ 1 từ ở khoảng cách 15–25 cm so với micro.',
    };
  }

  // 1. Find main vowel energy peak (highest RMS frame above speech threshold)
  const speechThreshold = Math.max(0.045, baseline.rmsFloor * 2.3);
  let vowelPeakIdx = -1;
  let maxRms = 0;
  for (let i = 0; i < frames.length; i += 1) {
    if (frames[i]!.rms > maxRms) {
      maxRms = frames[i]!.rms;
      vowelPeakIdx = i;
    }
  }

  if (vowelPeakIdx < 0 || maxRms < speechThreshold) {
    return {
      hasSpeech: false,
      sibilantDetected: false,
      stopBurstDetected: false,
      matchedTarget: false,
      confidence: 0,
      peakSibilantRatio: 0,
      peakBurstJump: 0,
      headlineVi: 'Chưa ghi nhận đủ âm lượng nguyên âm',
      detailVi: 'Nói gần micro hơn một chút hoặc bấm Hiệu chỉnh độ ồn phòng.',
    };
  }

  const peakTime = frames[vowelPeakIdx]!.timestampMs;

  // 2. Inspect trailing ~450ms window after the main vowel peak
  const trailFrames = frames.filter(
    (f, idx) =>
      idx >= vowelPeakIdx &&
      f.timestampMs >= peakTime + 25 &&
      f.timestampMs <= peakTime + 460
  );

  if (trailFrames.length < 2) {
    return {
      hasSpeech: true,
      sibilantDetected: false,
      stopBurstDetected: false,
      matchedTarget: false,
      confidence: 15,
      peakSibilantRatio: 0,
      peakBurstJump: 0,
      headlineVi: 'Đang chờ đuôi từ hoàn tất...',
      detailVi: 'Giữ hơi thêm nửa giây để cảm biến quét cửa sổ 400 ms cuối từ.',
    };
  }

  // 3. Sibilant detection (4-8 kHz sustained high-freq ratio above calibrated floor)
  let peakSibilantRatio = 0;
  let sibilantHits = 0;
  const sibEnergyMin = Math.max(0.075, baseline.sibilantFloor * 1.9);

  for (const f of trailFrames) {
    if (f.sibilantEnergy >= sibEnergyMin && f.sibilantRatio >= 1.12) {
      sibilantHits += 1;
    }
    if (f.sibilantRatio > peakSibilantRatio) {
      peakSibilantRatio = f.sibilantRatio;
    }
  }
  const sibilantDetected = sibilantHits >= 2 || (sibilantHits >= 1 && peakSibilantRatio >= 1.38);

  // 4. Stop Transient Burst detection (2-5 kHz: brief dip/closure followed by sharp jump)
  let minPreBurstEnergy = Number.POSITIVE_INFINITY;
  let peakBurstJump = 0;
  let dipSeen = false;
  const burstEnergyMin = Math.max(0.085, baseline.burstFloor * 1.85);
  const vowelBurstBaseline = frames[vowelPeakIdx]!.burstEnergy;

  for (let i = 0; i < trailFrames.length; i += 1) {
    const f = trailFrames[i]!;
    // Track closure dip (energy drops significantly below vowel or recent minimum)
    if (
      f.burstEnergy < Math.max(vowelBurstBaseline * 0.72, baseline.burstFloor * 1.4) ||
      f.rms < maxRms * 0.48
    ) {
      dipSeen = true;
    }
    if (f.burstEnergy < minPreBurstEnergy) {
      minPreBurstEnergy = f.burstEnergy;
    }
    if (dipSeen && i > 0) {
      const jump = f.burstEnergy - minPreBurstEnergy;
      if (jump > peakBurstJump && f.burstEnergy >= burstEnergyMin) {
        peakBurstJump = jump;
      }
    }
  }

  // Also detect immediate sharp step jump between consecutive frames in 2-5 kHz
  for (let i = 1; i < trailFrames.length; i += 1) {
    const prev = trailFrames[i - 1]!;
    const curr = trailFrames[i]!;
    const stepJump = curr.burstEnergy - prev.burstEnergy;
    if (stepJump > peakBurstJump && curr.burstEnergy >= burstEnergyMin) {
      peakBurstJump = stepJump;
    }
  }

  const stopBurstDetected =
    peakBurstJump >= Math.max(0.055, baseline.burstFloor * 1.15);

  const matchedTarget =
    targetCategory === 'sibilant' ? sibilantDetected : stopBurstDetected;

  const rawConfidence =
    targetCategory === 'sibilant'
      ? Math.min(100, Math.round((peakSibilantRatio / 1.6) * 85 + (sibilantHits >= 2 ? 15 : 0)))
      : Math.min(100, Math.round((peakBurstJump / 0.14) * 90 + (dipSeen ? 10 : 0)));

  if (targetCategory === 'sibilant' && sibilantDetected) {
    return {
      hasSpeech: true,
      sibilantDetected,
      stopBurstDetected,
      matchedTarget: true,
      confidence: Math.max(72, rawConfidence),
      peakSibilantRatio: Number(peakSibilantRatio.toFixed(2)),
      peakBurstJump: Number(peakBurstJump.toFixed(3)),
      headlineVi: '✅ Bắt được âm xì cuối (/s, z, ʃ/)',
      detailVi: `Năng lượng dải 4–8 kHz đạt tỷ số ${peakSibilantRatio.toFixed(2)}x vượt ngưỡng phòng — âm xì cuối rõ nét!`,
    };
  }

  if (targetCategory === 'stop' && stopBurstDetected) {
    return {
      hasSpeech: true,
      sibilantDetected,
      stopBurstDetected,
      matchedTarget: true,
      confidence: Math.max(72, rawConfidence),
      peakSibilantRatio: Number(peakSibilantRatio.toFixed(2)),
      peakBurstJump: Number(peakBurstJump.toFixed(3)),
      headlineVi: '✅ Bắt được âm bật cuối (/t, d, k, p/)',
      detailVi: `Phát hiện xung bật năng lượng +${Math.round(peakBurstJump * 100)}% ở dải 2–5 kHz sau điểm ngừng đóng âm!`,
    };
  }

  return {
    hasSpeech: true,
    sibilantDetected,
    stopBurstDetected,
    matchedTarget: false,
    confidence: Math.min(58, rawConfidence),
    peakSibilantRatio: Number(peakSibilantRatio.toFixed(2)),
    peakBurstJump: Number(peakBurstJump.toFixed(3)),
    headlineVi:
      targetCategory === 'sibilant'
        ? '⚠️ Chưa bắt rõ dải xì 4–8 kHz ở cuối từ'
        : '⚠️ Chưa thấy xung bật 2–5 kHz ở cuối từ',
    detailVi:
      targetCategory === 'sibilant'
        ? 'Thử đẩy hơi nhẹ kéo dài thêm 1 nhịp ở đuôi /s, z, ʃ/ ngay sau nguyên âm.'
        : 'Thử đóng hơi 1 khoảnh khắc ngắn rồi bật nhẹ đầu lưỡi / môi ở cuối từ.',
  };
}
