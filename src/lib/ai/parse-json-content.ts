/** Parse model output that may be wrapped in ```json ... ``` fences. */
export function parseJsonContent(content: string): unknown {
  let s = content.trim();
  if (s.startsWith("```")) {
    s = s.replace(/^```(?:json)?\s*/i, "");
    const endFence = s.lastIndexOf("```");
    if (endFence !== -1) {
      s = s.slice(0, endFence).trim();
    }
  }
  return JSON.parse(s) as unknown;
}
