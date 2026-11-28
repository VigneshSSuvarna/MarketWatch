import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

export default function AdminPage() {
  const [file, setFile] = useState(null);
  const [retrainModels, setRetrainModels] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0] || null;
    setError('');
    setResult(null);
    if (selected && !selected.name.toLowerCase().endsWith('.csv')) {
      setError('Please select a valid .csv file.');
      setFile(null);
      return;
    }
    setFile(selected);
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
    } catch (err) {
      setError(err.response?.data?.message || 'CSV upload failed');
    } finally {
      setUploading(false);
    }
  };

  const summary = result?.summary;

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold text-white">Admin Bulk CSV Import</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Upload AGMARKNET or seed CSV files to upsert commodity prices, history, and market snapshots.
          </p>
        </div>
        <Link to="/" className="text-xs text-zinc-400 hover:text-zinc-200 underline">
          View Dashboard →
        </Link>
      </div>

      <form
        onSubmit={handleUpload}
        className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-5 space-y-4"
      >
        <div>
          <label className="block text-xs uppercase tracking-wider text-zinc-400 mb-2">
            Select Mandi CSV File (.csv)
          </label>
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="block w-full text-sm text-zinc-300 file:mr-4 file:py-2 file:px-4 file:rounded file:border file:border-zinc-700 file:text-xs file:font-medium file:bg-zinc-800 file:text-zinc-100 hover:file:bg-zinc-700 cursor-pointer"
          />
          {file && (
            <p className="text-xs text-zinc-400 mt-2">
              Selected: <span className="text-zinc-200 font-medium">{file.name}</span> (
              {(file.size / 1024).toFixed(1)} KB)
            </p>
          )}
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
          <input
            type="checkbox"
            checked={retrainModels}
            onChange={(e) => setRetrainModels(e.target.checked)}
            className="rounded border-zinc-700 bg-zinc-900"
          />
          Trigger ML service model retrain after import (<code>POST /train</code>)
        </label>

        <div className="pt-1">
          <button
            type="submit"
            disabled={uploading || !file}
            className="px-4 py-2 rounded bg-zinc-100 text-zinc-950 text-sm font-medium hover:bg-white disabled:opacity-50 cursor-pointer"
          >
            {uploading ? 'Importing CSV...' : 'Upload & Import CSV'}
          </button>
        </div>
      </form>

      {error && (
        <div className="rounded-lg border border-rose-900/60 bg-rose-950/30 p-4 text-sm text-rose-300">
          {error}
        </div>
      )}

      {summary && (
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">{result.message}</h2>
            <span className="text-xs text-emerald-400">
              {summary.commoditiesUpdated} commodity document(s) updated
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded border border-zinc-800 bg-zinc-950 p-3">
              <p className="text-[11px] uppercase text-zinc-400">Total Rows</p>
              <p className="text-xl font-semibold text-white mt-1">{summary.totalRows}</p>
            </div>
            <div className="rounded border border-zinc-800 bg-zinc-950 p-3">
              <p className="text-[11px] uppercase text-zinc-400">Imported Rows</p>
              <p className="text-xl font-semibold text-emerald-400 mt-1">{summary.importedRows}</p>
            </div>
            <div className="rounded border border-zinc-800 bg-zinc-950 p-3">
              <p className="text-[11px] uppercase text-zinc-400">Skipped Rows</p>
              <p className="text-xl font-semibold text-amber-400 mt-1">{summary.skippedRows}</p>
            </div>
            <div className="rounded border border-zinc-800 bg-zinc-950 p-3">
              <p className="text-[11px] uppercase text-zinc-400">Markets Touched</p>
              <p className="text-xl font-semibold text-white mt-1">
                {summary.affectedMarkets?.length || 0}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="rounded border border-zinc-800/80 bg-zinc-950/60 p-3">
              <p className="text-zinc-400 font-medium mb-1.5">Affected Commodities</p>
              <p className="text-zinc-200">
                {summary.affectedCommodities?.length
                  ? summary.affectedCommodities.join(', ')
                  : 'None'}
              </p>
            </div>
            <div className="rounded border border-zinc-800/80 bg-zinc-950/60 p-3">
              <p className="text-zinc-400 font-medium mb-1.5">Affected Markets</p>
              <p className="text-zinc-200">
                {summary.affectedMarkets?.length ? summary.affectedMarkets.join(', ') : 'None'}
              </p>
            </div>
          </div>

          {summary.errors?.length > 0 && (
            <div className="rounded border border-amber-900/60 bg-amber-950/20 p-3 space-y-1.5">
              <p className="text-xs font-medium text-amber-300">
                Row Warnings / Skipped Entries ({summary.errors.length} shown):
              </p>
              <ul className="text-xs text-amber-200/90 list-disc pl-5 space-y-0.5 max-h-40 overflow-y-auto">
                {summary.errors.map((errItem, i) => (
                  <li key={`${errItem.row}-${i}`}>
                    Row {errItem.row}: {errItem.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}