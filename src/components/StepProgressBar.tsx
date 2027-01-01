// src/components/StepProgressBar.tsx
'use client';

import React from 'react';
import { Check } from 'lucide-react';
import { PhotoboothStep } from '@/types/photobooth';

interface StepProgressBarProps {
  currentStep: PhotoboothStep;
  onStepClick?: (step: PhotoboothStep) => void;
  canNavigateToReview: boolean;
  canNavigateToFrame: boolean;
}

const STEPS: { key: PhotoboothStep; stepNum: number; label: string; shortLabel: string }[] = [
  { key: 'capture', stepNum: 1, label: 'Ambil foto', shortLabel: 'Ambil foto' },
  { key: 'review', stepNum: 2, label: 'Review & foto ulang', shortLabel: 'Review' },
  { key: 'frame', stepNum: 3, label: 'Pilih frame & simpan', shortLabel: 'Pilih frame' },
];

export default function StepProgressBar({
  currentStep,
  onStepClick,
  canNavigateToReview,
  canNavigateToFrame,
}: StepProgressBarProps) {
  const getStepIndex = (step: PhotoboothStep) => {
    switch (step) {
      case 'capture':
        return 0;
      case 'review':
        return 1;
      case 'frame':
        return 2;
    }
  };

  const currentIndex = getStepIndex(currentStep);

  const isStepAccessible = (step: PhotoboothStep) => {
    if (step === 'capture') return true;
    if (step === 'review') return canNavigateToReview;
    if (step === 'frame') return canNavigateToFrame;
    return false;
  };

  return (
    <nav aria-label="Tahapan Photobooth" className="w-full max-w-4xl mx-auto">
      <ol className="flex items-center justify-between gap-2 sm:gap-6">
        {STEPS.map((step, idx) => {
          const isCompleted = idx < currentIndex;
          const isCurrent = idx === currentIndex;
          const isClickable = isStepAccessible(step.key);

          return (
            <React.Fragment key={step.key}>
              {idx > 0 && (
                <div
                  aria-hidden="true"
                  className={`hidden sm:block flex-1 h-[2px] rounded-full transition-colors ${
                    idx <= currentIndex ? 'bg-[#0b4bb3]/30' : 'bg-slate-200'
                  }`}
                />
              )}

              <li>
                <button
                  type="button"
                  disabled={!isClickable}
                  onClick={() => isClickable && onStepClick?.(step.key)}
                  className={`flex items-center gap-2.5 py-1 transition-all ${
                    isClickable ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black transition-all ${
                      isCompleted
                        ? 'bg-[#ffd400] text-[#0b4bb3] shadow-xs'
                        : isCurrent
                        ? 'bg-[#0b4bb3] text-white shadow-sm ring-4 ring-[#0b4bb3]/15'
                        : 'bg-slate-200/80 text-slate-500'
                    }`}
                  >
                    {isCompleted ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : step.stepNum}
                  </span>

                  <span
                    className={`text-xs sm:text-sm font-bold whitespace-nowrap transition-colors ${
                      isCurrent
                        ? 'text-[#0b4bb3]'
                        : isCompleted
                        ? 'text-slate-700 hover:text-[#0b4bb3]'
                        : 'text-slate-400'
                    }`}
                  >
                    <span className="hidden sm:inline">{step.label}</span>
                    <span className="sm:hidden">{step.shortLabel}</span>
                  </span>
                </button>
              </li>
            </React.Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
