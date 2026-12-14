'use client';

import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Camera, Check, Loader2, MessageCircle, Sparkles, Wifi, Zap, Wrench } from 'lucide-react';
import { cn } from '@/lib/utils';
import { brand } from '@/lib/brand';
import { looksLikePhone, submitQuickLead } from '@/lib/leads';
import { trackGenerateLead } from '@/lib/analytics';

type ServiceKey = 'cctv' | 'wifi' | 'power' | 'other';

const SERVICES: { key: ServiceKey; label: string; hint: string; icon: typeof Camera }[] = [
  { key: 'cctv', label: 'CCTV cameras', hint: 'Home, business or estate', icon: Camera },
  { key: 'wifi', label: 'WiFi & networking', hint: 'Dead spots, cabling, links', icon: Wifi },
  { key: 'power', label: 'Backup power', hint: 'Inverter, battery, UPS', icon: Zap },
  { key: 'other', label: 'Something else', hint: 'IT, access control, more', icon: Wrench },
];

const SERVICE_NAME: Record<ServiceKey, string> = {
  cctv: 'CCTV installation',
  wifi: 'WiFi & networking',
  power: 'Backup power',
  other: 'Other project',
};

const SIZES: Record<Exclude<ServiceKey, 'other'>, { q: string; options: string[] }> = {
  cctv: { q: 'How many cameras roughly?', options: ['1–4 cameras', '5–8 cameras', '9–16 cameras', 'Not sure yet'] },
  wifi: {
    q: 'How big is the area?',
    options: ['Small (1–3 rooms)', 'Medium house or office', 'Large or multi-floor', 'Outdoor or building-to-building link'],
  },
  power: {
    q: 'What must stay on during load shedding?',
    options: ['WiFi and lights', 'Half the house or office', 'Whole home or business', 'Not sure yet'],
  },
};

const PLACES = ['Home', 'Business', 'Estate or complex'];
const TIMELINES = ['As soon as possible', 'This month', 'In 1–3 months', 'Just want a price'];
const INSTALL = ['Supply and install', 'Supply only'];

function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        'rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition',
        selected
          ? 'border-[#003d7a] bg-[#003d7a] text-white'
          : 'border-slate-200 bg-white text-slate-800 hover:border-[#003d7a]/50 hover:bg-sky-50/50'
      )}
    >
      {children}
    </button>
  );
}

/** 60-second guided project request: service → place → size → area/timeline → contact. */
export default function ProjectPriceWizard({ className }: { className?: string }) {
  const [step, setStep] = useState(0);
  const [service, setService] = useState<ServiceKey | null>(null);
  const [place, setPlace] = useState('');
  const [size, setSize] = useState('');
  const [notes, setNotes] = useState('');
  const [area, setArea] = useState('');
  const [timeline, setTimeline] = useState('');
  const [install, setInstall] = useState(INSTALL[0]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const totalSteps = 5;
  const sizeStep = service && service !== 'other' ? SIZES[service] : null;

  const canNext = useMemo(() => {
    if (step === 0) return !!service;
    if (step === 1) return !!place;
    if (step === 2) return service === 'other' ? notes.trim().length >= 3 : !!size;
    if (step === 3) return area.trim().length >= 2 && !!timeline;
    return true;
  }, [step, service, place, size, notes, area, timeline]);

  const next = () => canNext && setStep((s) => Math.min(s + 1, totalSteps - 1));
  const back = () => setStep((s) => Math.max(s - 1, 0));

  const pick = (setter: (v: string) => void, value: string) => {
    setter(value);
    // Single-choice steps advance on their own; it keeps the flow quick.
    const target = Math.min(step + 1, totalSteps - 1);
    setTimeout(() => setStep(target), 180);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) return setError('Please add your name.');
    if (!looksLikePhone(phone)) return setError('Please add a WhatsApp number we can reach you on.');
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('That email doesn’t look right.');
    setSending(true);
    try {
      await submitQuickLead({
        kind: 'project',
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        service: SERVICE_NAME[service || 'other'],
        urgency: timeline,
        details: {
          'For': place,
          ...(sizeStep ? { Size: size } : {}),
          Area: area.trim(),
          Timeline: timeline,
          Installation: install,
          ...(notes.trim() ? { Notes: notes.trim() } : {}),
        },
        website: honeypot,
      });
      trackGenerateLead(`project_wizard_${service}`);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send. Please try again or WhatsApp us.');
    } finally {
      setSending(false);
    }
  };

  const waText = encodeURIComponent(
    `Hi BretuneTech, I just sent a ${SERVICE_NAME[service || 'other']} request on your website (${place}, ${area}).`
  );

  return (
    <section className={cn('px-4 sm:px-6 lg:px-8', className)} aria-labelledby="project-wizard-title">
      <div className="mx-auto grid max-w-7xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* Left: pitch */}
        <div className="bg-gradient-to-br from-[#003d7a] to-[#0a5bb0] p-5 text-white md:p-8">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Free, no obligation
          </p>
          <h2 id="project-wizard-title" className="mt-3 text-xl font-bold leading-tight md:text-2xl">
            Get a price for your project in 60 seconds
          </h2>
          <p className="mt-2 text-sm text-white/80">
            Answer a few quick questions and we&apos;ll WhatsApp you a price range, usually the same working day.
          </p>
          <ul className="mt-4 hidden space-y-2 text-sm text-white/90 md:block">
            {['Local installers, not a call centre', 'Equipment and installation in one quote', 'Cape Town and nationwide supply'].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <Check className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" /> {t}
              </li>
            ))}
          </ul>
        </div>

        {/* Right: steps */}
        <div className="p-5 md:p-8">
          {done ? (
            <div className="flex h-full flex-col items-start justify-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-emerald-100">
                <Check className="h-6 w-6 text-emerald-700" aria-hidden="true" />
              </span>
              <p className="text-lg font-bold text-slate-900">Thanks {name.split(' ')[0]}, we&apos;ve got it.</p>
              <p className="text-sm text-slate-600">
                We&apos;ll WhatsApp you on <strong>{phone}</strong> with a price range. Want it faster? Message us now.
              </p>
              <a
                href={`https://wa.me/${brand.whatsapp}?text=${waText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1ebe5d]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" /> Chat on WhatsApp
              </a>
            </div>
          ) : (
            <>
              <div className="mb-4 flex items-center gap-3">
                {step > 0 ? (
                  <button type="button" onClick={back} className="grid h-8 w-8 place-items-center rounded-full text-slate-500 hover:bg-slate-100" aria-label="Back">
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                ) : null}
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                  <div className="h-full rounded-full bg-[#003d7a] transition-all duration-300" style={{ width: `${((step + 1) / totalSteps) * 100}%` }} />
                </div>
                <span className="text-xs font-medium text-slate-500">
                  {step + 1}/{totalSteps}
                </span>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.15 }}
                >
                  {step === 0 && (
                    <>
                      <p className="mb-3 text-base font-semibold text-slate-900">What do you need?</p>
                      <div className="grid grid-cols-2 gap-2.5">
                        {SERVICES.map(({ key, label, hint, icon: Icon }) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => {
                              setService(key);
                              setSize('');
                              setTimeout(() => setStep(1), 180);
                            }}
                            aria-pressed={service === key}
                            className={cn(
                              'flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition',
                              service === key ? 'border-[#003d7a] bg-sky-50' : 'border-slate-200 hover:border-[#003d7a]/50'
                            )}
                          >
                            <Icon className="h-5 w-5 text-[#003d7a]" aria-hidden="true" />
                            <span className="text-sm font-semibold text-slate-900">{label}</span>
                            <span className="text-xs text-slate-500">{hint}</span>
                          </button>
                        ))}
                      </div>
                    </>
                  )}

                  {step === 1 && (
                    <>
                      <p className="mb-3 text-base font-semibold text-slate-900">Where is it for?</p>
                      <div className="flex flex-wrap gap-2">
                        {PLACES.map((p) => (
                          <Chip key={p} selected={place === p} onClick={() => pick(setPlace, p)}>{p}</Chip>
                        ))}
                      </div>
                    </>
                  )}

                  {step === 2 && (
                    <>
                      {sizeStep ? (
                        <>
                          <p className="mb-3 text-base font-semibold text-slate-900">{sizeStep.q}</p>
                          <div className="flex flex-wrap gap-2">
                            {sizeStep.options.map((o) => (
                              <Chip key={o} selected={size === o} onClick={() => pick(setSize, o)}>{o}</Chip>
                            ))}
                          </div>
                        </>
                      ) : (
                        <>
                          <label htmlFor="wizard-notes" className="mb-2 block text-base font-semibold text-slate-900">
                            Tell us briefly what you need
                          </label>
                          <textarea
                            id="wizard-notes"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            rows={3}
                            maxLength={600}
                            placeholder="e.g. Access control for a 10-person office"
                            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-[#003d7a] focus:outline-none"
                          />
                        </>
                      )}
                    </>
                  )}

                  {step === 3 && (
                    <div className="space-y-4">
                      <div>
                        <label htmlFor="wizard-area" className="mb-2 block text-base font-semibold text-slate-900">Which area?</label>
                        <input
                          id="wizard-area"
                          value={area}
                          onChange={(e) => setArea(e.target.value)}
                          maxLength={100}
                          placeholder="e.g. Fish Hoek, Bellville, Sandton"
                          className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900 placeholder-slate-400 focus:border-[#003d7a] focus:outline-none"
                        />
                      </div>
                      <div>
                        <p className="mb-2 text-sm font-semibold text-slate-900">When do you need it?</p>
                        <div className="flex flex-wrap gap-2">
                          {TIMELINES.map((t) => (
                            <Chip key={t} selected={timeline === t} onClick={() => setTimeline(t)}>{t}</Chip>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="mb-2 text-sm font-semibold text-slate-900">Installation</p>
                        <div className="flex flex-wrap gap-2">
                          {INSTALL.map((t) => (
                            <Chip key={t} selected={install === t} onClick={() => setInstall(t)}>{t}</Chip>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {step === 4 && (
                    <form onSubmit={submit} className="space-y-3" noValidate>
                      <p className="text-base font-semibold text-slate-900">Where should we send your price?</p>
                      <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        autoComplete="name"
                        maxLength={100}
                        placeholder="Your name"
                        aria-label="Your name"
                        className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900 placeholder-slate-400 focus:border-[#003d7a] focus:outline-none"
                      />
                      <input
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        maxLength={30}
                        placeholder="WhatsApp number"
                        aria-label="WhatsApp number"
                        className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900 placeholder-slate-400 focus:border-[#003d7a] focus:outline-none"
                      />
                      <input
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        type="email"
                        autoComplete="email"
                        maxLength={200}
                        placeholder="Email (optional)"
                        aria-label="Email (optional)"
                        className="h-11 w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900 placeholder-slate-400 focus:border-[#003d7a] focus:outline-none"
                      />
                      <input
                        type="text"
                        tabIndex={-1}
                        autoComplete="off"
                        aria-hidden="true"
                        value={honeypot}
                        onChange={(e) => setHoneypot(e.target.value)}
                        className="hidden"
                        name="website"
                      />
                      {error ? <p className="text-xs font-medium text-red-600">{error}</p> : null}
                      <button
                        type="submit"
                        disabled={sending}
                        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#003d7a] text-sm font-semibold text-white hover:bg-[#002a55] disabled:opacity-60"
                      >
                        {sending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                        Get my price
                      </button>
                      <p className="text-center text-[11px] text-slate-400">We only use your details to reply about this project.</p>
                    </form>
                  )}
                </motion.div>
              </AnimatePresence>

              {(step === 2 && !sizeStep) || step === 3 ? (
                <button
                  type="button"
                  onClick={next}
                  disabled={!canNext}
                  className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#003d7a] text-sm font-semibold text-white hover:bg-[#002a55] disabled:bg-slate-200 disabled:text-slate-500"
                >
                  Continue
                </button>
              ) : null}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
