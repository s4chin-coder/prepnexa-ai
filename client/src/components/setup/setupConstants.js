import { FaCode, FaLayerGroup, FaUserTie } from "react-icons/fa";

export const MODE_CARDS = [
  {
    value: "Technical",
    title: "Technical",
    focus: "DSA, Core CS & Trade-offs",
    icon: FaCode,
  },
  {
    value: "HR",
    title: "HR",
    focus: "STAR & Behavioral Fit",
    icon: FaUserTie,
  },
  {
    value: "Mixed",
    title: "Mixed",
    focus: "Full Placement Loop",
    icon: FaLayerGroup,
  },
];

export const DURATION_PILLS = [
  { value: "rapid_15", label: "15 Min Quick Round" },
  { value: "standard_30", label: "30 Min Standard Round", isDefault: true },
  { value: "full_45", label: "45 Min Deep Dive" },
  { value: "flexible", label: "Flexible Untimed Conversation" },
];

export const JD_PRESETS = [
  {
    label: "AI / ML Engineer",
    role: "AI / ML Engineer",
    skills: ["Python", "PyTorch", "LLM Evaluation", "RAG", "FastAPI"],
    jd: "Seeking an AI / ML Engineer experienced in Python, PyTorch, LLM prompt/schema evaluation, retrieval pipelines, latency optimization, and production API deployment.",
  },
  {
    label: "Full-Stack SDE",
    role: "Full-Stack Software Engineer",
    skills: ["React", "Node.js", "TypeScript", "MongoDB", "REST APIs"],
    jd: "Hiring a Full-Stack SDE proficient in React, Node.js, TypeScript, MongoDB/SQL schema design, authentication, and end-to-end performance debugging.",
  },
  {
    label: "Backend Engineer",
    role: "Backend Engineer",
    skills: ["Node.js", "PostgreSQL", "Redis", "System Design", "Microservices"],
    jd: "Looking for a Backend Engineer strong in distributed systems, idempotent REST APIs, database indexing, caching with Redis, and observability.",
  },
];

export const MAX_TARGET_JD_CHARS = 1500;

export const SESSION_MODE_OPTIONS = [
  {
    value: "practice",
    label: "Practice Mode",
    description: "Hints allowed on \"I don't know\"",
  },
  {
    value: "real",
    label: "Real Mode",
    description: "Strict interview, no hints",
  },
];

export const COMPANY_PRESETS = ["General", "Product", "Service", "Startup", "FinTech"];
