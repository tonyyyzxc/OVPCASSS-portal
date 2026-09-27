import { motion, AnimatePresence } from "framer-motion";

export default function ThemeTransition({
  isAnimating,
  targetIsDark,
  onCovered,
}) {
  return (
    <AnimatePresence>
      {isAnimating && (
        <motion.div
          initial={{
            clipPath: "polygon(-50% 0%, -50% 0%, -75% 100%, -50% 100%)",
          }}
          animate={{
            clipPath: "polygon(-50% 0%, 150% 0%, 125% 100%, -50% 100%)",
          }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9, ease: "easeInOut" }}
          onAnimationComplete={(definition) => {
            if (definition === "animate") onCovered();
          }}
          className="fixed inset-0 z-[9999] pointer-events-none"
          style={{ background: targetIsDark ? "#000000" : "#ffffff" }}
        />
      )}
    </AnimatePresence>
  );
}
