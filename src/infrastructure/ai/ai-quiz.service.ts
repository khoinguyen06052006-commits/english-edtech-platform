import {
  AIQuizOutput,
  AIQuizOutputSchema,
  AiTutorRequestDTO,
  GeneratedQuestionItem,
  GenerateQuizRequestDTO,
  TargetGoal,
  TestLevel,
} from '@/application/dtos/ai-quiz.dto';
import { CEFRLevel, LearningGoal } from '@/core/entities/flashcard.entity';
import { QuizSkill } from '@/core/entities/quiz.entity';

export interface MappedQuizMetadata {
  goal: LearningGoal;
  skill: QuizSkill;
  cefrLevel: CEFRLevel;
  examTag: string | null;
}

export function mapConfiguratorToSchemaMetadata(
  targetGoal: TargetGoal,
  level: TestLevel
): MappedQuizMetadata {
  const cefrByLevel: Record<TestLevel, CEFRLevel> = {
    'Mất gốc': 'A1',
    'Trung cấp': 'B1',
    'Nâng cao': 'C1',
  };

  switch (targetGoal) {
    case 'IELTS':
      return {
        goal: 'exam_prep',
        skill: 'mixed',
        cefrLevel: cefrByLevel[level],
        examTag: 'IELTS',
      };
    case 'TOEIC':
      return {
        goal: 'exam_prep',
        skill: 'mixed',
        cefrLevel: cefrByLevel[level],
        examTag: 'TOEIC',
      };
    case 'Giao tiếp':
      return {
        goal: 'vocabulary',
        skill: 'vocabulary',
        cefrLevel: cefrByLevel[level],
        examTag: 'COMMUNICATION',
      };
    case 'Ngữ pháp':
      return {
        goal: 'grammar',
        skill: 'grammar',
        cefrLevel: cefrByLevel[level],
        examTag: 'GRAMMAR',
      };
  }
}

function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
  }
  return trimmed;
}

async function callGeminiJson(prompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const model = process.env.GEMINI_MODEL ?? 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.5,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${errText}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Gemini returned empty content');
  }
  return text;
}

async function callOpenAIJson(
  systemPrompt: string,
  userPrompt: string,
  expectJson: boolean
): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is not configured');
  }

  const model = process.env.OPENAI_MODEL ?? 'gpt-4o-mini';
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.5,
      ...(expectJson ? { response_format: { type: 'json_object' } } : {}),
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`OpenAI API error (${response.status}): ${errText}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error('OpenAI returned empty content');
  }
  return text;
}

const CURATED_QUESTION_BANK: GeneratedQuestionItem[] = [
  {
    questionType: 'multiple_choice',
    prompt: 'Hardly _____ the conference room when the keynote speech began.',
    options: [
      { id: 'A', text: 'I had entered' },
      { id: 'B', text: 'had I entered' },
      { id: 'C', text: 'did I entered' },
      { id: 'D', text: 'I entered' },
    ],
    correctOptionId: 'B',
    explanationVi:
      'Cấu trúc đảo ngữ: Hardly + had + S + V3/ed + when + S + V2/ed (Vừa mới... thì...).',
    grammarTopic: 'Inversion',
    vocabTarget: 'Hardly + had + S + V3/ed',
    vocabMeaningVi: 'Cấu trúc đảo ngữ: Vừa mới... thì...',
  },
  {
    questionType: 'fill_in_blank',
    prompt:
      'If the marketing team _____ (analyze) the survey earlier, they would have avoided the mistake.',
    hint: 'Câu điều kiện loại 3 (giả định trái ngược quá khứ)',
    acceptedAnswers: ['had analyzed', "'d analyzed", 'had analysed'],
    explanationVi:
      'Câu điều kiện loại 3 dùng quá khứ hoàn thành ở mệnh đề If: If + S + had + V3/ed.',
    grammarTopic: 'Conditionals',
    vocabTarget: 'If + S + had + V3/ed',
    vocabMeaningVi: 'Câu điều kiện loại 3 (giả định quá khứ)',
  },
  {
    questionType: 'multiple_choice',
    prompt:
      'Governments are taking urgent measures to _____ the impact of urban air pollution.',
    options: [
      { id: 'A', text: 'mitigate' },
      { id: 'B', text: 'exaggerate' },
      { id: 'C', text: 'provoke' },
      { id: 'D', text: 'overlook' },
    ],
    correctOptionId: 'A',
    explanationVi:
      '"mitigate" (/ˈmɪt.ɪ.ɡeɪt/) nghĩa là làm giảm nhẹ tác động xấu. Collocation chuẩn: mitigate the impact.',
    grammarTopic: 'Academic Vocabulary',
    vocabTarget: 'mitigate',
    vocabMeaningVi: 'làm giảm nhẹ, làm dịu bớt tác động xấu',
  },
  {
    questionType: 'fill_in_blank',
    prompt:
      'She insisted on _____ (submit) the quarterly report before 5 PM.',
    hint: 'Sau giới từ "on" dùng dạng động từ nào?',
    acceptedAnswers: ['submitting'],
    explanationVi:
      'Cụm động từ "insist on + V-ing" (khăng khăng làm gì). Sau giới từ luôn dùng danh động từ (Gerund).',
    grammarTopic: 'Gerund & Prepositions',
    vocabTarget: 'insist on + V-ing',
    vocabMeaningVi: 'khăng khăng, kiên quyết làm gì',
  },
  {
    questionType: 'multiple_choice',
    prompt:
      'Not until the audit was completed _____ the discrepancy in the budget.',
    options: [
      { id: 'A', text: 'did management discover' },
      { id: 'B', text: 'management discovered' },
      { id: 'C', text: 'had management discovered' },
      { id: 'D', text: 'management did discover' },
    ],
    correctOptionId: 'A',
    explanationVi:
      'Với "Not until + mệnh đề thời gian" đứng đầu câu, ta đảo ngữ ở mệnh đề chính phía sau: did + S + V(nguyên mẫu).',
    grammarTopic: 'Inversion',
    vocabTarget: 'Not until + clause + did + S + V',
    vocabMeaningVi: 'Mãi cho đến khi... thì mới...',
  },
  {
    questionType: 'multiple_choice',
    prompt:
      'Access to high-speed internet has become _____ across major metropolitan areas.',
    options: [
      { id: 'A', text: 'scarce' },
      { id: 'B', text: 'ubiquitous' },
      { id: 'C', text: 'reluctant' },
      { id: 'D', text: 'obsolete' },
    ],
    correctOptionId: 'B',
    explanationVi:
      '"ubiquitous" (/juːˈbɪk.wɪ.təs/) nghĩa là có mặt ở khắp mọi nơi, phổ biến rộng rãi.',
    grammarTopic: 'Academic Vocabulary',
    vocabTarget: 'ubiquitous',
    vocabMeaningVi: 'phổ biến ở khắp mọi nơi',
  },
  {
    questionType: 'fill_in_blank',
    prompt:
      'By the time the client arrives tomorrow, we _____ (finalize) the contract.',
    hint: 'Thì diễn tả hành động hoàn tất trước một mốc thời gian trong tương lai',
    acceptedAnswers: ['will have finalized', "'ll have finalized", 'will have finalised'],
    explanationVi:
      'Cụm "By the time + S + V(hiện tại đơn)" dùng với thì Tương lai hoàn thành: S + will have + V3/ed.',
    grammarTopic: 'Future Perfect',
    vocabTarget: 'By the time + Present Simple, will have + V3',
    vocabMeaningVi: 'Hoàn thành trước một mốc tương lai',
  },
  {
    questionType: 'multiple_choice',
    prompt:
      'Could you _____ me through the onboarding checklist one more time?',
    options: [
      { id: 'A', text: 'walk' },
      { id: 'B', text: 'run' },
      { id: 'C', text: 'drive' },
      { id: 'D', text: 'push' },
    ],
    correctOptionId: 'A',
    explanationVi:
      'Cụm từ giao tiếp công sở "walk someone through something" nghĩa là hướng dẫn ai từng bước một cách cặn kẽ.',
    grammarTopic: 'Workplace Communication',
    vocabTarget: 'walk someone through',
    vocabMeaningVi: 'hướng dẫn từng bước, giải thích cặn kẽ',
  },
  {
    questionType: 'fill_in_blank',
    prompt:
      'The new regulations apply _____ all full-time and remote employees.',
    hint: 'Giới từ đi với động từ "apply" khi mang nghĩa áp dụng cho đối tượng nào',
    acceptedAnswers: ['to'],
    explanationVi:
      'Cấu trúc "apply to + someone/something": áp dụng đối với ai hoặc cái gì.',
    grammarTopic: 'Prepositions',
    vocabTarget: 'apply to',
    vocabMeaningVi: 'áp dụng cho (ai / đối tượng nào)',
  },
  {
    questionType: 'multiple_choice',
    prompt:
      'We need to _____ a backup plan in case the venue is unavailable.',
    options: [
      { id: 'A', text: 'come up with' },
      { id: 'B', text: 'look down on' },
      { id: 'C', text: 'get away with' },
      { id: 'D', text: 'put up with' },
    ],
    correctOptionId: 'A',
    explanationVi:
      '"come up with" nghĩa là nghĩ ra, đề xuất (ý tưởng, giải pháp, kế hoạch).',
    grammarTopic: 'Phrasal Verbs',
    vocabTarget: 'come up with',
    vocabMeaningVi: 'nghĩ ra, nảy ra (ý tưởng / kế hoạch)',
  },
  {
    questionType: 'multiple_choice',
    prompt:
      'Neither the project manager nor the engineers _____ aware of the server outage.',
    options: [
      { id: 'A', text: 'was' },
      { id: 'B', text: 'were' },
      { id: 'C', text: 'has been' },
      { id: 'D', text: 'is' },
    ],
    correctOptionId: 'B',
    explanationVi:
      'Với "Neither A nor B", động từ chia theo chủ ngữ gần nhất (B = "the engineers", số nhiều → dùng "were").',
    grammarTopic: 'Subject-Verb Agreement',
    vocabTarget: 'Neither A nor B + V(theo B)',
    vocabMeaningVi: 'Không A cũng không B (chia theo chủ ngữ B)',
  },
  {
    questionType: 'fill_in_blank',
    prompt:
      'Employees are encouraged to take _____ of the free language workshops.',
    hint: 'Cụm cố định: "take _____ of" (tận dụng)',
    acceptedAnswers: ['advantage'],
    explanationVi:
      'Collocation "take advantage of something" nghĩa là tận dụng lợi thế hoặc cơ hội nào đó.',
    grammarTopic: 'Collocations',
    vocabTarget: 'take advantage of',
    vocabMeaningVi: 'tận dụng cơ hội / lợi thế',
  },
];

function buildCuratedFallbackQuiz(
  input: GenerateQuizRequestDTO
): AIQuizOutput {
  const topicText = input.topic.trim() || input.targetGoal;
  const questions: GeneratedQuestionItem[] = [];

  for (let i = 0; i < input.questionCount; i++) {
    const template = CURATED_QUESTION_BANK[i % CURATED_QUESTION_BANK.length]!;
    if (i < CURATED_QUESTION_BANK.length) {
      questions.push(template);
    } else {
      questions.push({
        ...template,
        prompt: `[${topicText} #${i + 1}] ${template.prompt}`,
      });
    }
  }

  return {
    title: `${input.targetGoal} · ${topicText} (${input.level})`,
    description: `Bộ đề luyện tập ${input.questionCount} câu chủ đề ${topicText} dành cho trình độ ${input.level}.`,
    questions,
  };
}

export interface GenerateQuizResult {
  quiz: AIQuizOutput;
  provider: 'gemini' | 'openai' | 'curated_fallback';
}

export async function generateEnglishQuizWithAI(
  input: GenerateQuizRequestDTO
): Promise<GenerateQuizResult> {
  const topicText = input.topic.trim() || `${input.targetGoal} tổng hợp`;
  const mcCount = Math.ceil(input.questionCount * 0.7);
  const fibCount = input.questionCount - mcCount;

  const systemInstruction = `You are a Senior English Assessment Designer & EdTech AI Engineer.
Generate high-quality English practice tests strictly tailored to the user's configuration.
Always return valid JSON matching the exact schema requested, with natural, accurate Vietnamese explanations.`;

  const prompt = `Create an English test with EXACTLY ${input.questionCount} questions:
- Target Goal: ${input.targetGoal}
- Learner Level: ${input.level}
- Topic: ${topicText}
- Question mix: ${mcCount} multiple_choice (4 options A, B, C, D) and ${fibCount} fill_in_blank (1 blank shown as _____ in prompt).

Return ONLY JSON with this exact shape:
{
  "title": "Short clear title in Vietnamese/English",
  "description": "1-sentence description in Vietnamese",
  "questions": [
    {
      "questionType": "multiple_choice",
      "prompt": "Sentence with _____ or question stem in English",
      "passage": null,
      "options": [
        { "id": "A", "text": "..." },
        { "id": "B", "text": "..." },
        { "id": "C", "text": "..." },
        { "id": "D", "text": "..." }
      ],
      "correctOptionId": "B",
      "explanationVi": "Giải thích chi tiết bằng tiếng Việt dễ hiểu vì sao đáp án đúng và các đáp án khác sai",
      "grammarTopic": "Short grammar/vocab category",
      "vocabTarget": "Key word or grammar structure to memorize",
      "vocabMeaningVi": "Short Vietnamese meaning for flashcard"
    },
    {
      "questionType": "fill_in_blank",
      "prompt": "Sentence with _____ (base word hint if needed)",
      "passage": null,
      "hint": "Short grammar/context hint in Vietnamese",
      "acceptedAnswers": ["primary answer", "acceptable contraction/variant"],
      "explanationVi": "Giải thích chi tiết bằng tiếng Việt dễ hiểu",
      "grammarTopic": "Short grammar/vocab category",
      "vocabTarget": "Key word or grammar structure",
      "vocabMeaningVi": "Short Vietnamese meaning for flashcard"
    }
  ]
}`;

  const hasGemini = Boolean(process.env.GEMINI_API_KEY);
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY);

  if (!hasGemini && !hasOpenAI) {
    return {
      quiz: buildCuratedFallbackQuiz(input),
      provider: 'curated_fallback',
    };
  }

  try {
    const rawJson = hasGemini
      ? await callGeminiJson(`${systemInstruction}\n\n${prompt}`)
      : await callOpenAIJson(systemInstruction, prompt, true);

    const parsedJson = JSON.parse(stripMarkdownFences(rawJson));
    const validated = AIQuizOutputSchema.parse(parsedJson);

    // Ensure exact requested length even if LLM returns slightly more/fewer items
    let finalQuestions = validated.questions.slice(0, input.questionCount);
    if (finalQuestions.length < input.questionCount) {
      const fallback = buildCuratedFallbackQuiz(input);
      finalQuestions = [
        ...finalQuestions,
        ...fallback.questions.slice(
          0,
          input.questionCount - finalQuestions.length
        ),
      ];
    }

    return {
      quiz: {
        ...validated,
        questions: finalQuestions,
      },
      provider: hasGemini ? 'gemini' : 'openai',
    };
  } catch (error) {
    console.error('[AI Quiz Generation Fallback]', error);
    return {
      quiz: buildCuratedFallbackQuiz(input),
      provider: 'curated_fallback',
    };
  }
}

export async function askAiTutorForMistake(
  input: AiTutorRequestDTO
): Promise<{ reply: string; provider: 'gemini' | 'openai' | 'fallback' }> {
  const systemPrompt = `Bạn là Gia sư tiếng Anh AI tận tâm, giải thích súc tích, dễ hiểu bằng tiếng Việt.
Hãy trả lời câu hỏi tiếp nối của học viên về lỗi sai họ vừa gặp. Sử dụng ví dụ ngắn gọn và so sánh rõ ràng nếu cần.`;

  const contextBlock = [
    `Câu hỏi gốc: ${input.questionPrompt}`,
    `Đáp án học viên đã chọn/nhập: ${input.userAnswerText}`,
    `Đáp án đúng: ${input.correctAnswerText}`,
    input.grammarTopic ? `Chủ điểm: ${input.grammarTopic}` : '',
    input.baseExplanation ? `Giải thích ban đầu: ${input.baseExplanation}` : '',
    ...input.history.map(
      (msg) => `${msg.role === 'user' ? 'Học viên' : 'Gia sư'}: ${msg.content}`
    ),
    `Học viên hỏi thêm: ${input.userQuestion}`,
  ]
    .filter(Boolean)
    .join('\n');

  const hasGemini = Boolean(process.env.GEMINI_API_KEY);
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY);

  if (!hasGemini && !hasOpenAI) {
    return {
      provider: 'fallback',
      reply: [
        `Về thắc mắc "${input.userQuestion}":`,
        `Trong câu "${input.questionPrompt}", đáp án chuẩn là **${input.correctAnswerText}** thay vì "${input.userAnswerText}".`,
        input.baseExplanation
          ? `Quy tắc cốt lõi: ${input.baseExplanation}`
          : '',
        `(Lưu ý: Chưa phát hiện GEMINI_API_KEY hoặc OPENAI_API_KEY trong .env.local nên hệ thống đang trả lời theo ngữ cảnh mẫu.)`,
      ]
        .filter(Boolean)
        .join('\n\n'),
    };
  }

  try {
    if (hasGemini) {
      const apiKey = process.env.GEMINI_API_KEY!;
      const model = process.env.GEMINI_MODEL ?? 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: `${systemPrompt}\n\n${contextBlock}` }],
            },
          ],
          generationConfig: { temperature: 0.4 },
        }),
      });

      if (!response.ok) {
        throw new Error(`Gemini Tutor error: ${response.status}`);
      }
      const data = (await response.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) {
        return { reply: text.trim(), provider: 'gemini' };
      }
    }

    if (hasOpenAI) {
      const reply = await callOpenAIJson(systemPrompt, contextBlock, false);
      return { reply: reply.trim(), provider: 'openai' };
    }
  } catch (err) {
    console.error('[AI Tutor Error]', err);
  }

  return {
    provider: 'fallback',
    reply: `Với câu "${input.questionPrompt}", đáp án đúng là **${input.correctAnswerText}**. ${input.baseExplanation ?? ''}`,
  };
}
