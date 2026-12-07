import React, { useState } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import AuthModel from "../components/AuthModel";

import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { motion as Motion } from "motion/react";

import {
  BsArrowRight,
  BsRobot,
  BsMic,
  BsClock,
  BsBarChart,
  BsFileEarmarkText,
  BsCheckCircleFill,
} from "react-icons/bs";

import hrImg from "../assets/HR.png";
import techImg from "../assets/tech.png";
import confidenceImg from "../assets/confi.png";
import creditImg from "../assets/credit.png";

function Home() {
  const { userData } = useSelector((state) => state.user);
  const [showAuth, setShowAuth] = useState(false);
  const navigate = useNavigate();

  const handleProtectedRoute = (path) => {
    if (!userData) {
      setShowAuth(true);
      return;
    }
    navigate(path);
  };

  const workflowSteps = [
    {
      icon: <BsFileEarmarkText size={19} />,
      step: "01",
      title: "Upload PDF or configure setup",
      desc: "Upload a text-based PDF resume once to extract cited p{page}-e{index} facts, or start with manual role setup.",
    },
    {
      icon: <BsMic size={19} />,
      step: "02",
      title: "Continuous Voice & Live Mic Studio",
      desc: "Speak naturally with live amplitude tracking, natural AI interviewer transitions, and instant mic/text switching.",
    },
    {
      icon: <BsBarChart size={19} />,
      step: "03",
      title: "Post-Interview Rewrites & 7-Day Plan",
      desc: "Unlock spoken rewrites, 4-dimension rubric scores, a 7-day prep plan, and credit-free retry drills after finishing.",
    },
  ];

  const capabilities = [
    {
      icon: <BsBarChart size={20} />,
      title: "Varied Campus Placement Tracks",
      desc: "Rotates across Resume Deep-Dive, Core CS (OS, DBMS, Networks, OOPs), DSA Complexity, and STAR Behavioral rounds.",
    },
    {
      icon: <BsRobot size={20} />,
      title: "Smart Adaptive Follow-Ups (2–3 max)",
      desc: "Probes missing complexity, trade-offs, or STAR results only when needed—never chaining repetitive follow-ups.",
    },
    {
      icon: <BsClock size={20} />,
      title: "End Interview Anytime",
      desc: "Stop early whenever you want and still receive rubric scores, spoken rewrites, and your 7-day prep plan.",
    },
    {
      icon: <BsMic size={20} />,
      title: "Post-Interview Spoken Rewrites",
      desc: "During the live session, focus purely on your conversation; review scores and first-person rewrites afterward.",
    },
  ];

  const interviewModes = [
    {
      img: techImg,
      badge: "Technical",
      badgeClass: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
      title: "Technical interview mode",
      desc: "Resume-cited architecture, Core CS fundamentals, and DSA complexity.",
    },
    {
      img: hrImg,
      badge: "HR",
      badgeClass: "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300",
      title: "HR & behavioral mode",
      desc: "STAR-structured teamwork, conflict resolution, ownership, and role-fit.",
    },
    {
      img: confidenceImg,
      badge: "Mixed",
      badgeClass: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
      title: "Mixed placement loop",
      desc: "Full rotation across Project, Core CS, Coding, Behavioral, and Role-Fit.",
    },
    {
      img: creditImg,
      badge: "Drills",
      badgeClass: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
      title: "Credit-free retry drills",
      desc: "Re-attempt your weakest evaluated question via voice or text at zero credit cost.",
    },
  ];

  return (
    <div className="min-h-screen overflow-hidden bg-slate-50 text-slate-900 transition-colors duration-300 dark:bg-[#090d16] dark:text-slate-100">
      <Navbar />

      <main className="px-6 pb-24 pt-6">
        <div className="mx-auto max-w-6xl">
          <section className="relative overflow-hidden pb-20 pt-6">
            <div className="pointer-events-none absolute -left-24 top-0 h-[380px] w-[380px] rounded-full bg-emerald-500/10 blur-3xl" />
            <div className="pointer-events-none absolute -right-24 bottom-0 h-[380px] w-[380px] rounded-full bg-indigo-500/10 blur-3xl" />

            <div className="grid items-center gap-12 lg:grid-cols-2">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-4 py-1.5 text-xs font-semibold text-emerald-700 shadow-sm dark:border-emerald-800/60 dark:bg-slate-900 dark:text-emerald-300">
                  <BsRobot size={13} />
                  AI-Powered Placement Coach
                </div>

                <Motion.h1
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45 }}
                  className="mt-6 max-w-2xl text-4xl font-bold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white"
                >
                  Practice like a real interview.{" "}
                  <span className="bg-gradient-to-r from-emerald-500 to-indigo-500 bg-clip-text text-transparent">
                    Improve like you have a mentor.
                  </span>
                </Motion.h1>

                <Motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.55 }}
                  className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg dark:text-slate-400"
                >
                  Have a natural, conversational Technical, HR, or Mixed interview grounded in your PDF resume, then review post-interview spoken rewrites and your 7-day prep plan.
                </Motion.p>

                <div className="mt-9 flex flex-wrap gap-3.5">
                  <Motion.button
                    onClick={() => handleProtectedRoute("/interview")}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-slate-900/10 transition hover:bg-black dark:bg-emerald-500 dark:text-slate-950 dark:shadow-emerald-500/20 dark:hover:bg-emerald-400"
                  >
                    Start placement session
                    <BsArrowRight size={15} />
                  </Motion.button>

                  <Motion.button
                    onClick={() => handleProtectedRoute("/history")}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="rounded-2xl border border-slate-300 bg-white px-7 py-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    View past reports
                  </Motion.button>
                </div>
              </div>

              <Motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="relative"
              >
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/5 dark:border-slate-800 dark:bg-slate-900/90 dark:shadow-black/40">
                  <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    </div>
                    <span className="rounded-full bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
                      Technical • 30 Min Standard Round
                    </span>
                  </div>

                  <div className="space-y-4 p-6">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                        Cited Question • [p1-e2]
                      </p>
                      <p className="mt-1.5 text-sm font-medium leading-6 text-slate-800 dark:text-slate-200">
                        In your Order Service, how did you ensure idempotency under concurrent retries?
                      </p>
                    </div>

                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-800/60 dark:bg-emerald-950/40">
                      <div className="flex items-center justify-between">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                          Post-Interview Spoken Rewrite
                        </p>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                          <BsCheckCircleFill size={11} /> 8.5/10
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-5 text-slate-700 dark:text-slate-200">
                        “I enforced a unique idempotency key per checkout request backed by a MongoDB unique index and atomic state transitions, keeping retries O(1) without duplicate charges.”
                      </p>
                    </div>
                  </div>
                </div>
              </Motion.div>
            </div>
          </section>

          <section className="py-20">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
                Workflow
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Three steps from PDF resume to placement readiness
              </h2>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {workflowSteps.map((item, index) => (
                <Motion.div
                  key={index}
                  whileHover={{ y: -3 }}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-emerald-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-emerald-500/40"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      {item.icon}
                    </div>
                    <span className="text-xs font-bold text-slate-400 dark:text-slate-500">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
                    {item.desc}
                  </p>
                </Motion.div>
              ))}
            </div>
          </section>

          <section className="py-16">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">
                Platform Capabilities
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Built for realistic placement preparation
              </h2>
            </div>

            <div className="mt-10 grid gap-5 md:grid-cols-2">
              {capabilities.map((item, index) => (
                <Motion.div
                  key={index}
                  whileHover={{ y: -2 }}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-indigo-500/40"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-indigo-600 dark:bg-slate-800 dark:text-indigo-400">
                      {item.icon}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-6 text-slate-600 dark:text-slate-400">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                </Motion.div>
              ))}
            </div>
          </section>

          <section className="pb-12 pt-10">
            <div className="mb-10 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
                Interview Modes
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Practice every round type
              </h2>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {interviewModes.map((m, index) => (
                <Motion.div
                  key={index}
                  whileHover={{ y: -2 }}
                  onClick={() => handleProtectedRoute("/interview")}
                  className="group flex cursor-pointer items-center justify-between rounded-2xl border border-slate-200 bg-white px-6 py-5 shadow-sm transition-all hover:border-emerald-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-emerald-500/40"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800">
                      <img src={m.img} alt={m.title} className="h-7 w-7 object-contain" />
                    </div>
                    <div>
                      <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${m.badgeClass}`}>
                        {m.badge}
                      </span>
                      <h3 className="mt-1 font-semibold text-slate-900 dark:text-white">
                        {m.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {m.desc}
                      </p>
                    </div>
                  </div>

                  <BsArrowRight className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-emerald-500" />
                </Motion.div>
              ))}
            </div>
          </section>
        </div>
      </main>

      {showAuth && <AuthModel onClose={() => setShowAuth(false)} />}
      <Footer />
    </div>
  );
}

export default Home;
