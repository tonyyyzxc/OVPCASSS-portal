import { useCallback, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CircleAlert, CircleCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FeedbackContext } from "@/lib/feedbackContext";

// Short confirmations at the bottom of the screen, and "are you sure?" dialogs.
export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [question, setQuestion] = useState(null);
  const [asking, setAsking] = useState(false);
  const nextId = useRef(0);

  const dismiss = useCallback(
    (id) => setToasts((list) => list.filter((t) => t.id !== id)),
    [],
  );
  const toast = useCallback(
    (message, kind = "success") => {
      const id = (nextId.current += 1);
      setToasts((list) => [...list.slice(-2), { id, message, kind }]);
      window.setTimeout(() => dismiss(id), kind === "error" ? 8000 : 4000);
    },
    [dismiss],
  );
  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        setQuestion({ ...options, resolve });
        setAsking(true);
      }),
    [],
  );
  const answer = (value) => {
    question?.resolve(value);
    setAsking(false);
  };

  const value = useMemo(() => ({ toast, confirm }), [toast, confirm]);

  return (
    <FeedbackContext value={value}>
      {children}

      <Dialog open={asking} onOpenChange={(open) => !open && answer(false)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{question?.title}</DialogTitle>
            <DialogDescription>{question?.description}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => answer(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={() => answer(true)}>
              {question?.action}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-100 flex flex-col items-center gap-2 sm:left-auto sm:items-end"
      >
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg bg-navy px-4 py-3 text-sm text-white shadow-xl ring-1 ring-white/15"
            >
              {t.kind === "error" ? (
                <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[#ff9aa7]" />
              ) : (
                <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-marigold" />
              )}
              <span className="min-w-0 flex-1 wrap-break-word">{t.message}</span>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss"
                className="-m-1 rounded p-1 text-white/70 hover:text-white"
              >
                <X className="size-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </FeedbackContext>
  );
}
