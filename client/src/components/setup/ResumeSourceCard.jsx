import React from "react";
import { FaCheckCircle, FaFileUpload, FaRegFileAlt } from "react-icons/fa";

function ResumeSourceCard({
  resumeId,
  resumePreview,
  useSavedResume,
  showPdfDropzone,
  onToggleDropzone,
  onToggleManual,
  role,
  onChangeRole,
  experience,
  onChangeExperience,
  fileInputRef,
  resumeFile,
  isDragging,
  onDragOver,
  onDragLeave,
  onDrop,
  onFileChange,
  onUploadResume,
  analyzing,
  analysisDone,
  uploadWarnings,
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/90">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
          Resume Source
        </span>

        <div className="flex items-center gap-1.5">
          {resumeId && (
            <button
              type="button"
              onClick={onToggleDropzone}
              className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              {showPdfDropzone ? "Hide Upload" : "Change PDF"}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleManual}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
              !useSavedResume || !resumeId
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                : "border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-zinc-700 dark:text-zinc-300"
            }`}
          >
            Manual Setup
          </button>
        </div>
      </div>

      {useSavedResume && resumeId && resumePreview && !showPdfDropzone ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 dark:border-emerald-500/25 dark:bg-emerald-500/10">
          <div className="flex items-start gap-2.5">
            <FaCheckCircle className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {resumePreview.role}
              </p>
              <p className="text-xs text-slate-600 dark:text-zinc-300">
                {resumePreview.experience?.summary}
              </p>
            </div>
          </div>

          {Array.isArray(resumePreview.skills) && resumePreview.skills.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {resumePreview.skills.slice(0, 5).map((skill, idx) => (
                <span
                  key={idx}
                  className="rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                >
                  {typeof skill === "string" ? skill : skill.name}
                </span>
              ))}
            </div>
          )}
        </div>
      ) : !useSavedResume && !showPdfDropzone ? (
        <div className="space-y-2.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-zinc-300">
              Target Role
            </label>
            <input
              type="text"
              value={role}
              onChange={(e) => onChangeRole(e.target.value)}
              placeholder="Backend Developer"
              className="w-full rounded-xl border border-slate-300 bg-slate-50/60 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-zinc-300">
              Experience
            </label>
            <input
              type="text"
              value={experience}
              onChange={(e) => onChangeExperience(e.target.value)}
              placeholder="Fresher / 2 Years"
              className="w-full rounded-xl border border-slate-300 bg-slate-50/60 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
            />
          </div>
        </div>
      ) : (
        <div>
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            className={`cursor-pointer rounded-xl border-2 border-dashed p-3.5 transition-all ${
              isDragging
                ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10"
                : "border-slate-300 bg-slate-50/70 hover:border-emerald-400 dark:border-zinc-700 dark:bg-zinc-950/40"
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-indigo-500 text-white ${
                    analyzing ? "animate-pulse" : ""
                  }`}
                >
                  {resumeFile ? <FaRegFileAlt size={14} /> : <FaFileUpload size={14} />}
                </div>
                <div className="min-w-0">
                  <p className="max-w-[160px] truncate text-xs font-semibold text-slate-900 dark:text-white">
                    {resumeFile ? resumeFile.name : "Drop PDF or browse"}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                    {analyzing ? "Parsing PDF..." : "PDF only • Max 5MB"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onUploadResume();
                }}
                disabled={!resumeFile || analyzing}
                className="shrink-0 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-black disabled:opacity-45 dark:bg-white dark:text-slate-900"
              >
                {analyzing ? "Parsing..." : analysisDone ? "Re-analyze" : "Analyze"}
              </button>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            hidden
            onChange={onFileChange}
          />
        </div>
      )}

      {uploadWarnings.length > 0 && (
        <div className="mt-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-200">
          {uploadWarnings.join(" ")}
        </div>
      )}
    </div>
  );
}

export default ResumeSourceCard;
