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
  { key: 'capture', stepNum: 1, label: 'Ambil 6 Foto', shortLabel: 'Ambil Foto' },
  { key: 'review', stepNum: 2, label: 'Review & Foto Ulang', shortLabel: 'Review' },
  { key: 'frame', stepNum: 3, label: 'Pilih Frame & Download', shortLabel: 'Pilih Frame' },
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
    <nav aria-label="Tahapan Photobooth" className="flex items-center justify-center">
      <ol className="inline-flex items-center gap-1 sm:gap-1.5 bg-slate-100/90 border border-violet-100/90 p-1.5 rounded-full shadow-inner">
        {STEPS.map((step, idx) => {
          const isCompleted = idx < currentIndex;
          const isCurrent = idx === currentIndex;
          const isClickable = isStepAccessible(step.key);

          return (
            <React.Fragment key={step.key}>
              {idx > 0 && (
                <span
                  aria-hidden="true"
                  className={`hidden sm:inline-block w-1.5 h-1.5 rounded-full mx-0.5 transition-colors ${
                    idx <= currentIndex ? 'bg-violet-400' : 'bg-slate-300'
                  }`}
                />
              )}

              <li>
                <button
                  type="button"
                  disabled={!isClickable}
                  onClick={() => isClickable && onStepClick?.(step.key)}
                  className={`flex items-center gap-2 px-3 sm:px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-200 ${
                    isCurrent
                      ? 'bg-white text-violet-700 shadow-sm border border-violet-200/80 ring-2 ring-violet-500/10'
                      : isCompleted
                      ? 'text-slate-700 hover:bg-white/60 hover:text-violet-700'
                      : 'text-slate-400'
                  } ${isClickable ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'}`}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-extrabold transition-all ${
                      isCompleted
                        ? 'bg-emerald-500 text-white shadow-xs'
                        : isCurrent
                        ? 'bg-gradient-to-br from-violet-600 to-fuchsia-500 text-white shadow-xs'
                        : 'bg-slate-200/80 text-slate-500'
                    }`}
                  >
                    {isCompleted ? <Check className="w-3 h-3 stroke-[3]" /> : step.stepNum}
                  </span>

                  <span className="hidden md:inline whitespace-nowrap">{step.label}</span>
                  <span className="md:hidden whitespace-nowrap">{step.shortLabel}</span>
                </button>
              </li>
            </React.Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
