"use client";

import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

const STEPS = [
  { number: 1, label: "Upload" },
  { number: 2, label: "Tailor" },
  { number: 3, label: "Edit" },
  { number: 4, label: "Preview" },
];

interface StepperProps {
  currentStep: number;
}

export default function Stepper({ currentStep }: StepperProps) {
  return (
    <div className="flex items-center justify-center w-full">
      {STEPS.map((step, index) => {
        const isCompleted = currentStep > step.number;
        const isCurrent = currentStep === step.number;
        return (
          <div key={step.number} className="flex items-center">
            {/* Circle */}
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm transition-all duration-300 border-2",
                  isCompleted && "bg-violet-600 border-violet-600 text-white",
                  isCurrent &&
                    "bg-transparent border-violet-500 text-violet-400 ring-4 ring-violet-500/20",
                  !isCompleted &&
                    !isCurrent &&
                    "bg-transparent border-slate-700 text-slate-500",
                )}
              >
                {isCompleted ? <Check className="w-4 h-4" /> : step.number}
              </div>
              <span
                className={cn(
                  "mt-2 text-xs font-medium transition-colors duration-300",
                  isCurrent
                    ? "text-violet-400"
                    : isCompleted
                      ? "text-slate-300"
                      : "text-slate-600",
                )}
              >
                {step.label}
              </span>
            </div>

            {/* Connector line */}
            {index < STEPS.length - 1 && (
              <div
                className={cn(
                  "h-0.5 w-16 sm:w-24 mx-2 mb-5 transition-all duration-500",
                  currentStep > step.number ? "bg-violet-600" : "bg-slate-800",
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
