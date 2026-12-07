import React, { useState } from "react";
import { FaCheckCircle, FaChevronDown, FaChevronUp } from "react-icons/fa";
import { BsShieldCheck } from "react-icons/bs";
import { useNavigate } from "react-router-dom";
import { motion as Motion, AnimatePresence } from "motion/react";
import axios from "axios";
import { useDispatch } from "react-redux";
import { ServerUrl } from "../App";
import { setUserData } from "../redux/userSlice";
import Navbar from "../components/Navbar";

const FAQ_ITEMS = [
  {
    q: "Do credits expire?",
    a: "No. Purchased and starter credits remain in your PrepNexa AI account indefinitely until you use them.",
  },
  {
    q: "Do Retry Weakest Question drills deduct credits?",
    a: "Never. All weakest-question retry drills and 7-day placement prep plans are 100% free after completing a session.",
  },
  {
    q: "What if an AI request fails mid-session?",
    a: "Our gateway automatically retries transient errors and refunds reserved credits if session creation fails.",
  },
];

function Pricing() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [selectedPlan, setSelectedPlan] = useState("pro");
  const [loadingPlan, setLoadingPlan] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [openFaq, setOpenFaq] = useState(null);

  const plans = [
    {
      id: "free",
      name: "Free",
      price: "₹0",
      credits: 100,
      description: "Starter credits for trying Technical, HR, and Mixed rounds.",
      features: [
        "Technical, HR & Mixed Interview Modes",
        "PDF Resume-Grounded Questions",
        "Side-by-Side Spoken Answer Rewrites",
        "Free Unlimited Retry Drills",
      ],
      default: true,
    },
    {
      id: "starter",
      name: "Starter Pack",
      price: "₹50",
      credits: 200,
      perUnit: "₹0.25 / interview",
      description: "Built for focused placement prep across multiple rounds.",
      features: [
        "Technical, HR & Mixed Interview Modes",
        "PDF Resume-Grounded Questions",
        "Side-by-Side Spoken Answer Rewrites",
        "7-Day Placement Prep Plan",
        "Free Unlimited Retry Drills",
      ],
    },
    {
      id: "pro",
      name: "Pro Pack",
      price: "₹100",
      credits: 500,
      perUnit: "₹0.20 / interview",
      description: "Best value for full campus & off-campus placement loops.",
      features: [
        "Technical, HR & Mixed Interview Modes",
        "PDF Resume-Grounded Questions",
        "Side-by-Side Spoken Answer Rewrites",
        "7-Day Placement Prep Plan",
        "Free Unlimited Retry Drills",
      ],
      badge: "Best Value",
    },
  ];

  // PAYMENT FUNCTION
  const handlePayment = async (plan) => {
    try {
      setLoadingPlan(plan.id);
      setErrorMsg("");

      const amount =
        plan.id === "starter"
          ? 50
          : plan.id === "pro"
          ? 100
          : 0;

      const result = await axios.post(
        `${ServerUrl}/api/payment/order`,
        {
          planId: plan.id,
          amount: amount,
          credits: plan.credits,
        },
        { withCredentials: true }
      );

      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: result.data.amount,
        currency: "INR",
        name: "PrepNexa AI",
        description: `${plan.name} - ${plan.credits} Credits`,
        order_id: result.data.id,
        handler: async function (response) {
          try {
            const verifyPay = await axios.post(
              `${ServerUrl}/api/payment/verify`,
              response,
              { withCredentials: true }
            );

            dispatch(setUserData(verifyPay.data.user));
            alert("Payment Successful 🎉 Credits Added!");
            navigate("/");
          } catch (err) {
            setErrorMsg(
              err?.response?.data?.message || "Payment verification failed"
            );
          }
        },
        theme: {
          color: "#10b981",
        },
      };

      const rzp = new window.Razorpay(options);

      rzp.on("payment.failed", function (response) {
        setErrorMsg(response.error?.description || "Payment failed");
      });

      rzp.open();
    } catch (error) {
      setErrorMsg(
        error?.response?.data?.message || "Unable to start payment"
      );
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-300 dark:bg-[#090d16] dark:text-slate-100">
      <Navbar />

      <div className="mx-auto max-w-5xl px-4 py-6">
        {/* Compact Header */}
        <div className="mb-6 text-center">
          <div className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300">
            PrepNexa AI Credit Plans
          </div>

          <h1 className="mt-2.5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Choose your credit pack
          </h1>

          <p className="mx-auto mt-1.5 max-w-xl text-sm text-slate-600 dark:text-zinc-400">
            Flexible top-ups for timed AI interviews, spoken rewrites, and personalized prep plans.
          </p>

          <div className="mt-3 inline-flex flex-wrap items-center justify-center rounded-full border border-indigo-200 bg-indigo-50/80 px-4 py-1.5 text-xs font-semibold text-indigo-700 dark:border-indigo-500/25 dark:bg-indigo-500/10 dark:text-indigo-300">
            1 Interview Session = 1 Credit • Retry Weakest Question Drills &amp; 7-Day Prep Plans are always free
          </div>
        </div>

        {errorMsg && (
          <div className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
            {errorMsg}
          </div>
        )}

        {/* 3 Plan Cards */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {plans.map((plan) => {
            const isSelected = selectedPlan === plan.id;
            const isPro = plan.id === "pro";

            return (
              <Motion.div
                key={plan.id}
                whileHover={!plan.default ? { y: -3 } : {}}
                onClick={() => !plan.default && setSelectedPlan(plan.id)}
                className={`relative flex flex-col justify-between rounded-2xl border p-5 transition-all duration-200 ${
                  isPro
                    ? "border-emerald-500 bg-white shadow-lg shadow-emerald-500/10 ring-1 ring-emerald-500/30 dark:border-emerald-400 dark:bg-zinc-900"
                    : isSelected
                    ? "border-indigo-500 bg-white shadow-md dark:border-indigo-400 dark:bg-zinc-900"
                    : "border-slate-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900/80"
                } ${plan.default ? "cursor-default" : "cursor-pointer"}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      {plan.name}
                    </h3>

                    {plan.badge && (
                      <span className="rounded-full bg-emerald-600 px-3 py-0.5 text-[11px] font-semibold text-white">
                        {plan.badge}
                      </span>
                    )}

                    {plan.default && (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-zinc-800 dark:text-zinc-300">
                        Included
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex items-baseline justify-between gap-2">
                    <div>
                      <span className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">
                        {plan.price}
                      </span>
                      <span className="ml-2 text-xs font-semibold text-slate-500 dark:text-zinc-400">
                        / {plan.credits} Credits
                      </span>
                    </div>

                    {plan.perUnit && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-zinc-800 dark:text-zinc-300">
                        {plan.perUnit}
                      </span>
                    )}
                  </div>

                  <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-zinc-400">
                    {plan.description}
                  </p>

                  <div className="mt-4 space-y-2 border-t border-slate-100 pt-3.5 dark:border-zinc-800">
                    {plan.features.map((feature, i) => (
                      <div key={i} className="flex items-start gap-2">
                        <FaCheckCircle className="mt-0.5 shrink-0 text-xs text-emerald-500" />
                        <span className="text-xs text-slate-700 dark:text-zinc-300">
                          {feature}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5">
                  {plan.default ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate("/interview");
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                    >
                      Start Practicing
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={loadingPlan === plan.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!isSelected) {
                          setSelectedPlan(plan.id);
                        } else {
                          handlePayment(plan);
                        }
                      }}
                      className={`w-full rounded-xl py-2.5 text-xs font-semibold transition ${
                        isSelected
                          ? "bg-gradient-to-r from-emerald-500 to-indigo-600 text-white shadow-sm hover:opacity-95"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                      } disabled:cursor-not-allowed disabled:opacity-60`}
                    >
                      {loadingPlan === plan.id
                        ? "Opening Razorpay..."
                        : isSelected
                        ? "Proceed to pay"
                        : "Select plan"}
                    </button>
                  )}
                </div>
              </Motion.div>
            );
          })}
        </div>

        {/* Horizontal Trust Strip */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-600 shadow-sm dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-300">
          <BsShieldCheck className="text-emerald-500" size={14} />
          <span>
            Test mode - no real money • Instant Credit Top-Up • Secured by Razorpay (UPI, Cards, NetBanking) • Credits Never Expire
          </span>
        </div>

        {/* Compact 3-Item Collapsible FAQ Row */}
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/80"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-xs font-semibold text-slate-800 dark:text-zinc-200"
                >
                  <span>{item.q}</span>
                  {isOpen ? (
                    <FaChevronUp size={10} className="shrink-0 text-slate-400" />
                  ) : (
                    <FaChevronDown size={10} className="shrink-0 text-slate-400" />
                  )}
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <Motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden border-t border-slate-100 px-4 py-2.5 text-xs leading-5 text-slate-600 dark:border-zinc-800 dark:text-zinc-400"
                    >
                      {item.a}
                    </Motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default Pricing;
