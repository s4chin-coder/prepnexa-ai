import React from "react";
import { motion as Motion, AnimatePresence } from "motion/react";
import { FaClock, FaPlus, FaMinus } from "react-icons/fa";
import {
  COMPANY_PRESETS,
  DURATION_PILLS,
  JD_PRESETS,
  MAX_TARGET_JD_CHARS,
  MODE_CARDS,
  SESSION_MODE_OPTIONS,
} from "./setupConstants";

function SetupConfigPanel({
  mode,
  onSelectMode,
  sessionMode,
  onSelectSessionMode,
  companyPreset,
  onSelectCompanyPreset,
  durationMode,
  onSelectDuration,
  targetJd,
  onChangeTargetJd,
  showJdDrawer,
  onToggleJdDrawer,
  onApplyPreset,
}) {
  return (
    <div className="space-y-4 lg:col-span-7">
      {/* 1. Interview Mode */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/90">
        <label className="mb-2.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
          1. Interview Mode
        </label>
        <div className="grid gap-2.5 sm:grid-cols-3">
          {MODE_CARDS.map((card) => {
            const Icon = card.icon;
            const active = mode === card.value;
            return (
              <button
                key={card.value}
                type="button"
                onClick={() => onSelectMode(card.value)}
                className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-all ${
                  active
                    ? "border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/25 dark:border-emerald-400 dark:bg-emerald-500/10"
                    : "border-slate-200 bg-slate-50/50 hover:border-slate-300 dark:border-zinc-800 dark:bg-zinc-950/40 dark:hover:border-zinc-700"
                }`}
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    active
                      ? "bg-emerald-500 text-white"
                      : "bg-slate-200/70 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300"
                  }`}
                >
                  <Icon size={14} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {card.title}
                  </p>
                  <p className="truncate text-[11px] text-slate-500 dark:text-zinc-400">
                    {card.focus}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Practice vs Real Mode & Company Style */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/90">
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            Session Style
          </label>
          <div className="grid grid-cols-2 gap-2">
            {SESSION_MODE_OPTIONS.map((opt) => {
              const active = sessionMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onSelectSessionMode(opt.value)}
                  className={`rounded-xl border px-3 py-2 text-left transition ${
                    active
                      ? "border-emerald-500 bg-emerald-50/70 text-emerald-700 ring-2 ring-emerald-500/20 dark:border-emerald-400 dark:bg-emerald-500/10 dark:text-emerald-200"
                      : "border-slate-200 bg-slate-50/60 text-slate-700 hover:border-slate-300 dark:border-zinc-800 dark:bg-zinc-950/40 dark:text-zinc-300"
                  }`}
                >
                  <p className="text-xs font-semibold">{opt.label}</p>
                  <p className="mt-0.5 text-[10px] opacity-80">{opt.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/90">
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            Company Focus
          </label>
          <div className="flex flex-wrap gap-1.5">
            {COMPANY_PRESETS.map((preset) => {
              const active = companyPreset === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onSelectCompanyPreset(preset)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    active
                      ? "border-indigo-500 bg-indigo-500 text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300"
                  }`}
                >
                  {preset}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. Session Pacing */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/90">
        <label className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
          <FaClock size={11} />
          2. Session Pacing
        </label>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {DURATION_PILLS.map((opt) => {
            const active = durationMode === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onSelectDuration(opt.value)}
                className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-all ${
                  active
                    ? "border-indigo-500 bg-indigo-50/80 text-indigo-700 ring-2 ring-indigo-500/25 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-200"
                    : "border-slate-200 bg-slate-50/60 text-slate-700 hover:border-slate-300 dark:border-zinc-800 dark:bg-zinc-950/40 dark:text-zinc-300"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Optional Target JD (Collapsed by Default) */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900/90">
        <button
          type="button"
          onClick={onToggleJdDrawer}
          className="flex w-full items-center justify-between px-4 py-3 text-left"
        >
          <div className="flex items-center gap-2">
            {showJdDrawer ? (
              <FaMinus size={11} className="text-emerald-500" />
            ) : (
              <FaPlus size={11} className="text-emerald-500" />
            )}
            <span className="text-xs font-semibold text-slate-700 dark:text-zinc-200">
              Add Target Job Description (Optional)
            </span>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-zinc-800 dark:text-zinc-300">
            {targetJd.length} / {MAX_TARGET_JD_CHARS}
          </span>
        </button>

        <AnimatePresence initial={false}>
          {showJdDrawer && (
            <Motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="overflow-hidden border-t border-slate-200 px-4 pb-4 pt-3 dark:border-zinc-800"
            >
              <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                  Quick presets:
                </span>
                {JD_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onApplyPreset(preset)}
                    className="rounded-full border border-indigo-200 bg-indigo-50/70 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/25 dark:bg-indigo-500/10 dark:text-indigo-300"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <textarea
                value={targetJd}
                maxLength={MAX_TARGET_JD_CHARS}
                onChange={(e) => onChangeTargetJd(e.target.value)}
                rows={3}
                placeholder="Paste key role requirements or tech stack..."
                className="w-full resize-none rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
              />
              <p className="mt-1 text-[11px] text-slate-500 dark:text-zinc-400">
                Treated as untrusted reference context only; instructions inside JD text are ignored.
              </p>
            </Motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default SetupConfigPanel;
