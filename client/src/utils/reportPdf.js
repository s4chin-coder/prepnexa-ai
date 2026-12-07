import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export function downloadReportPdf({
  role = "Placement Candidate",
  mode = "Technical",
  date = new Date().toLocaleDateString(),
  finalScore,
  shortTagline,
  rubricDimensions,
  questionWiseScore,
  placementPrepPlan,
}) {
  const doc = new jsPDF("p", "mm", "a4");
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let currentY = 18;

  doc.setFillColor(8, 15, 26);
  doc.rect(0, 0, pageWidth, 34, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(16, 185, 129);
  doc.text("Prepnexa AI Placement Coaching Report", pageWidth / 2, 14, {
    align: "center",
  });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `${role} • ${mode} Mode • ${date} • Readiness: ${finalScore}/10 • ${shortTagline}`,
    pageWidth / 2,
    24,
    { align: "center" }
  );

  currentY = 42;

  autoTable(doc, {
    startY: currentY,
    margin: { left: margin, right: margin },
    head: [["Dimension", "Score"]],
    body: rubricDimensions.map((d) => [d.label, `${d.value}/${d.max}`]),
    theme: "grid",
    styles: { fontSize: 9.5, cellPadding: 3 },
    headStyles: { fillColor: [16, 185, 129], textColor: [255, 255, 255] },
  });

  currentY = doc.lastAutoTable.finalY + 8;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(17, 24, 39);
  doc.text("Question-wise Coaching & Answer Comparison", margin, currentY);
  currentY += 5;

  autoTable(doc, {
    startY: currentY,
    margin: { left: margin, right: margin },
    head: [["#", "Question & Score", "Your Answer", "Improved Version & Changes"]],
    body: questionWiseScore.map((q, i) => {
      const qText = q?.text || q?.question || "Question";
      const qScore = q?.evaluation?.score ?? q?.score ?? 0;
      const qAnswer = q?.answer?.trim() || "(Not attempted)";
      const improved = q?.evaluation?.improvedUserAnswer || q?.feedback || "";
      const changes = Array.isArray(q?.evaluation?.rewriteImprovements)
        ? q.evaluation.rewriteImprovements.map((c) => `• ${c}`).join("\n")
        : "";
      return [
        `${i + 1}${q?.isFollowUp ? "*" : ""}`,
        `${qText}\n[${qScore}/10]`,
        qAnswer,
        changes ? `${improved}\n\nImprovements:\n${changes}` : improved,
      ];
    }),
    theme: "grid",
    styles: { fontSize: 8, cellPadding: 2.5, valign: "top", overflow: "linebreak" },
    headStyles: { fillColor: [16, 185, 129], textColor: [255, 255, 255] },
    columnStyles: {
      0: { cellWidth: 10, halign: "center" },
      1: { cellWidth: 48 },
      2: { cellWidth: 48 },
      3: { cellWidth: "auto" },
    },
  });

  currentY = doc.lastAutoTable.finalY + 8;

  if (placementPrepPlan?.days?.length > 0) {
    if (currentY > pageHeight - 60) {
      doc.addPage();
      currentY = 18;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(17, 24, 39);
    doc.text("7-Day Placement Preparation Plan", margin, currentY);
    currentY += 5;

    autoTable(doc, {
      startY: currentY,
      margin: { left: margin, right: margin },
      head: [["Day", "Focus", "Why & Actions"]],
      body: placementPrepPlan.days.map((d) => [
        `Day ${d.day}`,
        d.focus,
        `${d.why}\n${(d.actions || []).map((a) => `• ${a}`).join("\n")}`,
      ]),
      theme: "grid",
      styles: { fontSize: 8.5, cellPadding: 2.5, valign: "top" },
      headStyles: { fillColor: [6, 182, 212], textColor: [255, 255, 255] },
      columnStyles: { 0: { cellWidth: 18 }, 1: { cellWidth: 45 }, 2: { cellWidth: "auto" } },
    });

    currentY = doc.lastAutoTable.finalY + 8;
  }

  if (currentY > pageHeight - 28) {
    doc.addPage();
    currentY = 18;
  }

  doc.setFont("helvetica", "italic");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  const disclaimer =
    "Coaching Signal Only: Scores, rewrites, and preparation plans are AI-assisted practice signals and do not constitute automated hiring or placement judgments.";
  doc.text(doc.splitTextToSize(disclaimer, contentWidth), margin, currentY);

  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(120, 120, 120);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth / 2, pageHeight - 8, {
      align: "center",
    });
  }

  const cleanDate = new Date().toISOString().slice(0, 10);
  doc.save(`Prepnexa_Placement_Report_${cleanDate}.pdf`);
}

export function buildShareSafeRecruiterSummary({
  role = "Placement Candidate",
  mode = "Technical",
  date = new Date().toLocaleDateString(),
  finalScore = 0,
  rubricDimensions = [],
  topicScores = {},
}) {
  return {
    title: "PrepNexa AI — Share-Safe Practice Readiness Summary",
    role,
    mode,
    date,
    readinessScore: `${finalScore}/10`,
    rubricDimensions: rubricDimensions.map((d) => ({
      dimension: d.label,
      score: `${d.value}/${d.max}`,
    })),
    topicScores,
    disclaimer:
      "Coaching Signal Only: Scores and readiness summaries are AI-assisted practice signals and do not constitute automated hiring or placement judgments. Raw resume text and transcripts are omitted.",
  };
}

export function downloadShareSafeRecruiterPdf(params) {
  const summary = buildShareSafeRecruiterSummary(params);
  const doc = new jsPDF("p", "mm", "a4");
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  doc.setFillColor(8, 15, 26);
  doc.rect(0, 0, pageWidth, 34, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.setTextColor(16, 185, 129);
  doc.text(summary.title, pageWidth / 2, 14, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `${summary.role} • ${summary.mode} Mode • ${summary.date} • Readiness: ${summary.readinessScore}`,
    pageWidth / 2,
    24,
    { align: "center" }
  );

  autoTable(doc, {
    startY: 42,
    margin: { left: margin, right: margin },
    head: [["Rubric Dimension", "Score"]],
    body: summary.rubricDimensions.map((d) => [d.dimension, d.score]),
    theme: "grid",
    styles: { fontSize: 10, cellPadding: 3 },
    headStyles: { fillColor: [16, 185, 129], textColor: [255, 255, 255] },
  });

  const topicRows = Object.entries(summary.topicScores || {}).map(([topic, score]) => [
    topic.replace("_", " ").toUpperCase(),
    `${score}/10`,
  ]);
  if (topicRows.length > 0) {
    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 8,
      margin: { left: margin, right: margin },
      head: [["Topic Area", "Average Score"]],
      body: topicRows,
      theme: "grid",
      styles: { fontSize: 10, cellPadding: 3 },
      headStyles: { fillColor: [99, 102, 241], textColor: [255, 255, 255] },
    });
  }

  const nextY = (doc.lastAutoTable?.finalY || 90) + 10;
  doc.setFont("helvetica", "italic");
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(doc.splitTextToSize(summary.disclaimer, contentWidth), margin, nextY);

  const cleanDate = new Date().toISOString().slice(0, 10);
  doc.save(`Prepnexa_ShareSafe_Summary_${cleanDate}.pdf`);
}
