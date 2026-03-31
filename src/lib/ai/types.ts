export interface StructuredGenerationParams {
  schemaName: string;
  schema: Record<string, unknown>;
  systemPrompt: string;
  userPrompt: string;
  model?: string;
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
  createSpeechAudio(input: string): Promise<SpeechGenerationResult>;
}

export interface AiProviderSummary {
  id: string;
  label: string;
  description: string;
  configured: boolean;
  supportsTts: boolean;
}
