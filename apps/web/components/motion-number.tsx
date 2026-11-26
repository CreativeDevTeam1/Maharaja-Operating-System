"use client";

import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useState } from "react";

import { prefersReducedMotion } from "@/lib/micro";

type RollingNumberProps = {
  value: number;
  format?: (value: number) => string;
  className?: string;
};

const ROLL = { duration: 0.28, ease: [0.22, 1, 0.36, 1] } as const;

/** Digits that roll up when the number grows and down when it shrinks. */
export function RollingNumber({ value, format = String, className }: RollingNumberProps) {
  // Remember which way the last change went (set during render, React's
  // "adjust state when a prop changes" pattern).
  const [seen, setSeen] = useState({ value, direction: 1 });
  if (seen.value !== value) {
    setSeen({ value, direction: value > seen.value ? 1 : -1 });
  }
  const direction = seen.direction;

  return (
    <span className={className ? `rolling-number ${className}` : "rolling-number"} lang="en" dir="ltr">
      <AnimatePresence initial={false} custom={direction}>
        <motion.span
          key={value}
          className="rolling-number__value"
          custom={direction}
          variants={{
            enter: (d: number) => ({ y: d > 0 ? "100%" : "-100%", opacity: 0 }),
            center: { y: "0%", opacity: 1 },
            exit: (d: number) => ({ y: d > 0 ? "-100%" : "100%", opacity: 0 }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={ROLL}
        >
          {format(value)}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

type TickingNumberProps = {
  value: number;
  format: (value: number) => string;
  className?: string;
};

/** A number that counts smoothly to its new value (used for the cart total). */
export function TickingNumber({ value, format, className }: TickingNumberProps) {
  const current = useMotionValue(value);
  const text = useTransform(current, (latest) => format(Math.round(latest)));

  useEffect(() => {
    if (prefersReducedMotion()) {
      current.set(value);
      return;
    }
    const controls = animate(current, value, { duration: 0.45, ease: [0.22, 1, 0.36, 1] });
    return () => controls.stop();
  }, [current, value]);

  return (
    <motion.span className={className} lang="en" dir="ltr">
      {text}
    </motion.span>
  );
}
