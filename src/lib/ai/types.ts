/** Optional keys sent from the browser (stored locally; never committed). Server merges with env. */
export interface ClientAiCredentials {
  openai?: string;
  deepseek?: string;
}

export interface StructuredGenerationParams {
  schemaName: string;
  schema: Record<string, unknown>;
  systemPrompt: string;
  userPrompt: string;
  model?: string;
  /** When set, used instead of or in addition to process.env API keys. */
  credentials?: ClientAiCredentials;
}

export interface SpeechGenerationResult {
  mimeType: string;
  audioBase64: string;
}

export interface AiProvider {
  name: string;
  isConfigured(): boolean;
  supportsTts(): boolean;
  generateStructuredJson<T>(params: StructuredGenerationParams): Promise<T>;
  createSpeechAudio(input: string, credentials?: ClientAiCredentials): Promise<SpeechGenerationResult>;
}

export interface AiProviderSummary {
  id: string;
  label: string;
  description: string;
  /** True when the server process has the corresponding env API key. */
  envConfigured: boolean;
  supportsTts: boolean;
}
