import React, { useEffect, useRef, useState } from "react";
import { FiArrowRight } from "react-icons/fi";
import axios from "axios";
import { ServerUrl } from "../App";
import { useDispatch, useSelector } from "react-redux";
import { setUserData } from "../redux/userSlice";
import { getApiErrorMessage } from "../utils/apiError";
import SetupConfigPanel from "./setup/SetupConfigPanel";
import {
  DURATION_PILLS,
  MAX_TARGET_JD_CHARS,
} from "./setup/setupConstants";
import ResumeSourceCard from "./setup/ResumeSourceCard";

function Step1Setup({ onStart }) {
  const { userData } = useSelector((state) => state.user);
  const dispatch = useDispatch();
  const fileInputRef = useRef(null);

  const [roleInput, setRoleInput] = useState(null);
  const [experienceInput, setExperienceInput] = useState(null);
  const [modeInput, setModeInput] = useState(null);
  const [sessionMode, setSessionMode] = useState("practice");
  const [companyPreset, setCompanyPreset] = useState("General");
  const [durationMode, setDurationMode] = useState("standard_30");
  const [targetJd, setTargetJd] = useState("");
  const [showJdDrawer, setShowJdDrawer] = useState(false);

  const [resumeFile, setResumeFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showPdfDropzone, setShowPdfDropzone] = useState(false);
  const [resumeId, setResumeId] = useState("");
  const [resumePreview, setResumePreview] = useState(null);
  const [useSavedResume, setUseSavedResume] = useState(false);
  const [uploadWarnings, setUploadWarnings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [projectsInput, setProjectsInput] = useState(null);
  const [skillsInput, setSkillsInput] = useState(null);
  const [analysisDone, setAnalysisDone] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");

  const role =
    roleInput ??
    userData?.role ??
    userData?.targetRole ??
    userData?.jobRole ??
    userData?.profile?.role ??
    "";

  const experience =
    experienceInput ??
    userData?.experience ??
    userData?.yearsOfExperience ??
    userData?.profile?.experience ??
    "";

  const mode =
    modeInput ??
    (["Technical", "HR", "Mixed"].includes(userData?.interviewMode)
      ? userData.interviewMode
      : "Technical");

  const skills =
    skillsInput ??
    (Array.isArray(userData?.skills) && userData.skills.length > 0 ? userData.skills : []);

  const projects =
    projectsInput ??
    (Array.isArray(userData?.projects) && userData.projects.length > 0 ? userData.projects : []);

  useEffect(() => {
    let active = true;
    const fetchLatestResume = async () => {
      try {
        const res = await axios.get(`${ServerUrl}/api/interview/resume/latest`, {
          withCredentials: true,
        });
        const latest = res?.data?.resume;
        if (!active || !latest?.resumeId) return;

        setResumeId(latest.resumeId);
        setResumePreview(latest.profilePreview || null);
        setUseSavedResume(true);
      } catch {
        // Ignore if user has no prior saved resume
      }
    };

    fetchLatestResume();
    return () => {
      active = false;
    };
  }, []);

  const validateAndSelectFile = (file) => {
    if (!file) return;
    const isPdf =
      file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setError("Only PDF resume files are supported.");
      return;
    }
    setError("");
    setResumeFile(file);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (!file) return;
    validateAndSelectFile(file);
    e.target.value = "";
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0] || null;
    validateAndSelectFile(file);
  };

  const handleUploadResume = async () => {
    if (!resumeFile || analyzing) return;

    setError("");
    setAnalyzing(true);
    setUploadWarnings([]);

    const formData = new FormData();
    formData.append("resume", resumeFile);

    try {
      const result = await axios.post(`${ServerUrl}/api/interview/resume`, formData, {
        withCredentials: true,
      });

      const newResumeId = result?.data?.resumeId || "";
      const preview = result?.data?.profilePreview || null;
      const warnings = Array.isArray(result?.data?.warnings) ? result.data.warnings : [];

      if (newResumeId && preview) {
        setResumeId(newResumeId);
        setResumePreview(preview);
        setUseSavedResume(true);
        setShowPdfDropzone(false);
        setRoleInput(preview.role || "");
        setExperienceInput(preview.experience?.summary || "");
        setSkillsInput(
          Array.isArray(preview.skills)
            ? preview.skills.map((s) => (typeof s === "string" ? s : s.name))
            : []
        );
        setProjectsInput(
          Array.isArray(preview.projects)
            ? preview.projects.map((p) => (typeof p === "string" ? p : p.name))
            : []
        );
      }

      setUploadWarnings(warnings);
      setAnalysisDone(true);
    } catch (err) {
      setError(getApiErrorMessage(err, "Resume analysis failed. Please try again."));
    } finally {
      setAnalyzing(false);
    }
  };

  const applyJdPreset = (preset) => {
    setTargetJd(preset.jd.slice(0, MAX_TARGET_JD_CHARS));
    if (!useSavedResume || !resumeId) {
      setRoleInput(preset.role);
      if (!experience.trim()) setExperienceInput("1-2 Years");
      setSkillsInput(preset.skills);
    }
  };

  const isValidObjectId = (val) =>
    typeof val === "string" && /^[0-9a-fA-F]{24}$/.test(val.trim());
  const hasValidResumeId = Boolean(useSavedResume && isValidObjectId(resumeId));

  const canStart =
    !loading &&
    (hasValidResumeId
      ? true
      : role.trim().length >= 2 && experience.trim().length >= 2);

  const handleStart = async () => {
    if (!canStart) return;

    setError("");
    setLoading(true);

    if (typeof window !== "undefined") {
      const cachedResumeId = localStorage.getItem("resumeId");
      if (cachedResumeId && !isValidObjectId(cachedResumeId)) {
        localStorage.removeItem("resumeId");
      }
    }

    const trimmedJd = targetJd.trim().slice(0, MAX_TARGET_JD_CHARS);
    const payload = hasValidResumeId
      ? {
          mode,
          durationMode,
          sessionMode,
          companyPreset,
          targetJd: trimmedJd,
          resumeId: resumeId.trim(),
        }
      : {
            mode,
            durationMode,
            sessionMode,
            companyPreset,
            targetJd: trimmedJd,
            manualSetup: {
              role: role.trim().slice(0, 100),
              experience: experience.trim().slice(0, 240),
              skills: (Array.isArray(skills) ? skills : [])
                .map((s) => (typeof s === "string" ? s.trim() : s?.name || ""))
                .filter(Boolean)
                .slice(0, 12),
              projects: (Array.isArray(projects) ? projects : [])
                .map((p) => (typeof p === "string" ? p.trim() : p?.name || ""))
                .filter(Boolean)
                .slice(0, 4),
            },
          };

    try {
      const result = await axios.post(`${ServerUrl}/api/interview/create`, payload, {
        withCredentials: true,
      });

      if (userData) {
        dispatch(
          setUserData({
            ...userData,
            interviewMode: mode,
            credits: result?.data?.creditsLeft ?? userData.credits,
          })
        );
      }

      onStart({
        ...result.data,
        userName: userData?.name || "Candidate",
      });
    } catch (err) {
      if (
        err?.response?.status === 404 &&
        err?.response?.data?.code === "RESUME_NOT_FOUND"
      ) {
        setResumeId("");
        setResumePreview(null);
        setUseSavedResume(false);
      }
      setError(getApiErrorMessage(err, "Unable to start the interview right now."));
    } finally {
      setLoading(false);
    }
  };

  const selectedPacingLabel =
    DURATION_PILLS.find((d) => d.value === durationMode)?.label || "30 Min Standard Round";

  return (
    <div className="mx-auto max-w-6xl">
      <div className="grid items-start gap-5 lg:grid-cols-12">
        <SetupConfigPanel
          mode={mode}
          onSelectMode={setModeInput}
          sessionMode={sessionMode}
          onSelectSessionMode={setSessionMode}
          companyPreset={companyPreset}
          onSelectCompanyPreset={setCompanyPreset}
          durationMode={durationMode}
          onSelectDuration={setDurationMode}
          targetJd={targetJd}
          onChangeTargetJd={setTargetJd}
          showJdDrawer={showJdDrawer}
          onToggleJdDrawer={() => setShowJdDrawer((prev) => !prev)}
          onApplyPreset={applyJdPreset}
        />

        <div className="space-y-4 lg:sticky lg:top-20 lg:col-span-5">
          <ResumeSourceCard
            resumeId={resumeId}
            resumePreview={resumePreview}
            useSavedResume={useSavedResume}
            showPdfDropzone={showPdfDropzone}
            onToggleDropzone={() => {
              setShowPdfDropzone((prev) => !prev);
              if (!useSavedResume) setUseSavedResume(true);
            }}
            onToggleManual={() => {
              setUseSavedResume((prev) => !prev);
              setShowPdfDropzone(false);
            }}
            role={role}
            onChangeRole={setRoleInput}
            experience={experience}
            onChangeExperience={setExperienceInput}
            fileInputRef={fileInputRef}
            resumeFile={resumeFile}
            isDragging={isDragging}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onFileChange={handleFileChange}
            onUploadResume={handleUploadResume}
            analyzing={analyzing}
            analysisDone={analysisDone}
            uploadWarnings={uploadWarnings}
          />

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/90">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-zinc-300">
              <span className="font-semibold">
                {mode} • {selectedPacingLabel}
              </span>
              <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                {useSavedResume && resumeId ? "Resume Ready" : "Manual Setup"} • Cost: 50 Credits
              </span>
            </div>

            <div className="mb-3 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-950/60">
              <span className="text-slate-600 dark:text-zinc-400">Your Credit Balance</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {userData?.credits ?? 0} Credits
              </span>
            </div>

            {error && (
              <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
                {error}
              </div>
            )}

            <button
              onClick={handleStart}
              disabled={!canStart}
              aria-label="Start Interview"
              className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-indigo-600 px-5 py-3.5 text-sm font-semibold text-white shadow-md transition hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Generating tailored questions..." : "Start Interview"}
              {!loading && (
                <FiArrowRight className="transition-transform group-hover:translate-x-1" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Step1Setup;
