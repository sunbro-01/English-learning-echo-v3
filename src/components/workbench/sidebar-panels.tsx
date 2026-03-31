"use client";

import { AiProviderOption } from "@/components/workbench/types";
import { formatCreatedAt } from "@/components/workbench/utils";
import { PracticeSession } from "@/lib/types";

interface SidebarPanelsProps {
  providerOptions: AiProviderOption[];
  selectedProvider: string;
  providerLoading: boolean;
  history: PracticeSession[];
  onSelectProvider: (providerId: string) => void;
  onLoadSession: (session: PracticeSession) => void;
}

export function SidebarPanels({
  providerOptions,
  selectedProvider,
  providerLoading,
  history,
  onSelectProvider,
  onLoadSession,
}: SidebarPanelsProps) {
  const currentProvider =
    providerOptions.find((provider) => provider.id === selectedProvider) || null;

  return (
    <aside className="space-y-6">
      <section className="panel rounded-[30px] p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-ocean/70">
              模型设置
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              在这里切换当前使用的 AI 提供方。切换后，表达提示、润色和朗读都会使用新的模型。
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            {providerLoading ? "加载中" : "可切换"}
          </span>
        </div>

        {currentProvider ? (
          <div className="mt-4 rounded-[22px] border border-accent/20 bg-accent/10 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
              当前模型
            </p>
            <p className="mt-2 text-lg font-semibold text-slate-900">
              {currentProvider.label}
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {currentProvider.description}
            </p>
          </div>
        ) : null}

        <div className="mt-4 space-y-3">
          {providerOptions.map((provider) => {
            const isSelected = provider.id === selectedProvider;

            return (
              <button
                key={provider.id}
                type="button"
                disabled={!provider.configured || providerLoading}
                onClick={() => onSelectProvider(provider.id)}
                className={`w-full rounded-[22px] border p-4 text-left transition ${
                  isSelected
                    ? "border-accent/50 bg-accent/10"
                    : "border-slate-200 bg-white hover:border-accent/30"
                } disabled:cursor-not-allowed disabled:opacity-50`}
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-900">{provider.label}</p>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <span
                      className={`rounded-full px-2 py-1 text-[11px] font-semibold ${
                        provider.configured
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {provider.configured ? (isSelected ? "当前使用" : "可用") : "未配置"}
                    </span>
                    {!provider.supportsTts ? (
                      <span className="rounded-full bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-700">
                        不支持朗读音频
                      </span>
                    ) : null}
                  </div>
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-600">{provider.description}</p>
              </button>
            );
          })}
        </div>

        <div className="mt-4 rounded-[22px] bg-slate-50 p-4 text-sm leading-7 text-slate-600">
          <p>如果某个模型显示“未配置”，说明当前环境里还没有为它准备好所需的 API Key。</p>
          <p>当前版本会优先使用你在这里选中的模型；如果没有可用真实模型，建议先用 Mock 模式体验流程。</p>
          <p>如果你要测试真实接口，建议在 `.env.local` 中填写 `OPENAI_API_KEY`，并把 `AI_PROVIDER` 设为 `auto` 或 `openai`。</p>
        </div>
      </section>

      <section className="panel rounded-[30px] p-5">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-ocean/70">练习流程</p>
        <div className="mt-4 space-y-3">
          {[
            "先用中文写下今天发生的事情，也可以直接语音输入。",
            "生成句式建议和词汇提示，帮助你组织英文表达。",
            "开始输入英文，可以打字，也可以尝试语音输入。",
            "查看 AI 给出的修改建议和更自然的英文版本。",
            "收听朗读，完成录音或录像练习，并导出到本地。",
          ].map((item, index) => (
            <div key={item} className="flex gap-3 rounded-[22px] bg-white/80 p-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ocean text-sm font-semibold text-white">
                {index + 1}
              </span>
              <p className="text-sm leading-6 text-slate-600">{item}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="panel rounded-[30px] p-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-ocean/70">
              练习记录
            </p>
            <p className="mt-2 text-sm text-slate-500">这里会显示保存在当前浏览器中的最近练习。</p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            {history.length}
          </span>
        </div>

        <div className="mt-4 space-y-3">
          {history.length ? (
            history.map((entry) => (
              <button
                type="button"
                key={entry.id}
                onClick={() => onLoadSession(entry)}
                className="w-full rounded-[22px] border border-slate-200 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-accent/40"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-900">
                    {formatCreatedAt(entry.createdAt)}
                  </p>
                  <span className="rounded-full bg-slate-100 px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                    {entry.improvedEnglish ? "已完成" : "草稿"}
                  </span>
                </div>
                <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">
                  {entry.chineseText}
                </p>
              </button>
            ))
          ) : (
            <div className="rounded-[22px] border border-dashed border-slate-300 bg-white/60 px-4 py-6 text-sm leading-7 text-slate-500">
              当你保存练习后，这里会显示最近的练习记录，方便你回看和继续编辑。
            </div>
          )}
        </div>
      </section>

      <section className="panel rounded-[30px] p-5">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-ocean/70">
          当前说明
        </p>
        <div className="mt-4 space-y-3 text-sm leading-7 text-slate-600">
          <p>语音输入优先调用浏览器原生能力，不支持时也可以直接打字完成练习。</p>
          <p>如果没有配置真实 API Key，系统会自动切换到 Mock 模式，方便你先体验完整流程。</p>
          <p>录音和录像文件仅保存在你的设备本地，不会自动上传。</p>
        </div>
      </section>
    </aside>
  );
}
