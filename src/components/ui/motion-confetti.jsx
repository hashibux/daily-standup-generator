import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { animate } from "motion/react";
import "./motion-confetti-utils/index.css";

// ── MotionConfetti ──────────────────────────────────────────────────
// The motion-confetti component from the design library, ported to JSX
// and wired to our Copy button: instead of its own "Celebrate" trigger,
// the parent calls `ref.current.fire(origin)` and the burst blooms from
// that point. Particle physics/keyframes are unchanged from the source.

const colors = ["#26ccff", "#a25afd", "#ff5e7e", "#88ff5a", "#fcff42", "#ffa62d", "#ff36ff"];
const shapes = ["circle", "rect", "rect", "strip", "strip"];
const keyframeCount = 40;
const popWindow = 0.08;

function buildKeyframes({
  angle,
  startVelocity,
  decay,
  gravity,
  drift,
  wobbleSpeed,
  wobbleOffset,
  size,
  ticks,
  tiltRotations,
  rotation,
}) {
  const transforms = [];
  const opacities = [];
  let velocity = startVelocity;
  let x = 0;
  let y = 0;
  let wobble = wobbleOffset;
  let tick = 0;

  for (let i = 0; i <= keyframeCount; i++) {
    const t = i / keyframeCount;
    if (i > 0) {
      const targetTick = Math.round((i * ticks) / keyframeCount);
      while (tick < targetTick) {
        x += Math.cos(angle) * velocity + drift;
        y += Math.sin(angle) * velocity + gravity * 3;
        velocity *= decay;
        wobble += wobbleSpeed;
        tick++;
      }
    }
    const translateX = i === 0 ? 0 : x + Math.cos(wobble) * 15 * size;
    const translateY = y;
    let scale;
    if (t < popWindow * 0.6) scale = (t / (popWindow * 0.6)) * 1.15;
    else if (t < popWindow) scale = 1.15 - ((t - popWindow * 0.6) / (popWindow * 0.4)) * 0.15;
    else scale = 1;
    const tilt = tiltRotations * 360 * t;
    let opacity;
    if (t <= 0.5) opacity = 1;
    else if (t <= 0.8) opacity = 1 - ((t - 0.5) / 0.3) * 0.5;
    else opacity = 0.5 - ((t - 0.8) / 0.2) * 0.5;
    transforms.push(
      `translate(${translateX}px, ${translateY}px) scale(${scale}) rotateY(${tilt}deg) rotate(${rotation}deg)`
    );
    opacities.push(opacity);
  }

  return { transform: transforms, opacity: opacities };
}

function ParticleDot({ particle }) {
  const ref = useRef(null);
  const { keyframes, duration, size, color, shape } = particle;
  const width = shape === "strip" ? size * 0.3 : shape === "rect" ? size * 0.7 : size;
  const height = shape === "strip" ? size * 2 : size;
  const radius = shape === "circle" ? "50%" : shape === "strip" ? size * 0.12 : 2;

  useEffect(() => {
    if (!ref.current) return;
    const playback = animate(ref.current, keyframes, { duration, ease: "linear" });
    return () => playback.cancel();
  }, [keyframes, duration]);

  return (
    <div
      ref={ref}
      style={{
        position: "absolute",
        width,
        height,
        borderRadius: radius,
        backgroundColor: color,
        willChange: "transform, opacity",
        pointerEvents: "none",
      }}
    />
  );
}

function prefersReducedMotion() {
  try {
    return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

const MotionConfetti = forwardRef(function MotionConfetti(
  {
    particleCount = 60,
    startVelocity = 25,
    spread = 100,
    decay = 0.91,
    gravity = 1,
    drift = 0,
    duration = 2.5,
    size = 1,
  },
  ref
) {
  const [bursts, setBursts] = useState([]);
  const nextId = useRef(0);

  const fire = useCallback(
    (origin) => {
      if (prefersReducedMotion()) return;
      // Phones render fewer particles: 60 motion-driven dots is a lot
      // for a mid-range mobile GPU during a 2.5s burst.
      const count = window.innerWidth < 640 ? Math.round(particleCount * 0.7) : particleCount;
      const id = nextId.current++;
      const ticks = Math.round(duration * 60);
      const particles = Array.from({ length: count }, () => {
        const spreadRad = spread * (Math.PI / 180);
        const angle = -Math.PI / 2 + (0.5 * spreadRad - Math.random() * spreadRad);
        const velocity = startVelocity * 0.5 + Math.random() * startVelocity;
        return {
          keyframes: buildKeyframes({
            angle,
            startVelocity: velocity,
            decay,
            gravity,
            drift,
            wobbleSpeed: Math.min(0.11, Math.random() * 0.1 + 0.05),
            wobbleOffset: Math.random() * 10,
            size,
            ticks,
            tiltRotations: 2 + Math.random() * 4,
            rotation: Math.random() * 360,
          }),
          duration,
          size: 6 * size + Math.random() * 6 * size,
          color: colors[Math.floor(Math.random() * colors.length)],
          shape: shapes[Math.floor(Math.random() * shapes.length)],
        };
      });
      const point = origin ?? {
        x: window.innerWidth / 2,
        y: window.innerHeight * 0.65,
      };
      setBursts((current) => [...current, { id, particles, origin: point }]);
      setTimeout(() => {
        setBursts((current) => current.filter((burst) => burst.id !== id));
      }, (duration + 0.5) * 1000);
    },
    [particleCount, startVelocity, spread, decay, gravity, drift, duration, size]
  );

  useImperativeHandle(ref, () => ({ fire }), [fire]);

  return (
    <div className="confetti-stage" aria-hidden="true">
      <div className="confetti-root">
        {bursts.map((burst) => (
          <div
            key={burst.id}
            className="confetti-burst"
            style={{ left: `${burst.origin.x}px`, top: `${burst.origin.y}px` }}
          >
            {burst.particles.map((particle, index) => (
              <ParticleDot key={index} particle={particle} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
});

export default MotionConfetti;
