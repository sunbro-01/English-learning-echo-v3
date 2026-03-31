"use client";

import { formatCreatedAt } from "@/components/workbench/utils";
import { PracticeSession } from "@/lib/types";

interface HistoryRecordModalProps {
  session: PracticeSession | null;
  onClose: () => void;
  onOpenInEditor: (session: PracticeSession) => void;
}

function formatFullDate(iso: string) {
  try {
    return new Intl.DateTimeFormat("zh-CN", {
      dateStyle: "full",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function HistoryRecordModal({ session, onClose, onOpenInEditor }: HistoryRecordModalProps) {
  if (!session) {
    return null;
  }

  const hasPatterns = session.suggestedPatterns.length > 0;
  const hasVocab = session.vocabularyHints.length > 0;
  const hasFeedback = session.revisionFeedback.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-record-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]"
        aria-label="关闭"
        onClick={onClose}
      />
      <div className="relative max-h-[min(90vh,720px)] w-full max-w-2xl overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-2xl">
        <div className="flex max-h-[min(90vh,720px)] flex-col">
          <div className="shrink-0 border-b border-slate-100 px-5 py-4 sm:px-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p id="history-record-title" className="text-lg font-semibold text-slate-900">
                  练习记录详情
                </p>
                <p className="mt-1 text-sm text-slate-500">{formatFullDate(session.createdAt)}</p>
                <p className="mt-0.5 text-xs text-slate-400">列表摘要：{formatCreatedAt(session.createdAt)}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="关闭"
              >
                <span className="text-xl leading-none">×</span>
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">
            <section className="space-y-6 text-sm leading-7 text-slate-700">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-ocean/80">中文日记</h3>
                <p className="mt-2 whitespace-pre-wrap rounded-[20px] bg-sand/60 px-4 py-3 text-slate-800">
                  {session.chineseText.trim() ? session.chineseText : "（无内容）"}
                </p>
              </div>

              {(hasPatterns || hasVocab) && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-ocean/80">AI 表达提示</h3>
                  {hasPatterns ? (
                    <ul className="mt-2 list-disc space-y-1 pl-5">
                      {session.suggestedPatterns.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  ) : null}
                  {hasVocab ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {session.vocabularyHints.map((w) => (
                        <span
                          key={w}
                          className="rounded-full border border-ocean/20 bg-ocean/5 px-3 py-1 text-xs text-ocean"
                        >
                          {w}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              )}

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-ocean/80">英文草稿</h3>
                <p className="mt-2 whitespace-pre-wrap rounded-[20px] border border-slate-100 bg-white px-4 py-3 text-slate-800">
                  {session.englishDraft.trim() ? session.englishDraft : "（无内容）"}
                </p>
              </div>

              {session.improvedEnglish.trim() ? (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-ocean/80">润色后的英文</h3>
                  <p className="mt-2 whitespace-pre-wrap rounded-[20px] bg-gradient-to-br from-ocean/10 to-white px-4 py-3 text-slate-900">
                    {session.improvedEnglish}
                  </p>
                </div>
              ) : null}

              {hasFeedback ? (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-ocean/80">修改建议</h3>
                  <ul className="mt-2 space-y-3">
                    {session.revisionFeedback.map((item, i) => (
                      <li key={`${item.issue}-${i}`} className="rounded-[18px] bg-slate-50 px-4 py-3">
                        <p className="font-semibold text-slate-800">{item.issue}</p>
                        <p className="mt-1 text-slate-600">{item.suggestion}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <p className="rounded-[16px] bg-slate-50 px-3 py-2 text-xs text-slate-500">
                录音、录像与朗读音频若来自本次浏览器会话，在刷新页面后可能无法从历史中回放；在编辑器中打开后可重新生成朗读或录制。
              </p>
            </section>
          </div>

          <div className="shrink-0 flex flex-col gap-2 border-t border-slate-100 bg-white px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              关闭
            </button>
            <button
              type="button"
              onClick={() => onOpenInEditor(session)}
              className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              在编辑器中打开
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
