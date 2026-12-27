import { useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { useSystemSettings } from "../../features/settings/systemSettings";

const TAB_TRANSITION_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export interface TabTransitionProps {
  transitionKey: string;
  children: ReactNode;
  className?: string;
}

export function TabTransition({
  transitionKey,
  children,
  className,
}: TabTransitionProps) {
  const osReducedMotion = useReducedMotion();
  const { settings } = useSystemSettings();
  const reduced = Boolean(osReducedMotion) || settings.reduceMotion;

  const [state, setState] = useState<{ lastKey: string; hasSwitched: boolean }>(
    { lastKey: transitionKey, hasSwitched: false }
  );

  if (state.lastKey !== transitionKey) {
    setState({ lastKey: transitionKey, hasSwitched: true });
  }

  const shouldAnimate = state.hasSwitched && !reduced;

  return (
    <motion.div
      key={transitionKey}
      data-tab-transition-key={transitionKey}
      className={className}
      initial={shouldAnimate ? { opacity: 0, y: 4 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={
        shouldAnimate
          ? { duration: 0.2, ease: TAB_TRANSITION_EASE }
          : { duration: 0 }
      }
    >
      {children}
    </motion.div>
  );
}
