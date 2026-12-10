import { cn } from '@/lib/utils';
import type { SupplierAvailabilityInfo } from '@/lib/supplier-availability';

/** Product-page note for supplier-held items: a label instead of a stock count. */
export function SupplierAvailabilityNote({ info, className }: { info: SupplierAvailabilityInfo; className?: string }) {
  return (
    <div className={cn('flex items-start gap-2.5 rounded-xl border px-3 py-3', info.box, className)}>
      <span aria-hidden="true" className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', info.dot)} />
      <div>
        <p className={cn('text-sm font-semibold', info.tone)}>{info.label}</p>
        <p className="mt-0.5 text-xs leading-5">{info.detail}</p>
      </div>
    </div>
  );
}
