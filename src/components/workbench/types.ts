import { RevisionFeedbackItem } from "@/lib/types";

export interface AiProviderOption {
  id: string;
  label: string;
  description: string;
  /** Server process has env API key for this vendor. */
  envConfigured: boolean;
  supportsTts: boolean;
  /** User can run requests (演示模式 / env key / pasted browser key). */
  usable: boolean;
}

export type FeedbackByType = Record<RevisionFeedbackItem["type"], RevisionFeedbackItem[]>;
