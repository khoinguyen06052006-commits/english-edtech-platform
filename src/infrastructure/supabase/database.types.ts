export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string | null;
          full_name: string | null;
          avatar_url: string | null;
          role: 'student' | 'admin';
          target_goal: 'IELTS' | 'TOEIC' | 'Giao tiếp';
          current_level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
          daily_word_goal: number;
          current_streak: number;
          longest_streak: number;
          last_study_date: string | null;
          timezone: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email?: string | null;
          full_name?: string | null;
          avatar_url?: string | null;
          role?: 'student' | 'admin';
          target_goal?: 'IELTS' | 'TOEIC' | 'Giao tiếp';
          current_level?: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
          daily_word_goal?: number;
          current_streak?: number;
          longest_streak?: number;
          last_study_date?: string | null;
          timezone?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          email?: string | null;
          full_name?: string | null;
          avatar_url?: string | null;
          role?: 'student' | 'admin';
          target_goal?: 'IELTS' | 'TOEIC' | 'Giao tiếp';
          current_level?: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
          daily_word_goal?: number;
          current_streak?: number;
          longest_streak?: number;
          last_study_date?: string | null;
          timezone?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      daily_study_logs: {
        Row: {
          id: string;
          user_id: string;
          study_date: string;
          cards_reviewed: number;
          quizzes_completed: number;
          avg_score: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          study_date: string;
          cards_reviewed?: number;
          quizzes_completed?: number;
          avg_score?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          cards_reviewed?: number;
          quizzes_completed?: number;
          avg_score?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      decks: {
        Row: {
          id: string;
          slug: string;
          title: string;
          description: string | null;
          goal: 'vocabulary' | 'grammar' | 'exam_prep';
          topic: string;
          cefr_level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2' | 'ALL';
          exam_tag: string | null;
          cover_image_url: string | null;
          cards_count: number;
          is_public: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          title: string;
          description?: string | null;
          goal: 'vocabulary' | 'grammar' | 'exam_prep';
          topic: string;
          cefr_level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2' | 'ALL';
          exam_tag?: string | null;
          cover_image_url?: string | null;
          cards_count?: number;
          is_public?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          slug?: string;
          title?: string;
          description?: string | null;
          goal?: 'vocabulary' | 'grammar' | 'exam_prep';
          topic?: string;
          cefr_level?: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2' | 'ALL';
          exam_tag?: string | null;
          cover_image_url?: string | null;
          is_public?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      cards: {
        Row: {
          id: string;
          deck_id: string;
          front_text: string;
          back_text: string;
          part_of_speech: string | null;
          ipa: string | null;
          example_sentence: string | null;
          example_translation: string | null;
          synonyms: string[];
          usage_note: string | null;
          audio_url: string | null;
          image_url: string | null;
          position: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          deck_id: string;
          front_text: string;
          back_text: string;
          part_of_speech?: string | null;
          ipa?: string | null;
          example_sentence?: string | null;
          example_translation?: string | null;
          synonyms?: string[];
          usage_note?: string | null;
          audio_url?: string | null;
          image_url?: string | null;
          position?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          deck_id?: string;
          front_text?: string;
          back_text?: string;
          part_of_speech?: string | null;
          ipa?: string | null;
          example_sentence?: string | null;
          example_translation?: string | null;
          synonyms?: string[];
          usage_note?: string | null;
          audio_url?: string | null;
          image_url?: string | null;
          position?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_card_progress: {
        Row: {
          id: string;
          user_id: string;
          card_id: string;
          deck_id: string;
          status: 'new' | 'learning' | 'review' | 'relearning' | 'mastered';
          repetitions: number;
          ease_factor: number;
          interval_days: number;
          last_quality: number | null;
          next_review_at: string;
          last_reviewed_at: string | null;
          total_reviews: number;
          lapse_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          card_id: string;
          deck_id: string;
          status?: 'new' | 'learning' | 'review' | 'relearning' | 'mastered';
          repetitions?: number;
          ease_factor?: number;
          interval_days?: number;
          last_quality?: number | null;
          next_review_at?: string;
          last_reviewed_at?: string | null;
          total_reviews?: number;
          lapse_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: 'new' | 'learning' | 'review' | 'relearning' | 'mastered';
          repetitions?: number;
          ease_factor?: number;
          interval_days?: number;
          last_quality?: number | null;
          next_review_at?: string;
          last_reviewed_at?: string | null;
          total_reviews?: number;
          lapse_count?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      quizzes: {
        Row: {
          id: string;
          slug: string;
          title: string;
          description: string | null;
          goal: 'vocabulary' | 'grammar' | 'exam_prep';
          skill: 'vocabulary' | 'grammar' | 'reading' | 'listening' | 'mixed';
          cefr_level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
          exam_tag: string | null;
          topic: string | null;
          deck_id: string | null;
          time_limit_seconds: number | null;
          pass_score_percent: number;
          questions_count: number;
          is_published: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          title: string;
          description?: string | null;
          goal: 'vocabulary' | 'grammar' | 'exam_prep';
          skill: 'vocabulary' | 'grammar' | 'reading' | 'listening' | 'mixed';
          cefr_level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
          exam_tag?: string | null;
          topic?: string | null;
          deck_id?: string | null;
          time_limit_seconds?: number | null;
          pass_score_percent?: number;
          questions_count?: number;
          is_published?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          slug?: string;
          title?: string;
          description?: string | null;
          goal?: 'vocabulary' | 'grammar' | 'exam_prep';
          skill?: 'vocabulary' | 'grammar' | 'reading' | 'listening' | 'mixed';
          cefr_level?: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
          exam_tag?: string | null;
          topic?: string | null;
          deck_id?: string | null;
          time_limit_seconds?: number | null;
          pass_score_percent?: number;
          is_published?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      questions: {
        Row: {
          id: string;
          quiz_id: string;
          question_type: 'multiple_choice' | 'fill_in_blank' | 'sentence_order';
          prompt: string;
          passage: string | null;
          audio_url: string | null;
          question_data: Json;
          correct_answer: Json;
          explanation: string | null;
          grammar_topic: string | null;
          points: number;
          order_index: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          quiz_id: string;
          question_type: 'multiple_choice' | 'fill_in_blank' | 'sentence_order';
          prompt: string;
          passage?: string | null;
          audio_url?: string | null;
          question_data: Json;
          correct_answer: Json;
          explanation?: string | null;
          grammar_topic?: string | null;
          points?: number;
          order_index?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          question_type?: 'multiple_choice' | 'fill_in_blank' | 'sentence_order';
          prompt?: string;
          passage?: string | null;
          audio_url?: string | null;
          question_data?: Json;
          correct_answer?: Json;
          explanation?: string | null;
          grammar_topic?: string | null;
          points?: number;
          order_index?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      quiz_attempts: {
        Row: {
          id: string;
          user_id: string;
          quiz_id: string;
          status: 'in_progress' | 'completed' | 'abandoned';
          earned_points: number;
          max_points: number;
          score_percent: number;
          is_passed: boolean;
          correct_count: number;
          wrong_count: number;
          time_spent_seconds: number;
          started_at: string;
          completed_at: string | null;
          answers: Json;
          wrong_answers: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          quiz_id: string;
          status?: 'in_progress' | 'completed' | 'abandoned';
          earned_points?: number;
          max_points?: number;
          score_percent?: number;
          is_passed?: boolean;
          correct_count?: number;
          wrong_count?: number;
          time_spent_seconds?: number;
          started_at?: string;
          completed_at?: string | null;
          answers?: Json;
          wrong_answers?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: 'in_progress' | 'completed' | 'abandoned';
          earned_points?: number;
          max_points?: number;
          score_percent?: number;
          is_passed?: boolean;
          correct_count?: number;
          wrong_count?: number;
          time_spent_seconds?: number;
          completed_at?: string | null;
          answers?: Json;
          wrong_answers?: Json;
          updated_at?: string;
        };
        Relationships: [];
      };
      reading_passages: {
        Row: {
          id: string;
          slug: string;
          title: string;
          title_vi: string;
          cefr_level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
          category:
            | 'short_story'
            | 'science_tech'
            | 'culture_travel'
            | 'psychology_mindset'
            | 'business_economics'
            | 'exam_prep';
          summary_vi: string;
          estimated_minutes: number;
          word_count: number;
          paragraphs: Json;
          vocabulary_notes: Json;
          grammar_highlights: Json;
          comprehension_questions: Json;
          is_public: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          title: string;
          title_vi: string;
          cefr_level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
          category:
            | 'short_story'
            | 'science_tech'
            | 'culture_travel'
            | 'psychology_mindset'
            | 'business_economics'
            | 'exam_prep';
          summary_vi?: string;
          estimated_minutes?: number;
          word_count?: number;
          paragraphs: Json;
          vocabulary_notes: Json;
          grammar_highlights: Json;
          comprehension_questions: Json;
          is_public?: boolean;
          created_at?: string;
        };
        Update: {
          slug?: string;
          title?: string;
          title_vi?: string;
          cefr_level?: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
          category?:
            | 'short_story'
            | 'science_tech'
            | 'culture_travel'
            | 'psychology_mindset'
            | 'business_economics'
            | 'exam_prep';
          summary_vi?: string;
          estimated_minutes?: number;
          word_count?: number;
          paragraphs?: Json;
          vocabulary_notes?: Json;
          grammar_highlights?: Json;
          comprehension_questions?: Json;
          is_public?: boolean;
        };
        Relationships: [];
      };
      user_reading_progress: {
        Row: {
          id: string;
          user_id: string;
          passage_id: string;
          status: 'in_progress' | 'completed';
          quiz_score: number | null;
          saved_words_count: number;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          passage_id: string;
          status?: 'in_progress' | 'completed';
          quiz_score?: number | null;
          saved_words_count?: number;
          completed_at?: string | null;
        };
        Update: {
          status?: 'in_progress' | 'completed';
          quiz_score?: number | null;
          saved_words_count?: number;
          completed_at?: string | null;
        };
        Relationships: [];
      };
      grammar_topics: {
        Row: {
          id: string;
          code: string;
          cefr_level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
          category: string;
          slug: string;
          title_en: string;
          title_vi: string;
          formula: string;
          explanation_vi: string;
          examples: Json;
          common_mistakes: string;
          exercises: Json;
          related_vocab_slugs: string[];
          position: number;
          is_public: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          cefr_level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
          category: string;
          slug: string;
          title_en: string;
          title_vi: string;
          formula: string;
          explanation_vi: string;
          examples?: Json;
          common_mistakes?: string;
          exercises?: Json;
          related_vocab_slugs?: string[];
          position?: number;
          is_public?: boolean;
          created_at?: string;
        };
        Update: {
          code?: string;
          cefr_level?: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
          category?: string;
          slug?: string;
          title_en?: string;
          title_vi?: string;
          formula?: string;
          explanation_vi?: string;
          examples?: Json;
          common_mistakes?: string;
          exercises?: Json;
          related_vocab_slugs?: string[];
          position?: number;
          is_public?: boolean;
        };
        Relationships: [];
      };
      user_grammar_progress: {
        Row: {
          id: string;
          user_id: string;
          topic_id: string;
          status: 'not_started' | 'learning' | 'mastered';
          best_score: number;
          attempts_count: number;
          last_practiced_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          topic_id: string;
          status?: 'not_started' | 'learning' | 'mastered';
          best_score?: number;
          attempts_count?: number;
          last_practiced_at?: string;
        };
        Update: {
          status?: 'not_started' | 'learning' | 'mastered';
          best_score?: number;
          attempts_count?: number;
          last_practiced_at?: string;
        };
        Relationships: [];
      };
      journal_entries: {
        Row: {
          id: string;
          user_id: string;
          prompt_date: string;
          cefr_level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
          prompt_text: string;
          target_words: string[];
          content: string;
          matched_words: string[];
          word_count: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          prompt_date?: string;
          cefr_level?: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
          prompt_text: string;
          target_words?: string[];
          content: string;
          matched_words?: string[];
          word_count?: number;
          created_at?: string;
        };
        Update: {
          prompt_date?: string;
          cefr_level?: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
          prompt_text?: string;
          target_words?: string[];
          content?: string;
          matched_words?: string[];
          word_count?: number;
        };
        Relationships: [];
      };
      user_quest_state: {
        Row: {
          user_id: string;
          quest_date: string;
          quests_progress: Json;
          chest_claimed_date: string | null;
          streak_freeze_tickets: number;
          unlocked_rewards: string[];
          updated_at: string;
        };
        Insert: {
          user_id: string;
          quest_date?: string;
          quests_progress?: Json;
          chest_claimed_date?: string | null;
          streak_freeze_tickets?: number;
          unlocked_rewards?: string[];
          updated_at?: string;
        };
        Update: {
          quest_date?: string;
          quests_progress?: Json;
          chest_claimed_date?: string | null;
          streak_freeze_tickets?: number;
          unlocked_rewards?: string[];
          updated_at?: string;
        };
        Relationships: [];
      };
      time_capsules: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          content: string;
          seal_color: 'crimson' | 'aurora' | 'antique' | 'midnight';
          created_at: string;
          unlock_at: string;
          opened_at: string | null;
          snapshot_stats: Json;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          content: string;
          seal_color?: 'crimson' | 'aurora' | 'antique' | 'midnight';
          created_at?: string;
          unlock_at: string;
          opened_at?: string | null;
          snapshot_stats?: Json;
        };
        Update: {
          title?: string;
          content?: string;
          seal_color?: 'crimson' | 'aurora' | 'antique' | 'midnight';
          unlock_at?: string;
          opened_at?: string | null;
          snapshot_stats?: Json;
        };
        Relationships: [];
      };
    };
    Views: {
      quiz_questions_public: {
        Row: {
          id: string;
          quiz_id: string;
          question_type: 'multiple_choice' | 'fill_in_blank' | 'sentence_order';
          prompt: string;
          passage: string | null;
          audio_url: string | null;
          question_data: Json;
          grammar_topic: string | null;
          points: number;
          order_index: number;
        };
        Relationships: [];
      };
    };
    Functions: {
      get_my_role: {
        Args: Record<PropertyKey, never>;
        Returns: string | null;
      };
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
