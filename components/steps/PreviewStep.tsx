"use client";

import { useState } from "react";
import { Download, FileText, RotateCcw, CheckCircle } from "lucide-react";
import { ResumeData } from "@/lib/types";
import ResumeTemplate from "@/components/ResumeTemplate";

interface PreviewStepProps {
  resume: ResumeData;
  onRestart: () => void;
  onBack?: () => void;
}

export default function PreviewStep({
  resume,
  onRestart,
  onBack,
}: PreviewStepProps) {
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadedPdf, setDownloadedPdf] = useState(false);
  const [downloadingTxt, setDownloadingTxt] = useState(false);
  const [downloadedTxt, setDownloadedTxt] = useState(false);

  const handleDownloadPdf = () => window.print();

  const handleDownloadImage = async () => {
    setDownloadingPdf(true);
    try {
      const { default: html2canvas } = await import("html2canvas");
      const { default: jsPDF } = await import("jspdf");

      const element = document.getElementById("resume-template");
      if (!element) throw new Error("Template element not found");

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
        width: 794,
        windowWidth: 794,
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "px",
        format: "a4",
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const ratio = pdfWidth / canvas.width;
      const scaledHeight = canvas.height * ratio;

      let posY = 0;
      let remaining = scaledHeight;
      while (remaining > 0) {
        pdf.addImage(imgData, "PNG", 0, -posY, pdfWidth, scaledHeight);
        remaining -= pdfHeight;
        posY += pdfHeight;
        if (remaining > 0) pdf.addPage();
      }

      const name = (resume.name || "resume").replace(/\s+/g, "_").toLowerCase();
      pdf.save(`${name}_tailored_resume.pdf`);
      setDownloadedPdf(true);
      setTimeout(() => setDownloadedPdf(false), 3000);
    } catch (err) {
      console.error("PDF export error:", err);
      alert("PDF generation failed. Please try again.");
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadTxt = () => {
    setDownloadingTxt(true);
    try {
      const lines: string[] = [];

      lines.push(resume.name?.toUpperCase() || "");
      const contact = [
        resume.email,
        resume.phone,
        resume.location,
        resume.linkedin,
        resume.website,
      ]
        .filter(Boolean)
        .join(" | ");
      lines.push(contact);
      lines.push("");

      if (resume.summary) {
        lines.push("PROFESSIONAL SUMMARY");
        lines.push("─".repeat(40));
        lines.push(resume.summary);
        lines.push("");
      }

      if (resume.skills?.length) {
        lines.push("CORE SKILLS");
        lines.push("─".repeat(40));
        lines.push(resume.skills.filter(Boolean).join(", "));
        lines.push("");
      }

      if (resume.experience?.length) {
        lines.push("PROFESSIONAL EXPERIENCE");
        lines.push("─".repeat(40));
        resume.experience.forEach((exp) => {
          lines.push(
            `${exp.title} | ${exp.company} | ${exp.startDate} – ${exp.endDate}`,
          );
          exp.bullets.filter(Boolean).forEach((b) => lines.push(`• ${b}`));
          lines.push("");
        });
      }

      if (resume.education?.length) {
        lines.push("EDUCATION");
        lines.push("─".repeat(40));
        resume.education.forEach((edu) => {
          lines.push(
            `${edu.degree}${edu.field ? `, ${edu.field}` : ""} | ${edu.institution} | ${edu.graduationDate}`,
          );
          if (edu.gpa) lines.push(`GPA: ${edu.gpa}`);
          lines.push("");
        });
      }

      if (resume.certifications?.length) {
        lines.push("CERTIFICATIONS");
        lines.push("─".repeat(40));
        resume.certifications.forEach((c) => {
          lines.push(`${c.name} | ${c.issuer} | ${c.date}`);
        });
        lines.push("");
      }

      const blob = new Blob([lines.join("\n")], {
        type: "text/plain;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const name = (resume.name || "resume").replace(/\s+/g, "_").toLowerCase();
      a.href = url;
      a.download = `${name}_tailored_resume.txt`;
      a.click();
      URL.revokeObjectURL(url);
      setDownloadedTxt(true);
      setTimeout(() => setDownloadedTxt(false), 3000);
    } catch (err) {
      console.error("TXT export error:", err);
    } finally {
      setDownloadingTxt(false);
    }
  };

  return (
    <div className="w-full space-y-8">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-white mb-2">
          Your Tailored Resume
        </h2>
        <p className="text-slate-400">
          ATS-optimised and ready to download. Job title matched, keywords
          aligned.
        </p>
      </div>

      {/* Action bar */}
      <div className="flex flex-wrap items-center justify-center gap-4 no-print">
        <button
          onClick={handleDownloadPdf}
          className="flex items-center gap-2 px-6 py-3 bg-violet-600 hover:bg-violet-500 rounded-xl font-semibold text-white transition-all duration-200"
        >
          <Download className="w-4 h-4" />
          Download PDF (ATS-ready)
        </button>

        <button
          onClick={handleDownloadImage}
          disabled={downloadingPdf}
          className="flex items-center gap-2 px-6 py-3 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 rounded-xl font-semibold text-white transition-all duration-200"
        >
          {downloadingPdf ? (
            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : downloadedPdf ? (
            <CheckCircle className="w-4 h-4 text-emerald-300" />
          ) : (
            <Download className="w-4 h-4" />
          )}
          {downloadedPdf
            ? "Downloaded!"
            : downloadingPdf
              ? "Generating..."
              : "Download Image PDF"}
        </button>

        <button
          onClick={handleDownloadTxt}
          disabled={downloadingTxt}
          className="flex items-center gap-2 px-6 py-3 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 rounded-xl font-semibold text-white transition-all duration-200"
        >
          {downloadingTxt ? (
            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : downloadedTxt ? (
            <CheckCircle className="w-4 h-4 text-emerald-300" />
          ) : (
            <FileText className="w-4 h-4" />
          )}
          {downloadedTxt ? "Downloaded!" : "Download Plain Text"}
        </button>

        {onBack && (
          <button
            onClick={onBack}
            className="flex items-center gap-2 px-6 py-3 bg-slate-800 hover:bg-slate-700 rounded-xl font-semibold text-slate-300 hover:text-white transition-all duration-200"
          >
            ✎ Back to Edit
          </button>
        )}
        <button
          onClick={onRestart}
          className="flex items-center gap-2 px-6 py-3 bg-transparent border border-slate-700 hover:border-slate-500 rounded-xl font-semibold text-slate-300 hover:text-white transition-all duration-200"
        >
          <RotateCcw className="w-4 h-4" />
          Start Over
        </button>
      </div>

      {/* ATS tip */}
      <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 text-sm text-emerald-300 no-print">
        <span className="font-semibold">💡 How to save as PDF:</span> Click{" "}
        <strong>Download PDF (ATS-ready)</strong> → in the print dialog set{" "}
        <strong>Destination</strong> to{" "}
        <strong className="text-violet-400">Save as PDF</strong> → click Save.
        This creates a real text-based PDF that ATS systems can read perfectly.
      </div>

      {/* Print-only full-size resume — hidden on screen, shown only when printing */}
      <div className="print-only">
        <ResumeTemplate data={resume} id="resume-print-copy" />
      </div>

      {/* Scaled visual preview — hidden when printing */}
      <div className="flex justify-center no-print">
        <div
          className="shadow-2xl shadow-black/60 rounded-lg overflow-hidden"
          style={{
            transform: "scale(0.85)",
            transformOrigin: "top center",
            marginBottom: "-120px",
          }}
        >
          <ResumeTemplate data={resume} id="resume-template" />
        </div>
      </div>
    </div>
  );
}
