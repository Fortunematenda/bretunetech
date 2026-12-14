'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, MapPin, X } from 'lucide-react';
import { loadGoogleMaps } from '@/components/AddressAutocomplete';
import { cn } from '@/lib/utils';

type Prediction = {
  place_id: string;
  description: string;
  structured_formatting?: { main_text?: string; secondary_text?: string };
};

interface Props {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  maxLength?: number;
}

function placeDropdown(input: HTMLInputElement) {
  const rect = input.getBoundingClientRect();
  // position:fixed → use viewport coords only (do NOT add scrollY/scrollX)
  return {
    top: rect.bottom + 4,
    left: rect.left,
    width: rect.width,
  };
}

/**
 * Google Places suggestions for suburb / city / area (ZA), with plain-text fallback.
 */
export default function AreaAutocomplete({
  id,
  value,
  onChange,
  placeholder = 'e.g. Fish Hoek, Bellville, Sandton',
  className,
  maxLength = 120,
}: Props) {
  const [mapsReady, setMapsReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<Prediction[]>([]);
  const [open, setOpen] = useState(false);
  const [dropdown, setDropdown] = useState({ top: 0, left: 0, width: 0 });
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const serviceRef = useRef<any>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const syncDropdownPosition = useCallback(() => {
    if (!inputRef.current) return;
    setDropdown(placeDropdown(inputRef.current));
  }, []);

  useEffect(() => {
    let mounted = true;
    loadGoogleMaps()
      .then(() => {
        if (!mounted || !window.google?.maps?.places) return;
        serviceRef.current = new window.google.maps.places.AutocompleteService();
        setMapsReady(true);
      })
      .catch(() => {
        if (mounted) setMapsReady(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onScrollOrResize = () => syncDropdownPosition();
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [open, syncDropdownPosition]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    const q = value.trim();
    if (!mapsReady || !serviceRef.current || q.length < 2) {
      setSuggestions([]);
      setOpen(false);
      setLoading(false);
      return;
    }

    setLoading(true);
    debounceRef.current = setTimeout(() => {
      const applyPredictions = (predictions: Prediction[] | null, status: string) => {
        setLoading(false);
        const ok = status === window.google.maps.places.PlacesServiceStatus.OK && predictions?.length;
        if (ok) {
          setSuggestions(predictions!);
          if (inputRef.current) {
            setDropdown(placeDropdown(inputRef.current));
            setOpen(true);
          }
          return true;
        }
        setSuggestions([]);
        setOpen(false);
        return false;
      };

      // Prefer areas/cities; if Google returns nothing (common for short suburb prefixes),
      // retry without a type filter so suburbs like “Kommetjie” still appear.
      serviceRef.current.getPlacePredictions(
        {
          input: q,
          componentRestrictions: { country: 'za' },
          types: ['(regions)'],
        },
        (predictions: Prediction[] | null, status: string) => {
          if (applyPredictions(predictions, status)) return;
          serviceRef.current.getPlacePredictions(
            {
              input: q,
              componentRestrictions: { country: 'za' },
            },
            applyPredictions,
          );
        },
      );
    }, 200);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [value, mapsReady]);

  useEffect(() => {
    const onDocClick = (event: MouseEvent) => {
      if (
        listRef.current &&
        !listRef.current.contains(event.target as Node) &&
        !inputRef.current?.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const pick = (prediction: Prediction) => {
    const main = prediction.structured_formatting?.main_text?.trim();
    const secondary = prediction.structured_formatting?.secondary_text?.trim();
    const label = main && secondary ? `${main}, ${secondary.replace(/, South Africa$/i, '').trim()}` : prediction.description;
    onChange(label.slice(0, maxLength));
    setSuggestions([]);
    setOpen(false);
  };

  const input = (
    <div className="relative">
      <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
      <input
        ref={inputRef}
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value.slice(0, maxLength))}
        onFocus={() => {
          if (suggestions.length > 0 && inputRef.current) {
            setDropdown(placeDropdown(inputRef.current));
            setOpen(true);
          }
        }}
        autoComplete="off"
        maxLength={maxLength}
        placeholder={placeholder}
        className={cn(
          'h-11 w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-10 text-sm text-slate-900 placeholder-slate-400 focus:border-[#003d7a] focus:outline-none',
          className,
        )}
      />
      {loading ? (
        <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-slate-400" aria-hidden="true" />
      ) : value ? (
        <button
          type="button"
          onClick={() => {
            onChange('');
            setSuggestions([]);
            setOpen(false);
            inputRef.current?.focus();
          }}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:text-slate-600"
          aria-label="Clear area"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : null}
      {!mapsReady && value.trim().length >= 2 ? (
        <p className="mt-1 text-[11px] text-slate-400">Type your suburb or city — suggestions load when Maps is available.</p>
      ) : null}
    </div>
  );

  if (typeof document === 'undefined' || !open || suggestions.length === 0) {
    return input;
  }

  return (
    <>
      {input}
      {createPortal(
        <div
          ref={listRef}
          role="listbox"
          className="fixed z-[9999] max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg"
          style={{ top: dropdown.top, left: dropdown.left, width: dropdown.width }}
          onMouseDown={(e) => e.preventDefault()}
        >
          {suggestions.map((s) => (
            <button
              key={s.place_id}
              type="button"
              role="option"
              onClick={() => pick(s)}
              className="flex w-full items-start gap-2 px-3 py-2.5 text-left text-sm text-slate-700 transition-colors hover:bg-sky-50"
            >
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block font-medium text-slate-900">
                  {s.structured_formatting?.main_text || s.description}
                </span>
                {s.structured_formatting?.secondary_text ? (
                  <span className="block text-xs text-slate-500">{s.structured_formatting.secondary_text}</span>
                ) : null}
              </span>
            </button>
          ))}
        </div>,
        document.body,
      )}
    </>
  );
}
