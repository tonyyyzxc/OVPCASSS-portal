/* eslint-disable react-refresh/only-export-components */
import { motion } from "motion/react";

export const fadeTransition = { duration: 0.5, ease: [0.22, 1, 0.36, 1] };
export const fadeOffsets = { top: { y: -24 }, bottom: { y: 24 }, left: { x: -32 }, right: { x: 32 } };
export const staggerContainer = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
export const riseIn = { hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0, transition: fadeTransition } };

export function FadeIn({ from = "bottom", delay = 0, children }) {
  return (
    <motion.div
      initial={{ opacity: 0, ...fadeOffsets[from] }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      transition={{ ...fadeTransition, delay }}
    >
      {children}
    </motion.div>
  );
}

export function Skeleton({ className = "", ...props }) {
  return <div className={`animate-pulse rounded-lg bg-gray-200 dark:bg-neutral-800 ${className}`} {...props} />;
}

export function StreakBar() {
  return (
    <motion.div
      role="progressbar"
      aria-label="Loading"
      initial={{ scaleX: 0 }}
      animate={{ scaleX: 1 }}
      exit={{ scaleX: 1, transition: { duration: 0.7, ease: "easeOut" } }}
      transition={{ duration: 1.5, ease: "linear" }}
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-[#facc15]"
    />
  );
}
