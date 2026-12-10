'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Percent, RefreshCw, TrendingDown, TrendingUp, Undo2 } from 'lucide-react';
import { adminApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';
import { formatPrice } from '@/lib/utils';
import { appToast } from '@/lib/toast';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import { useAdminConfirm } from '@/components/admin/useAdminConfirm';
import { Button } from '@/components/ui/button';

type SampleRow = {
  id: string;
  sku: string | null;
  name: string;
  sellingPrice: number;
  newSelling: number;
  originalPrice: number | null;
  newOriginal: number | null;
};

type BackupRow = {
  fileName: string;
  size: number;
  modifiedAt: string;
  percent: number | null;
  productCount: number | null;
};

export default function AdminPriceAdjustPage() {
  const { token } = useAuthStore();
  const { confirm, dialog } = useAdminConfirm();

  const [percentInput, setPercentInput] = useState('5');
  const [direction, setDirection] = useState<'increase' | 'decrease'>('increase');
  const [busy, setBusy] = useState(false);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [preview, setPreview] = useState<{
    percent: number;
    total: number;
    sample: SampleRow[];
  } | null>(null);
  const [lastBackup, setLastBackup] = useState<string | null>(null);
  const [backups, setBackups] = useState<BackupRow[]>([]);

  const signedPercent = useMemo(() => {
    const n = Number(percentInput);
    if (!Number.isFinite(n) || n <= 0) return null;
    return direction === 'increase' ? n : -n;
  }, [percentInput, direction]);

  const loadBackups = useCallback(async () => {
    if (!token) return;
    try {
      const res = await adminApi.priceAdjustBackups(token);
      setBackups(res.backups || []);
    } catch {
      /* non-fatal */
    }
  }, [token]);

  useEffect(() => {
    loadBackups();
  }, [loadBackups]);

  async function runPreview() {
    if (!token || signedPercent == null) {
      appToast.error('Enter a percent greater than 0');
      return;
    }
    setPreviewBusy(true);
    try {
      const res = await adminApi.priceAdjustPreview(token, signedPercent);
      setPreview({ percent: res.percent, total: res.total, sample: res.sample });
      appToast.success(`Preview ready — ${res.total} products`);
    } catch (e: any) {
      appToast.error(e?.message || 'Preview failed');
    } finally {
      setPreviewBusy(false);
    }
  }

  async function runApply() {
    if (!token || signedPercent == null) {
      appToast.error('Enter a percent greater than 0');
      return;
    }
    if (!preview || preview.percent !== signedPercent) {
      appToast.error('Run Preview first with the same percent');
      return;
    }

    const ok = await confirm({
      title: `${direction === 'increase' ? 'Increase' : 'Decrease'} all prices by ${Math.abs(signedPercent)}%?`,
      description: `This updates ${preview.total} products. A backup is saved first. Do not run apply twice — that compounds the change.`,
      confirmLabel: 'Apply now',
      variant: 'danger',
    });
    if (!ok) return;

    setBusy(true);
    try {
      const res = await adminApi.priceAdjustApply(token, signedPercent, 'ADJUST PRICES');
      setLastBackup(res.backupFile);
      setPreview(null);
      appToast.success(`Updated ${res.updated} products. Backup: ${res.backupFile}`);
      await loadBackups();
    } catch (e: any) {
      appToast.error(e?.message || 'Apply failed');
    } finally {
      setBusy(false);
    }
  }

  async function runRestore(fileName: string) {
    if (!token) return;
    const ok = await confirm({
      title: 'Restore prices from backup?',
      description: `Restores selling and “was” prices from ${fileName}.`,
      confirmLabel: 'Restore',
      variant: 'danger',
    });
    if (!ok) return;

    setBusy(true);
    try {
      const res = await adminApi.priceAdjustRestore(token, fileName, 'RESTORE PRICES');
      appToast.success(`Restored ${res.restored} products`);
      setPreview(null);
      await loadBackups();
    } catch (e: any) {
      appToast.error(e?.message || 'Restore failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {dialog}
      <AdminPageHeader
        title="Bulk price adjust"
        description="Increase or decrease every product’s retail price by a percentage. Cost price is never changed. A backup is written before apply."
      />

      <div className="rounded-xl border border-gray-200 bg-white p-5 space-y-4 max-w-2xl">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setDirection('increase')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold border ${
              direction === 'increase'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : 'bg-white border-gray-200 text-gray-600'
            }`}
          >
            <TrendingUp className="w-4 h-4" /> Increase
          </button>
          <button
            type="button"
            onClick={() => setDirection('decrease')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold border ${
              direction === 'decrease'
                ? 'bg-amber-50 border-amber-300 text-amber-900'
                : 'bg-white border-gray-200 text-gray-600'
            }`}
          >
            <TrendingDown className="w-4 h-4" /> Decrease
          </button>
        </div>

        <label className="block">
          <span className="text-sm font-medium text-gray-700">Percent</span>
          <div className="mt-1 flex items-center gap-2">
            <div className="relative w-40">
              <input
                type="number"
                min={0.01}
                max={100}
                step={0.1}
                value={percentInput}
                onChange={(e) => setPercentInput(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 pr-8 text-sm font-semibold text-gray-900 placeholder:text-gray-400 [color-scheme:light]"
              />
              <Percent className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
            </div>
            <span className="text-sm text-gray-700">
              {signedPercent == null
                ? 'Enter a value'
                : `${direction === 'increase' ? '+' : '−'}${Math.abs(signedPercent)}% on selling & was prices`}
            </span>
          </div>
        </label>

        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={previewBusy || busy} onClick={runPreview}>
            {previewBusy ? <RefreshCw className="w-4 h-4 animate-spin" /> : null}
            Preview
          </Button>
          <Button type="button" disabled={busy || !preview} onClick={runApply}>
            {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : null}
            Apply to all products
          </Button>
        </div>

        <p className="text-xs text-gray-500">
          Always preview first. Applying twice compounds the change (e.g. 5% then 5% ≈ 10%). Use Restore to undo.
        </p>
      </div>

      {preview && (
        <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
            <p className="text-sm font-semibold text-gray-900">
              Preview: {preview.total} products · {preview.percent > 0 ? '+' : ''}
              {preview.percent}%
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs text-gray-500">
                <tr>
                  <th className="px-4 py-2 font-medium">SKU</th>
                  <th className="px-4 py-2 font-medium">Product</th>
                  <th className="px-4 py-2 font-medium">Current</th>
                  <th className="px-4 py-2 font-medium">New</th>
                </tr>
              </thead>
              <tbody>
                {preview.sample.map((row) => (
                  <tr key={row.id} className="border-t border-gray-100">
                    <td className="px-4 py-2 font-mono text-xs text-gray-500">{row.sku || '—'}</td>
                    <td className="px-4 py-2 text-gray-800 max-w-xs truncate">{row.name}</td>
                    <td className="px-4 py-2">{formatPrice(row.sellingPrice)}</td>
                    <td className="px-4 py-2 font-semibold text-[#003d7a]">{formatPrice(row.newSelling)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {preview.total > preview.sample.length && (
            <p className="px-4 py-2 text-xs text-gray-500 border-t border-gray-100">
              Showing {preview.sample.length} of {preview.total} products
            </p>
          )}
        </div>
      )}

      {lastBackup && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          Last apply backup: <span className="font-mono text-xs">{lastBackup}</span>
        </div>
      )}

      <div className="rounded-xl border border-gray-200 bg-white overflow-hidden max-w-3xl">
        <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
          <p className="text-sm font-semibold text-gray-900">Backups</p>
          <Button type="button" variant="ghost" size="sm" onClick={loadBackups}>
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </Button>
        </div>
        {backups.length === 0 ? (
          <p className="px-4 py-6 text-sm text-gray-500">No price backups yet.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {backups.map((b) => (
              <li key={b.fileName} className="px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-mono text-xs text-gray-800 truncate">{b.fileName}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {new Date(b.modifiedAt).toLocaleString()}
                    {b.percent != null ? ` · ${b.percent > 0 ? '+' : ''}${b.percent}%` : ''}
                    {b.productCount != null ? ` · ${b.productCount} products` : ''}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => runRestore(b.fileName)}
                >
                  <Undo2 className="w-3.5 h-3.5" /> Restore
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
