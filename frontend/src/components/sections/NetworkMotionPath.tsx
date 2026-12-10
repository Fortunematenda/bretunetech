'use client';

import { useEffect, useId, useRef, useState } from 'react';
import gsap from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(MotionPathPlugin, useGSAP);

export type NetworkMotionVariant = 'hero' | 'install' | 'success';

type Props = {
  className?: string;
  /** hero = looping backbone; install = quote→site path; success = one-shot confirm */
  variant?: NetworkMotionVariant;
};

const VARIANTS: Record<
  NetworkMotionVariant,
  {
    viewBox: string;
    path: string;
    secondary?: string;
    duration: number;
    loop: boolean;
    pause: number;
    strokeOpacity: number;
    pulse: boolean;
  }
> = {
  hero: {
    viewBox: '0 0 1200 400',
    path: 'M40,280 C180,80 320,320 480,160 C640,20 760,300 920,120 C1040,20 1120,180 1160,90',
    secondary: 'M80,320 C220,200 380,340 560,220 C740,100 860,280 1080,160',
    duration: 5.5,
    loop: true,
    pause: 1.2,
    strokeOpacity: 0.28,
    pulse: true,
  },
  install: {
    viewBox: '0 0 1000 280',
    // Quote → plan → on-site install arc
    path: 'M40,200 C160,60 280,220 420,120 C560,30 680,200 820,90 C900,40 960,110 980,70',
    secondary: 'M60,240 C200,140 340,250 520,160 C700,70 840,180 960,120',
    duration: 4.8,
    loop: true,
    pause: 1.6,
    strokeOpacity: 0.35,
    pulse: true,
  },
  success: {
    viewBox: '0 0 640 200',
    // Cart → confirm → delivered check
    path: 'M40,140 C120,40 220,160 320,80 C420,20 500,120 600,60',
    duration: 2.4,
    loop: false,
    pause: 0,
    strokeOpacity: 0.22,
    pulse: false,
  },
};

/**
 * Signal packet on an SVG network path (GSAP MotionPath).
 * Static SVG only when the user prefers reduced motion.
 */
export default function NetworkMotionPath({
  className = '',
  variant = 'hero',
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const reactId = useId().replace(/:/g, '');
  const pathId = `bt-net-path-${reactId}`;
  const packetId = `bt-net-packet-${reactId}`;
  const cfg = VARIANTS[variant];

  // Mount animation only after hydration so GSAP never races SSR markup.
  useEffect(() => {
    setReady(true);
  }, []);

  useGSAP(
    () => {
      if (!ready) return;
      const reduce =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce) return;

      const packet = `#${packetId}`;
      const path = `#${pathId}`;

      gsap.set(packet, { opacity: 0, transformOrigin: '50% 50%' });

      const tl = gsap.timeline({
        repeat: cfg.loop ? -1 : 0,
        defaults: { ease: 'none' },
      });

      tl.fromTo(packet, { opacity: 0 }, { opacity: 1, duration: 0.28 })
        .to(
          packet,
          {
            duration: cfg.duration,
            motionPath: {
              path,
              align: path,
              alignOrigin: [0.5, 0.5],
              autoRotate: true,
            },
          },
          0,
        )
        .to(packet, { opacity: cfg.loop ? 0 : 1, duration: 0.35 }, '-=0.4');

      if (cfg.loop && cfg.pause > 0) {
        tl.to({}, { duration: cfg.pause });
      }

      if (cfg.pulse) {
        gsap.to(`#${pathId}`, {
          strokeOpacity: Math.min(cfg.strokeOpacity + 0.28, 0.7),
          duration: 1.8,
          yoyo: true,
          repeat: -1,
          ease: 'sine.inOut',
        });
      }
    },
    { scope: rootRef, dependencies: [variant, ready] },
  );

  if (!ready) return null;

  return (
    <div
      ref={rootRef}
      className={`pointer-events-none absolute inset-0 z-[1] overflow-hidden ${className}`}
      aria-hidden
    >
      <svg
        className="h-full w-full"
        viewBox={cfg.viewBox}
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <linearGradient id={`bt-net-grad-${reactId}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0" />
            <stop offset="40%" stopColor="#7dd3fc" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#fb923c" stopOpacity="0.85" />
          </linearGradient>
          <filter id={`bt-net-glow-${reactId}`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <path
          id={pathId}
          d={cfg.path}
          stroke={`url(#bt-net-grad-${reactId})`}
          strokeWidth="2"
          strokeOpacity={cfg.strokeOpacity}
          strokeLinecap="round"
        />

        {cfg.secondary ? (
          <path
            d={cfg.secondary}
            stroke="#7dd3fc"
            strokeWidth="1"
            strokeOpacity="0.14"
            strokeDasharray="6 10"
            strokeLinecap="round"
          />
        ) : null}

        <g id={packetId} opacity="0" filter={`url(#bt-net-glow-${reactId})`}>
          <circle r="5" fill="#fb923c" />
          <circle r="10" fill="#fb923c" fillOpacity="0.25" />
          <rect x="-7" y="-2.5" width="14" height="5" rx="1.5" fill="#e0f2fe" fillOpacity="0.9" />
        </g>
      </svg>
    </div>
  );
}
