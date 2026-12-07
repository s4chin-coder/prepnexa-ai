import React from "react";

function MicLevelBars({ level = 0, active = false }) {
  const thresholds = [10, 22, 38, 56, 75];
  return (
    <div className="flex h-5 items-end gap-1 px-1" aria-hidden="true">
      {thresholds.map((thresh, idx) => {
        const lit = active && level >= thresh;
        return (
          <span
            key={idx}
            style={{ height: `${6 + idx * 3}px` }}
            className={`w-1 rounded-full transition-colors duration-100 ${
              lit ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-700"
            }`}
          />
        );
      })}
    </div>
  );
}

export default MicLevelBars;
