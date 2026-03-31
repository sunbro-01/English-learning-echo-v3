export function formatCreatedAt(value: string) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function mergeTranscript(current: string, transcript: string) {
  return current ? `${current.trim()} ${transcript}`.trim() : transcript.trim();
}
