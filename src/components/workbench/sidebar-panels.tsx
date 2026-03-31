"use client";

import { memo } from "react";
import { formatCreatedAt } from "@/components/workbench/utils";
import { PracticeSession } from "@/lib/types";

interface SidebarPanelsProps {
  history: PracticeSession[];
  /** Opens full record detail (modal); use "在编辑器中打开" there to continue editing. */
  onOpenRecordDetail: (session: PracticeSession) => void;
}

export const SidebarPanels = memo(function SidebarPanels({ history, onOpenRecordDetail }: SidebarPanelsProps) {
  return (
    <aside className="space-y-6">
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
            <p className="mt-2 text-sm text-slate-500">
              点击一条记录可<strong className="font-semibold text-slate-700">查看完整内容</strong>
              ；在弹出窗口中可选择在编辑器里继续编辑。
            </p>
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
                onClick={() => onOpenRecordDetail(entry)}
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
          <p>演示模式无需联网大模型即可体验完整步骤；接入真实 API 后由对应厂商计费。</p>
          <p>录音和录像文件仅保存在你的设备本地，不会自动上传。</p>
        </div>
      </section>
    </aside>
  );
});
