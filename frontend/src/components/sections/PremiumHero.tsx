'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, useScroll, useTransform, useSpring } from 'framer-motion';
import { getHeroSettings, HeroSettings } from '@/lib/hero-api';
import NetworkMotionPath from '@/components/sections/NetworkMotionPath';
import { ArrowRight, BatteryCharging, Cctv, CheckCircle2, Wifi, Wrench } from 'lucide-react';

const HERO_TILES = [
  { href: '/products?search=wifi', title: 'Networking & Wi-Fi', sub: 'Routers, switches, access points', Icon: Wifi },
  { href: '/products?search=cctv', title: 'CCTV & Security', sub: 'Cameras, NVRs, access control', Icon: Cctv },
  { href: '/products?search=ups', title: 'Power & Backup', sub: 'UPS, inverters, batteries', Icon: BatteryCharging },
  { href: '/services', title: 'Installation', sub: 'On-site setup and support', Icon: Wrench },
];

/* Must match backend default in hero.service.ts — mismatch caused stretch-on-refresh */
const DEFAULT_HERO_HEIGHT = 'clamp(280px, 35vh, 400px)';
const HERO_HEIGHT_CACHE_KEY = 'bretunetech-hero-height';

function resolveHeight(settings?: HeroSettings | null): string {
  const h = settings?.height?.trim();
  return h || DEFAULT_HERO_HEIGHT;
}

function writeCachedHeroHeight(height: string) {
  try {
    localStorage.setItem(HERO_HEIGHT_CACHE_KEY, height);
  } catch {
    /* ignore */
  }
}

/* ── Networking Node Component ───────────────────────────────── */
interface NodeProps {
  x: number;
  y: number;
  size: string;
  delay: number;
  color: string;
}

const NetworkNode: React.FC<NodeProps> = ({ x, y, size, delay, color }) => {
  return (
    <motion.div
      className="absolute rounded-full"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        width: size,
        height: size,
        background: `radial-gradient(circle at 30% 30%, ${color}, ${color}40)`,
        boxShadow: `0 0 20px ${color}60, 0 0 40px ${color}30`,
      }}
      initial={{ scale: 0, opacity: 0 }}
      animate={{
        scale: [0.8, 1, 0.8],
        opacity: [0.6, 1, 0.6],
        y: [0, -10, 0],
      }}
      transition={{
        duration: 4,
        delay,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
    />
  );
};

/* ── Connection Line Component ───────────────────────────────── */
interface ConnectionLineProps {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  delay: number;
}

const ConnectionLine: React.FC<ConnectionLineProps> = ({ x1, y1, x2, y2, delay }) => {
  const length = Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
  const angle = Math.atan2(y2 - y1, x2 - x1) * (180 / Math.PI);

  return (
    <motion.div
      className="absolute origin-left"
      style={{
        left: `${x1}%`,
        top: `${y1}%`,
        width: `${length}%`,
        height: '1px',
        background: 'linear-gradient(90deg, transparent, #003d7a80, transparent)',
        transform: `rotate(${angle}deg)`,
      }}
      initial={{ scaleX: 0, opacity: 0 }}
      animate={{
        scaleX: [0, 1, 0],
        opacity: [0, 0.6, 0],
      }}
      transition={{
        duration: 3,
        delay,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
    />
  );
};

/* ── WiFi Signal Component ───────────────────────────────── */
const WiFiSignal: React.FC<{ x: number; y: number; delay: number }> = ({ x, y, delay }) => {
  return (
    <motion.div
      className="absolute"
      style={{ left: `${x}%`, top: `${y}%` }}
      initial={{ scale: 0, opacity: 0 }}
      animate={{
        scale: [0, 1.5, 2],
        opacity: [0.8, 0.4, 0],
      }}
      transition={{
        duration: 2,
        delay,
        repeat: Infinity,
        ease: 'easeOut',
      }}
    >
      {[1, 2, 3].map((i) => (
        <motion.div
          key={i}
          className="absolute rounded-full border-2 border-orange-500/30"
          style={{
            width: `${i * 30}px`,
            height: `${i * 30}px`,
            left: `-${i * 15}px`,
            top: `-${i * 15}px`,
          }}
          initial={{ scale: 0 }}
          animate={{ scale: [0, 1, 0] }}
          transition={{
            duration: 2,
            delay: delay + i * 0.2,
            repeat: Infinity,
            ease: 'easeOut',
          }}
        />
      ))}
    </motion.div>
  );
};

/* ── Glowing Particle Component ───────────────────────────────── */
const Particle: React.FC<{ x: number; y: number; delay: number; size: string }> = ({ x, y, delay, size }) => {
  return (
    <motion.div
      className="absolute rounded-full bg-orange-400"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        width: size,
        height: size,
        boxShadow: '0 0 10px #f97316, 0 0 20px #f97316',
      }}
      initial={{ opacity: 0, y: 0 }}
      animate={{
        opacity: [0, 1, 0],
        y: [0, -50, -100],
      }}
      transition={{
        duration: 4,
        delay,
        repeat: Infinity,
        ease: 'easeOut',
      }}
    />
  );
};

interface PremiumHeroProps {
  /** Server-fetched settings — eliminates height flash on refresh */
  initialSettings?: HeroSettings | null;
}

/* ── Main Premium Hero Component ───────────────────────────────── */
const PremiumHero: React.FC<PremiumHeroProps> = ({ initialSettings = null }) => {
  const { scrollY } = useScroll();
  const y1 = useTransform(scrollY, [0, 500], [0, -50]);
  const y2 = useTransform(scrollY, [0, 500], [0, -100]);
  const y3 = useTransform(scrollY, [0, 500], [0, -150]);

  const springY1 = useSpring(y1, { stiffness: 100, damping: 30 });
  const springY2 = useSpring(y2, { stiffness: 100, damping: 30 });
  const springY3 = useSpring(y3, { stiffness: 100, damping: 30 });

  const initialHeight = resolveHeight(initialSettings);
  const [settings, setSettings] = useState<HeroSettings | null>(initialSettings);
  // Lock height from first paint — never change it after mount (prevents stretch → snap)
  const [heroHeight] = useState(initialHeight);
  // Particles use Math.random — generate only on client after mount to avoid hydration mismatch
  const [particles, setParticles] = useState<
    { x: number; y: number; delay: number; size: string }[]
  >([]);

  useEffect(() => {
    writeCachedHeroHeight(heroHeight);

    // If SSR already provided settings, only refresh content in background (height stays locked)
    getHeroSettings()
      .then((data) => {
        setSettings(data);
        writeCachedHeroHeight(resolveHeight(data));
      })
      .catch(() => {});
  }, [heroHeight]);

  useEffect(() => {
    if (!settings?.particleConfig) {
      setParticles([]);
      return;
    }
    const { count, sizeMin, sizeMax } = settings.particleConfig;
    setParticles(
      Array.from({ length: count }, () => ({
        x: Math.random() * 100,
        y: Math.random() * 100,
        delay: Math.random() * 3,
        size: `${Math.random() * (sizeMax - sizeMin) + sizeMin}px`,
      }))
    );
  }, [settings?.particleConfig]);

  return (
    <div
      className="relative w-full overflow-hidden"
      style={{ height: heroHeight, minHeight: heroHeight, maxHeight: heroHeight }}
    >
      {!settings ? (
        <div className="absolute inset-0 bg-gradient-to-br from-[#001a3d] via-[#003d7a] to-[#002244]" />
      ) : (
        <>
          {settings.backgroundColor ? (
            <div className="absolute inset-0" style={{ backgroundColor: settings.backgroundColor }} />
          ) : settings.backgroundImageUrl ? (
            <Image
              src={settings.backgroundImageUrl}
              alt=""
              fill
              priority
              sizes="100vw"
              className="object-cover"
            />
          ) : (
            <div className="absolute inset-0" style={{ background: settings.backgroundGradient }} />
          )}

          <motion.div style={{ y: springY3 }} className="absolute inset-0">
            {settings.nodes.slice(0, 4).map((node, i) => (
              <NetworkNode key={i} {...node} />
            ))}
          </motion.div>

          <motion.div style={{ y: springY2 }} className="absolute inset-0">
            {settings.nodes.slice(4, 8).map((node, i) => (
              <NetworkNode key={i + 4} {...node} />
            ))}
          </motion.div>

          <motion.div style={{ y: springY2 }} className="absolute inset-0">
            {settings.connectionLines.map((conn, i) => (
              <ConnectionLine key={i} {...conn} />
            ))}
          </motion.div>

          {/* GSAP MotionPath: signal packet travels the network curve */}
          <NetworkMotionPath />

          {/* Darken the left side so the copy stays crisp over the background */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#001a3d]/80 via-[#001a3d]/40 to-transparent" />

          <div className="relative z-10 mx-auto grid h-full w-full max-w-7xl grid-cols-1 items-center gap-8 px-6 py-6 lg:grid-cols-[1.15fr_1fr] lg:px-8">
            {/* Left: admin-managed copy */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="text-center lg:text-left"
            >
              {settings.badge.visible && (
                <span className="inline-block rounded-full bg-orange-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-orange-300 ring-1 ring-orange-400/30">
                  {settings.badge.text}
                </span>
              )}
              {/* h2: the homepage carries a single page-level H1 above the hero. */}
              <h2 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight text-white lg:text-[2.1rem] xl:text-[2.4rem]">
                {settings.headline}{' '}
                <span className="text-orange-400">{settings.headlineHighlight}</span>
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-blue-50/90 lg:mx-0 lg:text-base">
                {settings.subheadline}
              </p>

              {settings.contentImageUrl && (
                <Image
                  src={settings.contentImageUrl}
                  alt=""
                  width={640}
                  height={256}
                  className="mx-auto mt-4 max-h-32 w-auto max-w-full rounded-lg object-contain lg:mx-0"
                  priority={!settings.backgroundImageUrl}
                  loading={settings.backgroundImageUrl ? 'lazy' : undefined}
                />
              )}

              <div className="mt-5 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
                {settings.ctaButtons.map((cta, i) => (
                  <Link
                    key={i}
                    href={cta.link}
                    className={`rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors ${
                      cta.style === 'primary'
                        ? 'bg-orange-500 text-white shadow-lg shadow-orange-900/20 hover:bg-orange-600'
                        : 'border border-white/40 bg-white/5 text-white hover:bg-white/15'
                    }`}
                  >
                    {cta.text}
                  </Link>
                ))}
              </div>

              <ul className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[13px] text-white/85 lg:justify-start">
                {settings.trustIndicators
                  .filter((t) => t.visible)
                  .map((indicator, i) => (
                    <li key={i} className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                      {indicator.text}
                    </li>
                  ))}
              </ul>
            </motion.div>

            {/* Right: quick ways into the store */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="hidden grid-cols-2 gap-3 lg:grid"
            >
              {HERO_TILES.map(({ href, title, sub, Icon }) => (
                <Link
                  key={title}
                  href={href}
                  className="group flex items-start gap-3 rounded-xl border border-white/15 bg-white/[0.07] p-4 text-white transition-colors hover:border-white/30 hover:bg-white/[0.12]"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-[#003d7a]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1 text-sm font-semibold">
                      {title}
                      <ArrowRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                    </span>
                    <span className="mt-0.5 block text-xs leading-snug text-blue-100/80">{sub}</span>
                  </span>
                </Link>
              ))}
            </motion.div>
          </div>
        </>
      )}
    </div>
  );
};

export default PremiumHero;
