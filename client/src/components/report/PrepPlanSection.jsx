import React from "react";
import { FaBolt, FaCalendarAlt } from "react-icons/fa";

function PrepPlanSection({
  jdSkillGaps,
  placementPrepPlan,
  completedActions,
  onToggleAction,
}) {
  return (
    <>
      {jdSkillGaps.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/90">
          <div className="flex items-center gap-2">
            <FaBolt className="text-amber-500" />
            <h3 className="text-lg font-semibold">Target JD Skill Gaps</h3>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {jdSkillGaps.map((gap, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/50"
              >
                <div className="flex items-center justify-between">
                  <p className="font-semibold">{gap.skill}</p>
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold uppercase text-amber-700 dark:text-amber-300">
                    {gap.priority}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-5 text-slate-600 dark:text-zinc-400">
                  {gap.evidence}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {placementPrepPlan?.days?.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/90">
          <div className="flex items-center gap-2">
            <FaCalendarAlt className="text-emerald-500" />
            <h3 className="text-lg font-semibold">Interactive 7-Day Placement Plan</h3>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400">
            {placementPrepPlan.readinessSummary}
          </p>

          <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {placementPrepPlan.days.map((day) => (
              <div
                key={day.day}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/50"
              >
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Day {day.day}
                </span>
                <h4 className="mt-1 text-base font-semibold">{day.focus}</h4>
                <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-zinc-400">
                  {day.why}
                </p>
                <div className="mt-3 space-y-2">
                  {(day.actions || []).map((action, idx) => {
                    const checked = Boolean(completedActions[`${day.day}-${idx}`]);
                    return (
                      <label
                        key={idx}
                        className="flex cursor-pointer items-start gap-2 text-xs text-slate-700 dark:text-zinc-300"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onToggleAction(day.day, idx)}
                          className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                        />
                        <span className={checked ? "line-through opacity-60" : ""}>
                          {action}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

export default PrepPlanSection;
