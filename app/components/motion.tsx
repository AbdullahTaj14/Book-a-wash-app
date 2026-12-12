"use client";

import { MotionConfig, motion } from "framer-motion";

/** App-wide defaults. Turns movement off for people who ask for less motion. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ type: "spring", stiffness: 500, damping: 40 }}
    >
      {children}
    </MotionConfig>
  );
}

/** The filled background of the selected choice. Slides between choices in a group. */
export function Selected({ group }: { group: string }) {
  return (
    <motion.span
      aria-hidden
      layoutId={`selected-${group}`}
      className="absolute -inset-px -z-10 bg-water"
      style={{ borderRadius: 8 }}
    />
  );
}

// Fixed values, so the server and browser render the same bubbles.
const BUBBLES = [
  { left: "58%", size: 44, duration: 13, delay: -2 },
  { left: "66%", size: 90, duration: 17, delay: -9 },
  { left: "73%", size: 28, duration: 10, delay: -5 },
  { left: "79%", size: 130, duration: 21, delay: -14 },
  { left: "86%", size: 56, duration: 14, delay: -1 },
  { left: "92%", size: 84, duration: 18, delay: -11 },
  { left: "97%", size: 36, duration: 11, delay: -7 },
];

/** Decorative soap bubbles rising behind the home page headline. */
export function Bubbles() {
  return (
    <div aria-hidden className="absolute inset-0 -z-10">
      {BUBBLES.map((b) => (
        <motion.span
          key={b.left}
          className="absolute rounded-full border border-white/40 bg-white/10"
          style={{ left: b.left, width: b.size, height: b.size, bottom: -b.size }}
          animate={{ y: [0, -700], x: [0, 14, -10, 0] }}
          transition={{
            duration: b.duration,
            delay: b.delay,
            repeat: Infinity,
            ease: "linear",
          }}
        />
      ))}
    </div>
  );
}
