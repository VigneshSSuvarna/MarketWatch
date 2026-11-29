import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CheckCircle2, FileSpreadsheet, Upload, X } from 'lucide-react';
import api from '../services/api';
import { Badge, Button, Card, ErrorState, useToast } from '../components/ui';
import { Reveal } from '../components/motion';
import { DURATIONS, EASINGS, SPRINGS, fadeUp } from '../lib/motion';

export default function AdminPage() {
  const { toast } = useToast();
  const prefersReduced = useReducedMotion();
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [retrainModels, setRetrainModels] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const selectFile = (selected) => {
    setError('');
    setResult(null);
    if (!selected) {
      setFile(null);
      return;
    }
    if (!selected.name.toLowerCase().endsWith('.csv')) {
      setError('Please select a valid .csv file.');
      setFile(null);
      return;
    }
    setFile(selected);
  };

  const handleFileChange = (e) => {
    selectFile(e.target.files?.[0] || null);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) selectFile(dropped);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Choose a .csv file first.');
      return;
    }

    setUploading(true);
    setError('');
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await api.post('/admin/import-csv', formData, {
        params: retrainModels ? { retrain: 'true' } : {},
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(res.data);
      toast({ message: 'CSV import completed', tone: 'success' });
    } catch (err) {
      setError(err.response?.data?.message || 'CSV upload failed');
    } finally {
      setUploading(false);
    }
  };

  const summary = result?.summary;

  return (
    <div className="space-y-6 text-left">
      <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-[30px] font-semibold tracking-tight text-ink">
            Admin Bulk CSV Import
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Upload AGMARKNET or seed CSV files to upsert commodity prices, history, and market snapshots.
          </p>
        </div>
        <Link to="/" className="text-xs font-medium text-accent hover:underline">
          View Dashboard →
        </Link>
      </Reveal>

      <Reveal delay={0.05}>
        <Card>
          <form onSubmit={handleUpload} className="space-y-5">
            {/* Drag-and-Drop Zone */}
            <motion.div
              animate={dragActive && !prefersReduced ? { scale: 1.01 } : { scale: 1 }}
              transition={SPRINGS.snappy}
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              onClick={() => inputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  inputRef.current?.click();
                }
              }}
              aria-label="Upload mandi CSV file"
              className={`rounded-xl border-2 border-dashed p-6 sm:p-8 text-center transition-colors cursor-pointer ${
                dragActive
                  ? 'border-accent bg-accent-soft'
                  : 'border-line-strong bg-surface-subtle/60 hover:border-accent/60'
              }`}
            >
              <input
                ref={inputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="sr-only"
              />
              <motion.div
                animate={dragActive && !prefersReduced ? { y: -3 } : { y: 0 }}
                transition={SPRINGS.snappy}
                className="mx-auto w-11 h-11 rounded-2xl bg-accent-soft border border-accent/25 text-accent flex items-center justify-center mb-3"
              >
                <Upload className="w-5 h-5" aria-hidden="true" />
              </motion.div>
              <p className="text-sm font-medium text-ink">
                Drop your mandi CSV file here, or <span className="text-accent">browse</span>
              </p>
              <p className="text-xs text-ink-muted mt-1">
                Supports .csv files up to standard AGMARKNET format
              </p>
            </motion.div>

            <AnimatePresence>
              {file && (
                <motion.div
                  variants={fadeUp}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-elevated px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileSpreadsheet className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
                    <span className="text-xs font-medium text-ink truncate">{file.name}</span>
                    <Badge tone="neutral">{(file.size / 1024).toFixed(1)} KB</Badge>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectFile(null)}
                    aria-label="Remove selected file"
                    className="p-1 rounded-lg text-ink-muted hover:text-ink cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {uploading && (
              <div className="h-1.5 w-full rounded-full bg-surface-elevated overflow-hidden">
                <motion.div
                  initial={{ x: '-100%' }}
                  animate={prefersReduced ? { x: '0%' } : { x: ['-100%', '100%'] }}
                  transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
                  className="h-full w-1/2 rounded-full bg-accent"
                />
              </div>
            )}

            <label className="inline-flex items-center gap-2.5 text-xs sm:text-sm text-ink-secondary cursor-pointer select-none">
              <input
                type="checkbox"
                checked={retrainModels}
                onChange={(e) => setRetrainModels(e.target.checked)}
                className="w-4 h-4 rounded border-line-strong accent-accent cursor-pointer"
              />
              <span>
                Trigger ML service model retrain after import (
                <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-surface-elevated">
                  POST /train
                </code>
                )
              </span>
            </label>

            <div className="pt-1">
              <Button type="submit" loading={uploading} disabled={!file}>
                <Upload className="w-4 h-4" aria-hidden="true" />
                {uploading ? 'Importing CSV...' : 'Upload & Import CSV'}
              </Button>
            </div>
          </form>
        </Card>
      </Reveal>

      {error && <ErrorState title="Import failed" message={error} />}

      <AnimatePresence>
        {summary && (
          <motion.div variants={fadeUp} initial="hidden" animate="visible" exit="exit">
            <Card className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <motion.span
                    initial={prefersReduced ? false : { scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={SPRINGS.bouncy}
                    className="inline-flex"
                  >
                    <CheckCircle2 className="w-5 h-5 text-up shrink-0" aria-hidden="true" />
                  </motion.span>
                  <h2 className="text-base font-semibold text-ink">{result.message}</h2>
                </div>
                <Badge tone="up">
                  {summary.commoditiesUpdated} commodity document(s) updated
                </Badge>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-line bg-surface-subtle p-3.5">
                  <p className="text-[11px] uppercase tracking-wider text-ink-muted">Total Rows</p>
                  <p className="text-xl font-semibold font-mono text-ink mt-1 tabular-nums">
                    {summary.totalRows}
                  </p>
                </div>
                <div className="rounded-xl border border-up/25 bg-up-soft p-3.5">
                  <p className="text-[11px] uppercase tracking-wider text-up">Imported</p>
                  <p className="text-xl font-semibold font-mono text-up mt-1 tabular-nums">
                    {summary.importedRows}
                  </p>
                </div>
                <div className="rounded-xl border border-warn/25 bg-warn-soft p-3.5">
                  <p className="text-[11px] uppercase tracking-wider text-warn">Skipped</p>
                  <p className="text-xl font-semibold font-mono text-warn mt-1 tabular-nums">
                    {summary.skippedRows}
                  </p>
                </div>
                <div className="rounded-xl border border-line bg-surface-subtle p-3.5">
                  <p className="text-[11px] uppercase tracking-wider text-ink-muted">Markets</p>
                  <p className="text-xl font-semibold font-mono text-ink mt-1 tabular-nums">
                    {summary.affectedMarkets?.length || 0}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="rounded-xl border border-line bg-surface-subtle p-3.5">
                  <p className="text-ink-muted font-medium uppercase tracking-wider text-[11px] mb-1.5">
                    Affected Commodities
                  </p>
                  <p className="text-ink-secondary leading-relaxed">
                    {summary.affectedCommodities?.length
                      ? summary.affectedCommodities.join(', ')
                      : 'None'}
                  </p>
                </div>
                <div className="rounded-xl border border-line bg-surface-subtle p-3.5">
                  <p className="text-ink-muted font-medium uppercase tracking-wider text-[11px] mb-1.5">
                    Affected Markets
                  </p>
                  <p className="text-ink-secondary leading-relaxed">
                    {summary.affectedMarkets?.length ? summary.affectedMarkets.join(', ') : 'None'}
                  </p>
                </div>
              </div>

              {summary.errors?.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-warn">
                    Row Warnings / Skipped Entries ({summary.errors.length} shown)
                  </p>
                  <div className="overflow-x-auto rounded-xl border border-warn/30 bg-warn-soft/50 max-h-56 overflow-y-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="border-b border-warn/25 text-[11px] uppercase tracking-wider text-warn">
                        <tr>
                          <th className="py-2 px-3 font-medium">Row</th>
                          <th className="py-2 px-3 font-medium">Reason</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-warn/15">
                        {summary.errors.map((errItem, i) => (
                          <motion.tr
                            key={`${errItem.row}-${i}`}
                            initial={prefersReduced ? false : { opacity: 0, x: -6 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{
                              duration: DURATIONS.fast,
                              delay: prefersReduced ? 0 : Math.min(i * 0.025, 0.2),
                              ease: EASINGS.easeOut,
                            }}
                          >
                            <td className="py-2 px-3 font-mono text-ink whitespace-nowrap">
                              #{errItem.row}
                            </td>
                            <td className="py-2 px-3 text-ink-secondary">{errItem.reason}</td>
                          </motion.tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
