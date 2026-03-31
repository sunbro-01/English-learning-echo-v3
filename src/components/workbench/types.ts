import { RevisionFeedbackItem } from "@/lib/types";

export interface AiProviderOption {
  id: string;
  label: string;
  description: string;
  configured: boolean;
  supportsTts: boolean;
}

export type FeedbackByType = Record<RevisionFeedbackItem["type"], RevisionFeedbackItem[]>;
