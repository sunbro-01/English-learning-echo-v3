import { PracticeSession } from "@/lib/types";

/** Blob URLs saved in localStorage usually break after reload; clear so UI does not show broken players. */
export function stripEphemeralMediaRefs(session: PracticeSession): PracticeSession {
  const strip = (url: string | null) => (url?.startsWith("blob:") ? null : url);
  return {
    ...session,
    ttsAudioRef: strip(session.ttsAudioRef),
    userAudioRef: strip(session.userAudioRef),
    userVideoRef: strip(session.userVideoRef),
  };
}
