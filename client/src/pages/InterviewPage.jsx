import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { ServerUrl } from "../App";
import Navbar from "../components/Navbar";
import Step1SetUp from "../components/Step1SetUp";
import Step2Interview from "../components/Step2Interview";
import Step3Report from "../components/Step3Report";

const LIVE_SESSION_KEY = "prepnexa_live_interview_id";

function InterviewPage() {
  const [step, setStep] = useState(1);
  const [interviewData, setInterviewData] = useState(null);
  const [hydrating, setHydrating] = useState(() => {
    if (typeof window === "undefined") return false;
    return Boolean(sessionStorage.getItem(LIVE_SESSION_KEY));
  });

  useEffect(() => {
    const savedId = sessionStorage.getItem(LIVE_SESSION_KEY);
    if (!savedId) return;

    let active = true;
    const hydrateSession = async () => {
      try {
        const res = await axios.get(`${ServerUrl}/api/interview/${savedId}`, {
          withCredentials: true,
        });
        const data = res?.data;
        if (!active) return;

        if (!data || data.isCompleted) {
          sessionStorage.removeItem(LIVE_SESSION_KEY);
          return;
        }

        setInterviewData(data);
        setStep(2);
      } catch {
        sessionStorage.removeItem(LIVE_SESSION_KEY);
      } finally {
        if (active) setHydrating(false);
      }
    };

    hydrateSession();
    return () => {
      active = false;
    };
  }, []);

  const steps = useMemo(
    () => [
      { id: 1, label: "1. Setup" },
      { id: 2, label: "2. Live Session" },
      { id: 3, label: "3. Report" },
    ],
    []
  );

  const isLiveStep = step === 2;

  return (
    <div
      className={`bg-slate-50 text-slate-900 dark:bg-[#090d16] dark:text-slate-100 ${
        isLiveStep ? "min-h-screen lg:flex lg:h-screen lg:flex-col lg:overflow-hidden" : "min-h-screen"
      }`}
    >
      <Navbar confirmLeave={isLiveStep} />

      {hydrating ? (
        <div className="flex min-h-[70vh] items-center justify-center px-4">
          <div className="rounded-2xl border border-slate-200 bg-white px-8 py-6 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
            <p className="text-sm font-semibold">Restoring your active interview session...</p>
          </div>
        </div>
      ) : isLiveStep ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <Step2Interview
            interviewData={interviewData}
            onFinish={(report) => {
              sessionStorage.removeItem(LIVE_SESSION_KEY);
              setInterviewData(report);
              setStep(3);
            }}
          />
        </div>
      ) : (
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6">
          {/* Slim Horizontal Stepper Bar (shown on Setup & Report) */}
          <div className="mb-5 flex h-14 items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
            <div className="flex items-center gap-2 sm:gap-4">
              {steps.map((item, idx) => {
                const isActive = step === item.id;
                const isCompleted = step > item.id;

                return (
                  <React.Fragment key={item.id}>
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold transition ${
                          isActive
                            ? "bg-emerald-500 text-white"
                            : isCompleted
                            ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                            : "bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                        }`}
                      >
                        {item.id}
                      </span>
                      <span
                        className={`text-xs font-semibold sm:text-sm ${
                          isActive
                            ? "text-slate-900 dark:text-white"
                            : isCompleted
                            ? "text-slate-700 dark:text-slate-300"
                            : "text-slate-400 dark:text-slate-500"
                        }`}
                      >
                        {item.label.replace(/^\d+\.\s*/, "")}
                      </span>
                    </div>
                    {idx < steps.length - 1 && (
                      <span className="text-xs text-slate-300 dark:text-slate-700">→</span>
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            <span className="hidden text-xs font-medium text-slate-500 sm:inline dark:text-slate-400">
              Step {step} of {steps.length}
            </span>
          </div>

          {step === 1 && (
            <Step1SetUp
              onStart={(data) => {
                if (data?.interviewId) {
                  sessionStorage.setItem(LIVE_SESSION_KEY, data.interviewId);
                }
                setInterviewData(data);
                setStep(2);
              }}
            />
          )}

          {step === 3 && <Step3Report report={interviewData} />}
        </div>
      )}
    </div>
  );
}

export default InterviewPage;
