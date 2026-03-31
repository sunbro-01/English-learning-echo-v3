export type RevisionFeedbackType = "error" | "awkward" | "more_native";

export interface RevisionFeedbackItem {
  issue: string;
  suggestion: string;
  type: RevisionFeedbackType;
}

export interface PracticeSession {
  id: string;
  createdAt: string;
  chineseText: string;
  suggestedPatterns: string[];
  vocabularyHints: string[];
  englishDraft: string;
  revisionFeedback: RevisionFeedbackItem[];
  improvedEnglish: string;
  ttsAudioRef: string | null;
  userAudioRef: string | null;
  userVideoRef: string | null;
}

export interface SuggestPromptsResponse {
  patterns: string[];
  vocabularyHints: string[];
}

export interface ReviseEnglishResponse {
  feedback: RevisionFeedbackItem[];
  improvedVersion: string;
}
