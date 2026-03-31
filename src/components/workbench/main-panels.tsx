"use client";

import { MediaRecorderCard } from "@/components/media-recorder-card";
import { PracticeSession, RevisionFeedbackItem } from "@/lib/types";

interface MainPanelsProps {
  session: PracticeSession;
  suggestState: "idle" | "loading" | "success" | "error";
  reviseState: "idle" | "loading" | "success" | "error";
  ttsState: "idle" | "loading" | "success" | "error";
  currentProviderSupportsTts: boolean;
  chineseSpeechSupported: boolean;
  chineseSpeechListening: boolean;
  chineseSpeechError: string | null;
  englishSpeechSupported: boolean;
  englishSpeechListening: boolean;
  onChineseSpeechToggle: () => void;
  onEnglishSpeechToggle: () => void;
  onChineseChange: (value: string) => void;
  onEnglishChange: (value: string) => void;
  onSuggest: () => void;
  onRevise: () => void;
  onGenerateTts: () => void;
  onInsertHint: (value: string) => void;
  onAudioRecorded: (value: string | null) => void;
  onVideoRecorded: (value: string | null) => void;
}

export function MainPanels(props: MainPanelsProps) {
  const feedbackByType = props.session.revisionFeedback.reduce<Record<RevisionFeedbackItem["type"], RevisionFeedbackItem[]>>(
    (acc, item) => {
      acc[item.type].push(item);
      return acc;
    },
    { error: [], awkward: [], more_native: [] },
  );

  return (
    <div className="space-y-6">
      <section className="panel rounded-[30px] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-ocean/70">第一步</p>
            <h2 className="section-title mt-2 text-2xl text-slate-900">先用中文记录今天</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={props.onChineseSpeechToggle}
              disabled={!props.chineseSpeechSupported}
              className="rounded-full border border-ocean/30 bg-white px-4 py-2 text-sm font-semibold text-ocean transition hover:border-ocean disabled:cursor-not-allowed disabled:opacity-40"
            >
              {props.chineseSpeechListening ? "结束语音输入" : "语音输入"}
            </button>
            <button
              type="button"
              onClick={props.onSuggest}
              disabled={!props.session.chineseText.trim() || props.suggestState === "loading"}
              className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#f76542] disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {props.suggestState === "loading" ? "生成中..." : "获取表达提示"}
            </button>
          </div>
        </div>
        <textarea
          value={props.session.chineseText}
          onChange={(event) => props.onChineseChange(event.target.value)}
          placeholder="例如：今天我见了一个很久没见的朋友，我们一起吃了晚饭，聊了很多最近的变化。"
          className="mt-5 min-h-[180px] w-full rounded-[26px] border border-slate-200 bg-white/90 px-5 py-4 text-base leading-7 text-slate-900 outline-none transition focus:border-accent focus:soft-ring"
        />
        {props.chineseSpeechError ? (
          <p className="mt-3 text-sm text-amber-700">{props.chineseSpeechError}</p>
        ) : null}
      </section>

      <section className="panel rounded-[30px] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-ocean/70">第二步</p>
            <h2 className="section-title mt-2 text-2xl text-slate-900">查看 AI 推荐的表达方式</h2>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            {props.session.suggestedPatterns.length ? "已生成" : "等待生成"}
          </span>
        </div>
        {props.session.suggestedPatterns.length ? (
          <div className="mt-5 grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="rounded-[24px] bg-sand/80 p-4">
              <p className="text-sm font-semibold text-slate-800">推荐句式</p>
              <div className="mt-3 flex flex-col gap-3">
                {props.session.suggestedPatterns.map((pattern) => (
                  <button
                    type="button"
                    key={pattern}
                    onClick={() => props.onInsertHint(pattern)}
                    className="rounded-[20px] border border-white/80 bg-white px-4 py-3 text-left text-sm leading-6 text-slate-700 transition hover:-translate-y-0.5 hover:border-accent/30"
                  >
                    {pattern}
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-[24px] bg-white p-4">
              <p className="text-sm font-semibold text-slate-800">词汇提示</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {props.session.vocabularyHints.map((word) => (
                  <button
                    type="button"
                    key={word}
                    onClick={() => props.onInsertHint(word)}
                    className="rounded-full border border-ocean/20 bg-ocean/5 px-3 py-2 text-sm font-medium text-ocean transition hover:border-ocean/40 hover:bg-ocean/10"
                  >
                    {word}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-5 rounded-[24px] border border-dashed border-slate-300 bg-white/60 px-5 py-6 text-sm leading-7 text-slate-500">
            输入中文内容后，这里会生成 3 到 5 个表达句式，以及 10 个可能会用到的英文词汇提示。
          </div>
        )}
      </section>

      <section className="panel rounded-[30px] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-ocean/70">第三步</p>
            <h2 className="section-title mt-2 text-2xl text-slate-900">开始写你的英文表达</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={props.onEnglishSpeechToggle}
              disabled={!props.englishSpeechSupported || !props.session.suggestedPatterns.length}
              className="rounded-full border border-ocean/30 bg-white px-4 py-2 text-sm font-semibold text-ocean transition hover:border-ocean disabled:cursor-not-allowed disabled:opacity-40"
            >
              {props.englishSpeechListening ? "结束语音输入" : "语音输入"}
            </button>
            <button
              type="button"
              onClick={props.onRevise}
              disabled={!props.session.englishDraft.trim() || props.reviseState === "loading"}
              className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {props.reviseState === "loading" ? "润色中..." : "获取修改建议"}
            </button>
          </div>
        </div>
        <textarea
          value={props.session.englishDraft}
          onChange={(event) => props.onEnglishChange(event.target.value)}
          disabled={!props.session.suggestedPatterns.length}
          placeholder="在这里输入你的英文表达..."
          className="mt-5 min-h-[180px] w-full rounded-[26px] border border-slate-200 bg-white/90 px-5 py-4 text-base leading-7 text-slate-900 outline-none transition focus:border-accent focus:soft-ring disabled:cursor-not-allowed disabled:bg-slate-100"
        />
        <p className="mt-3 text-sm leading-6 text-slate-500">
          你可以点击上方任一句式或词汇提示，把它们作为灵感放进英文草稿中。
        </p>
      </section>

      <section className="panel rounded-[30px] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-ocean/70">第四步</p>
            <h2 className="section-title mt-2 text-2xl text-slate-900">查看修改建议与自然表达版本</h2>
          </div>
          <button
            type="button"
            onClick={props.onGenerateTts}
            disabled={!props.session.improvedEnglish.trim() || props.ttsState === "loading" || !props.currentProviderSupportsTts}
            className="rounded-full border border-accent/30 bg-white px-4 py-2 text-sm font-semibold text-accent transition hover:border-accent hover:bg-accent/5 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {props.ttsState === "loading" ? "生成音频中..." : "生成朗读音频"}
          </button>
        </div>
        {!props.currentProviderSupportsTts ? (
          <div className="mt-4 rounded-[20px] bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-700">
            当前选择的模型暂不支持本项目的朗读音频能力。你可以继续使用它完成表达提示和英文润色；如果要测试朗读，请切换到支持 TTS 的模型。
          </div>
        ) : null}
        {props.session.improvedEnglish ? (
          <div className="mt-5 grid gap-5 xl:grid-cols-2">
            <div className="rounded-[24px] bg-white p-4">
              <p className="text-sm font-semibold text-slate-800">你的原始表达</p>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">{props.session.englishDraft}</p>
            </div>
            <div className="rounded-[24px] bg-gradient-to-br from-ocean/10 to-white p-4">
              <p className="text-sm font-semibold text-slate-800">更自然的英文版本</p>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-800">{props.session.improvedEnglish}</p>
            </div>
          </div>
        ) : (
          <div className="mt-5 rounded-[24px] border border-dashed border-slate-300 bg-white/60 px-5 py-6 text-sm leading-7 text-slate-500">
            当 AI 完成修改后，这里会展示你的原始表达、逐条建议，以及更符合英文表达习惯的新版本。
          </div>
        )}
        {!!props.session.revisionFeedback.length && (
          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            {[
              { title: "优先修改", items: feedbackByType.error, tone: "bg-rose-50 text-rose-700" },
              { title: "表达不够自然", items: feedbackByType.awkward, tone: "bg-amber-50 text-amber-700" },
              { title: "可以更地道", items: feedbackByType.more_native, tone: "bg-emerald-50 text-emerald-700" },
            ].map((group) => (
              <div key={group.title} className="rounded-[24px] bg-white p-4">
                <div className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${group.tone}`}>{group.title}</div>
                <div className="mt-4 space-y-3">
                  {group.items.length ? (
                    group.items.map((item, index) => (
                      <div key={`${item.issue}-${index}`} className="rounded-[18px] bg-slate-50 p-3">
                        <p className="text-sm font-semibold text-slate-800">{item.issue}</p>
                        <p className="mt-2 text-sm leading-6 text-slate-600">{item.suggestion}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-slate-400">这一类目前没有内容。</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        {props.session.ttsAudioRef ? (
          <div className="mt-5 rounded-[24px] border border-slate-200 bg-white p-4">
            <p className="text-sm font-semibold text-slate-800">收听润色后的英文朗读</p>
            <audio controls className="mt-3 w-full">
              <source src={props.session.ttsAudioRef} type="audio/mpeg" />
            </audio>
          </div>
        ) : null}
      </section>

      <section className="panel rounded-[30px] p-5 sm:p-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-ocean/70">第五步</p>
          <h2 className="section-title mt-2 text-2xl text-slate-900">用录音和录像练习开口表达</h2>
        </div>
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <MediaRecorderCard
            kind="audio"
            label="录音跟读练习"
            helperText="把润色后的英文读出来，录下自己的声音，回放并导出到本地。"
            onRecorded={props.onAudioRecorded}
          />
          <MediaRecorderCard
            kind="video"
            label="录像表达练习"
            helperText="录下你的口语表达和状态，方便回看自己的发音、节奏和表达感受。"
            onRecorded={props.onVideoRecorded}
          />
        </div>
      </section>
    </div>
  );
}
