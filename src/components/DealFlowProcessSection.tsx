import React, { useEffect, useState } from 'react';
import { ArrowLeftRight, Handshake, MessageSquareText } from 'lucide-react';
import { motion } from 'motion/react';

interface ProcessStep {
  number: number;
  label: string;
  detail: string;
  icon: React.ComponentType<{ className?: string }>;
}

const DEALFLOW_STEPS: ProcessStep[] = [
  {
    number: 1,
    label: '1. Describe your needs and offers.',
    detail:
      'Enter what your business wants to buy or sell in plain language—DealFlow automatically structures quantities, MOQs, INR pricing, regions, and certifications.',
    icon: MessageSquareText,
  },
  {
    number: 2,
    label: '2. Get matched with best buyers and sellers.',
    detail:
      'Hard-constraint gates exclude non-compliant partners before our inspectable 100-point rubric ranks top sellers for your needs and buyers for your offers.',
    icon: ArrowLeftRight,
  },
  {
    number: 3,
    label: '3. Connect.',
    detail:
      'Send an editable introduction citing exact match reasons and unlock shared business contacts as soon as the counterparty accepts.',
    icon: Handshake,
  },
];

export const DealFlowProcessSection: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % DEALFLOW_STEPS.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const progressPct = (activeIndex / (DEALFLOW_STEPS.length - 1)) * 100;
  const activeStep = DEALFLOW_STEPS[activeIndex];

  return (
    <section
      className="w-full bg-[#FAF9F5] border-y border-[#E7E5DF] py-16 sm:py-24 px-4 sm:px-6"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="max-w-6xl mx-auto">
        {/* Centered Headline & Subtitle */}
        <div className="max-w-3xl mx-auto text-center space-y-4">
          <h2 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold tracking-tight text-[#111111] leading-[1.15]">
            Your entire B2B deal flow. One single platform.
          </h2>
          <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed">
            Get matched with the best buyers for your service or product and sellers/service
            providers for your needs.
          </p>
        </div>

        {/* Horizontal 3-Step Track with Dynamic Moving Black Bar */}
        <div className="mt-14 sm:mt-16 overflow-x-auto pb-3">
          <div className="relative max-w-4xl min-w-[520px] mx-auto px-4 pt-3 pb-2">
            {/* Dashed Connector Baseline + Moving Solid Black Bar */}
            <div
              className="absolute top-[44px] left-[16.666%] right-[16.666%] h-[3px] flex items-center"
              aria-hidden="true"
            >
              {/* Static dashed guide line */}
              <div className="w-full border-t-2 border-dashed border-[#BDBBB4]" />

              {/* Filled solid black progress line */}
              <motion.div
                className="absolute left-0 top-1/2 -translate-y-1/2 h-[3px] bg-[#111111] rounded-full"
                animate={{ width: `${progressPct}%` }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              />

              {/* Continuous travelling black bar pulse gliding across the track */}
              <motion.div
                className="absolute top-1/2 -translate-y-1/2 h-[5px] w-24 sm:w-28 bg-[#09090B] rounded-full shadow-[0_0_12px_rgba(9,9,11,0.35)]"
                animate={{ left: ['0%', 'calc(100% - 7rem)', '0%'] }}
                transition={{
                  duration: 5.5,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              />
            </div>

            {/* 3 Circular Black Medallion Steps */}
            <div className="relative z-10 grid grid-cols-3 gap-6">
              {DEALFLOW_STEPS.map((step, idx) => {
                const Icon = step.icon;
                const isActive = idx === activeIndex;
                const isCompleted = idx <= activeIndex;

                return (
                  <button
                    key={step.number}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className="group flex flex-col items-center text-center focus:outline-none cursor-pointer"
                  >
                    <motion.div
                      animate={{
                        scale: isActive ? 1.12 : 1,
                      }}
                      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                      className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 ${
                        isActive
                          ? 'bg-[#09090B] text-white ring-4 ring-[#09090B]/15 shadow-lg shadow-black/20'
                          : isCompleted
                            ? 'bg-[#171717] text-white shadow-md shadow-black/10 group-hover:bg-[#09090B]'
                            : 'bg-[#262626] text-white/90 shadow-sm group-hover:bg-[#09090B]'
                      }`}
                    >
                      <Icon className="w-6 h-6 stroke-[1.75]" />
                    </motion.div>

                    <span
                      className={`mt-4 max-w-[230px] text-xs sm:text-sm leading-snug tracking-tight transition-colors duration-200 ${
                        isActive
                          ? 'font-bold text-[#09090B]'
                          : 'font-medium text-[#374151] group-hover:text-[#09090B]'
                      }`}
                    >
                      {step.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Active Step Caption */}
        <div className="mt-6 max-w-2xl mx-auto text-center">
          <div className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 px-4 py-2.5 bg-white border border-[#E2E0D8] rounded-2xl shadow-2xs text-xs sm:text-sm text-[#374151]">
            <span className="font-semibold text-[#09090B]">{activeStep.label}</span>
            <span>{activeStep.detail}</span>
          </div>
        </div>
      </div>
    </section>
  );
};
