import { AiProvider, ClientAiCredentials, SpeechGenerationResult, StructuredGenerationParams } from "@/lib/ai/types";

const MOCK_AUDIO_BASE64 =
  "SUQzBAAAAAAAF1RTU0UAAAAPAAADTGF2ZjU4Ljc2LjEwMAAAAAAAAAAAAAAA//uQxAADBzQAP9AAAAANIAAAAAExBTUUzLjk4LjIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//uQxAAAKSxBTgAANAAAANIAAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//sQxAADwMQBPAAAANIAAAAA";

export const mockProvider: AiProvider = {
  name: "mock",
  isConfigured() {
    return true;
  },
  supportsTts() {
    return true;
  },
  async generateStructuredJson<T>({ schemaName, userPrompt }: StructuredGenerationParams): Promise<T> {
    if (schemaName === "english_diary_prompt_pack") {
      return {
        patterns: [
          "One of the best parts of my day was when...",
          "I did not expect today to turn out this way, but...",
          "What stayed with me most was that...",
          "I ended up realizing that...",
          "Looking back, it felt like a day when...",
        ],
        vocabularyHints: [
          "catch up 叙旧，聊近况",
          "run into 偶然遇见",
          "treat oneself 犒劳一下自己",
          "packed schedule 行程很满",
          "small talk 寒暄，闲聊",
          "a sense of relief 松了一口气的感觉",
          "overwhelmed 应接不暇的，压力大的",
          "heartwarming 让人觉得温暖的",
          "wrap up 结束，收尾",
          "make the most of 充分利用",
        ],
      } as T;
    }

    if (schemaName === "english_diary_revision") {
      const draftMarker = "English draft:\n";
      const draft = userPrompt.includes(draftMarker)
        ? userPrompt.split(draftMarker)[1]?.trim() || "I had a meaningful day."
        : "I had a meaningful day.";

      return {
        feedback: [
          {
            issue: "Tense and article usage",
            suggestion:
              "Check whether each event happened in the past and add articles like 'a' or 'the' where needed.",
            type: "error",
          },
          {
            issue: "Some phrasing feels translated from Chinese",
            suggestion:
              "Shorter clauses usually sound more natural in English, especially when describing feelings or daily events.",
            type: "awkward",
          },
          {
            issue: "You can make the story sound more personal",
            suggestion:
              "Add one emotional detail, such as how the meeting made you feel or what surprised you most.",
            type: "more_native",
          },
        ],
        improvedVersion: `Today was more meaningful than I expected. ${draft.charAt(0).toUpperCase()}${draft.slice(1)} I tried to describe the key moments more clearly and in a more natural English way, so the whole story now flows better and sounds closer to the way native speakers usually express this kind of experience.`,
      } as T;
    }

    throw new Error(`Mock provider does not support schema "${schemaName}".`);
  },
  async createSpeechAudio(_input: string, _credentials?: ClientAiCredentials): Promise<SpeechGenerationResult> {
    return {
      mimeType: "audio/mpeg",
      audioBase64: MOCK_AUDIO_BASE64,
    };
  },
};
