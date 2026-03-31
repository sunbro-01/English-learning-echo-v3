"use client";

import { AiProviderOption } from "@/components/workbench/types";
import { StoredClientCredentials } from "@/components/ai-connection/client-credentials-storage";

interface AiConnectionPanelProps {
  providerOptions: AiProviderOption[];
  selectedProvider: string;
  providerLoading: boolean;
  storedCredentials: StoredClientCredentials;
  onStoredCredentialsChange: (next: StoredClientCredentials) => void;
  onSelectProvider: (providerId: string) => void;
}

export function AiConnectionPanel({
  providerOptions,
  selectedProvider,
  providerLoading,
  storedCredentials,
  onStoredCredentialsChange,
  onSelectProvider,
}: AiConnectionPanelProps) {
  const current = providerOptions.find((p) => p.id === selectedProvider) ?? null;
  const openaiOpt = providerOptions.find((p) => p.id === "openai");
  const deepseekOpt = providerOptions.find((p) => p.id === "deepseek");

  const needsOpenAiKey = selectedProvider === "openai" && openaiOpt && !openaiOpt.envConfigured;
  const needsDeepseekKey = selectedProvider === "deepseek" && deepseekOpt && !deepseekOpt.envConfigured;
  /** 服务端已配置时仍允许用户填写自己的 Key（请求里优先于环境变量）。 */
  const showOpenAiOverride = selectedProvider === "openai" && openaiOpt?.envConfigured;
  const showDeepseekOverride = selectedProvider === "deepseek" && deepseekOpt?.envConfigured;

  const hint =
    current?.id === "mock"
      ? "演示 · 无需 Key"
      : current?.supportsTts
        ? "在线 · 可朗读"
        : "在线 · 无朗读";

  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white px-4 py-3 shadow-sm sm:px-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
          <span className="shrink-0 text-sm font-medium text-slate-800">模型</span>
          <select
            value={selectedProvider}
            disabled={providerLoading || !providerOptions.length}
            onChange={(e) => onSelectProvider(e.target.value)}
            className="min-h-[2.25rem] min-w-[11rem] max-w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none transition focus:border-ocean/40 focus:ring-2 focus:ring-ocean/15 disabled:opacity-50"
          >
            {providerOptions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
                {!p.usable && p.id !== "mock" ? " · 需 Key" : ""}
              </option>
            ))}
          </select>
          {providerLoading ? <span className="text-xs text-slate-400">加载中…</span> : null}
        </div>
        <p className="text-[11px] text-slate-500 sm:text-right">{hint}</p>
      </div>

      {current && !current.usable && current.id !== "mock" ? (
        <p className="mt-2 text-xs text-amber-700">请填写下方 API Key，或改回演示模式。</p>
      ) : null}

      {openaiOpt?.envConfigured && selectedProvider === "openai" ? (
        <p className="mt-2 text-[11px] text-emerald-700">站点默认已配置 OpenAI（Vercel 环境变量）。下方可填自己的 Key 覆盖。</p>
      ) : null}
      {deepseekOpt?.envConfigured && selectedProvider === "deepseek" ? (
        <p className="mt-2 text-[11px] text-emerald-700">站点默认已配置 DeepSeek（Vercel 环境变量）。下方可填自己的 Key 覆盖。</p>
      ) : null}

      {needsOpenAiKey ? (
        <label className="mt-2 block">
          <span className="sr-only">OpenAI API Key</span>
          <input
            type="password"
            autoComplete="off"
            placeholder="OpenAI API Key（sk-…）"
            value={storedCredentials.openai}
            onChange={(e) => onStoredCredentialsChange({ ...storedCredentials, openai: e.target.value })}
            className="w-full max-w-lg rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-ocean/35 focus:bg-white"
          />
        </label>
      ) : null}

      {needsDeepseekKey ? (
        <label className="mt-2 block">
          <span className="sr-only">DeepSeek API Key</span>
          <input
            type="password"
            autoComplete="off"
            placeholder="DeepSeek API Key"
            value={storedCredentials.deepseek}
            onChange={(e) => onStoredCredentialsChange({ ...storedCredentials, deepseek: e.target.value })}
            className="w-full max-w-lg rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-ocean/35 focus:bg-white"
          />
        </label>
      ) : null}

      {showOpenAiOverride ? (
        <label className="mt-2 block">
          <span className="mb-1 block text-[11px] font-medium text-slate-600">使用自己的 OpenAI Key（可选）</span>
          <input
            type="password"
            autoComplete="off"
            placeholder="留空则使用站点默认；填写则优先用你的 Key"
            value={storedCredentials.openai}
            onChange={(e) => onStoredCredentialsChange({ ...storedCredentials, openai: e.target.value })}
            className="w-full max-w-lg rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-ocean/35 focus:bg-white"
          />
        </label>
      ) : null}

      {showDeepseekOverride ? (
        <label className="mt-2 block">
          <span className="mb-1 block text-[11px] font-medium text-slate-600">使用自己的 DeepSeek Key（可选）</span>
          <input
            type="password"
            autoComplete="off"
            placeholder="留空则使用站点默认；填写则优先用你的 Key"
            value={storedCredentials.deepseek}
            onChange={(e) => onStoredCredentialsChange({ ...storedCredentials, deepseek: e.target.value })}
            className="w-full max-w-lg rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-ocean/35 focus:bg-white"
          />
        </label>
      ) : null}

      <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
        浏览器里填的 Key 仅存在本机；请求会带上你的 Key（若有），否则用 Vercel 上的站点默认 Key；均由你的 Next 服务转发至厂商。
      </p>
    </section>
  );
}
