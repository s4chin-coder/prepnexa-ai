import React, { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { motion as Motion } from "motion/react";
import { BsRobot, BsCoin, BsMoonStars, BsSun } from "react-icons/bs";
import { HiOutlineLogout } from "react-icons/hi";
import { FaUserAstronaut, FaHistory } from "react-icons/fa";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { ServerUrl } from "../App";
import { clearAuthToken } from "../utils/serverUrl";
import { setUserData } from "../redux/userSlice";
import AuthModel from "./AuthModel";

const NAV_LINKS = [
  { label: "Overview", path: "/" },
  { label: "Practice", path: "/interview", protected: true },
  { label: "History", path: "/history", protected: true },
  { label: "Credits", path: "/pricing" },
];

function Navbar({
  confirmLeave = false,
  confirmMessage = "You have an active interview session in progress. Leave this page?",
}) {
  const { userData } = useSelector((state) => state.user);
  const [showCreditPopup, setShowCreditPopup] = useState(false);
  const [showUserPopup, setShowUserPopup] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window === "undefined") return false;
    const storedTheme = localStorage.getItem("theme");
    if (storedTheme === "dark") return true;
    if (storedTheme === "light") return false;
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const navbarRef = useRef(null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (!navbarRef.current?.contains(event.target)) {
        setShowCreditPopup(false);
        setShowUserPopup(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const toggleDarkMode = () => {
    const nextDark = !darkMode;
    setDarkMode(nextDark);

    if (nextDark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  };

  const handleLogout = async () => {
    try {
      await axios.get(`${ServerUrl}/api/auth/logout`, {
        withCredentials: true,
      });

      clearAuthToken();
      dispatch(setUserData(null));
      setShowCreditPopup(false);
      setShowUserPopup(false);
      navigate("/");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const safeNavigate = (path) => {
    if (confirmLeave && path !== location.pathname) {
      const ok = window.confirm(confirmMessage);
      if (!ok) return;
    }
    navigate(path);
  };

  const handleNavClick = (link) => {
    if (link.protected && !userData) {
      setShowAuth(true);
      return;
    }
    safeNavigate(link.path);
  };

  const handleCreditClick = () => {
    if (!userData) {
      setShowAuth(true);
      return;
    }

    setShowCreditPopup((prev) => !prev);
    setShowUserPopup(false);
  };

  const handleUserClick = () => {
    if (!userData) {
      setShowAuth(true);
      return;
    }

    setShowUserPopup((prev) => !prev);
    setShowCreditPopup(false);
  };

  const userInitial = userData?.name?.charAt(0)?.toUpperCase() || "U";

  return (
    <>
      <div className="sticky top-0 z-50 flex justify-center border-b border-slate-200/70 bg-white/80 px-4 py-3.5 backdrop-blur-xl dark:border-zinc-800/80 dark:bg-zinc-950/80">
        <Motion.div
          ref={navbarRef}
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="relative flex w-full max-w-6xl items-center justify-between gap-4"
        >
          <button
            onClick={() => safeNavigate("/")}
            className="flex items-center gap-3 text-left transition hover:opacity-90"
            aria-label="Go to homepage"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 via-teal-500 to-indigo-600 text-white shadow-sm shadow-emerald-500/20">
              <BsRobot size={18} />
            </div>

            <div className="hidden sm:block">
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
                  PrepNexa AI
                </span>
                <span className="rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Coach
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                Placement Readiness Studio
              </p>
            </div>
          </button>

          <nav className="hidden items-center gap-1 rounded-full border border-slate-200/80 bg-slate-100/70 p-1 md:flex dark:border-zinc-800 dark:bg-zinc-900/80">
            {NAV_LINKS.map((link) => {
              const isActive =
                link.path === "/"
                  ? location.pathname === "/"
                  : location.pathname.startsWith(link.path);

              return (
                <button
                  key={link.path}
                  type="button"
                  onClick={() => handleNavClick(link)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                    isActive
                      ? "bg-white text-slate-900 shadow-sm dark:bg-zinc-800 dark:text-white"
                      : "text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white"
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          <div className="relative flex items-center gap-2.5">
            <button
              onClick={toggleDarkMode}
              aria-label="Toggle dark mode"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-amber-300 dark:hover:bg-zinc-800"
            >
              {darkMode ? <BsSun size={16} /> : <BsMoonStars size={16} />}
            </button>

            <div className="relative">
              <button
                onClick={handleCreditClick}
                aria-label="Open credits menu"
                aria-haspopup="dialog"
                aria-expanded={showCreditPopup}
                className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/90 px-3.5 py-2 text-xs font-semibold text-emerald-800 shadow-sm transition hover:bg-emerald-100 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20"
              >
                <BsCoin size={15} className="text-emerald-600 dark:text-emerald-400" />
                <span>{userData?.credits ?? 0}</span>
                <span className="hidden text-[11px] font-medium text-emerald-700/80 sm:inline dark:text-emerald-300/80">
                  credits
                </span>
              </button>

              {showCreditPopup && (
                <div className="absolute right-0 z-50 mt-3 w-72 rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
                  <p className="mb-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                    Credit balance
                  </p>
                  <p className="mb-4 text-xs leading-5 text-slate-600 dark:text-zinc-400">
                    Each full interview session uses 50 credits. Weakest-question retry drills are always free.
                  </p>
                  <button
                    onClick={() => {
                      setShowCreditPopup(false);
                      safeNavigate("/pricing");
                    }}
                    className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white transition hover:bg-black dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
                  >
                    Buy credits
                  </button>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                onClick={handleUserClick}
                aria-label="Open user menu"
                aria-haspopup="menu"
                aria-expanded={showUserPopup}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 dark:bg-zinc-100 dark:text-slate-900 dark:hover:bg-white"
              >
                {userData ? userInitial : <FaUserAstronaut size={15} />}
              </button>

              {showUserPopup && (
                <div className="absolute right-0 z-50 mt-3 w-64 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
                  <p className="mb-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                    {userData?.name}
                  </p>
                  <p className="mb-4 text-xs text-slate-500 dark:text-zinc-400">
                    Manage your account and interview history
                  </p>

                  <button
                    onClick={() => {
                      setShowUserPopup(false);
                      safeNavigate("/history");
                    }}
                    className="mb-2 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    <FaHistory size={13} />
                    Interview History
                  </button>

                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                  >
                    <HiOutlineLogout size={15} />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </Motion.div>
      </div>

      {showAuth && <AuthModel onClose={() => setShowAuth(false)} />}
    </>
  );
}

export default Navbar;
