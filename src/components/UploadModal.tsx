import React, { useRef, useState } from 'react';
import { CheckCircle2, FileSpreadsheet, RotateCcw, Upload, X } from 'lucide-react';
import { ParseResult, parseSpreadsheetFile } from '../utils/excelParser';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDataLoaded: (result: ParseResult, filename: string) => void;
  onRestoreSample: () => void;
  isUsingCustomData: boolean;
  currentFileName: string | null;
}

export const UploadModal: React.FC<UploadModalProps> = ({
  isOpen,
  onClose,
  onDataLoaded,
  onRestoreSample,
  isUsingCustomData,
  currentFileName,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewResult, setPreviewResult] = useState<{
    result: ParseResult;
    filename: string;
  } | null>(null);

  if (!isOpen) return null;

  const processFile = async (file: File) => {
    setErrorMsg(null);
    setIsLoading(true);
    try {
      const result = await parseSpreadsheetFile(file);
      setPreviewResult({ result, filename: file.name });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal membaca file. Pastikan format .xlsx, .xls, atau .csv valid.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleConfirmApply = () => {
    if (!previewResult) return;
    onDataLoaded(previewResult.result, previewResult.filename);
    setPreviewResult(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200 max-h-[90vh] flex flex-col overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Upload Data Excel atau CSV"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-emerald-700" />
            <h3 className="text-base font-semibold text-slate-900">
              Upload Data Pengiriman (.xlsx / .csv)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
            aria-label="Tutup modal upload"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Drag & Drop Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors ${
              isDragging
                ? 'border-emerald-600 bg-emerald-50/70'
                : 'border-slate-300 bg-slate-50 hover:border-slate-400'
            }`}
          >
            <Upload className="w-8 h-8 text-emerald-700 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-900">
              Seret & lepas file Excel (.xlsx, .xls) atau CSV di sini
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Sistem otomatis mencocokkan kolom Area, Bulan, Tanggal, Driver, No Pol, WH, DH, Istirahat, Rute 7 Titik, dan KM Out/In.
            </p>

            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => inputRef.current?.click()}
                className="min-h-[42px] px-4 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
              >
                {isLoading ? 'Membaca file...' : 'Pilih File dari Perangkat'}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {errorMsg}
            </div>
          )}

          {/* Preview Parsed Result */}
          {previewResult && (
            <div className="border border-emerald-200 bg-emerald-50/60 rounded-xl p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>File Siap Dimuat: {previewResult.filename}</span>
                </div>
                <span className="text-xs font-mono tabular-nums text-emerald-800 font-semibold">
                  {previewResult.result.totalRowsRead} baris
                </span>
              </div>

              <div className="text-xs text-slate-700">
                Sheet: <strong>{previewResult.result.sheetName}</strong> ·{' '}
                <strong>{Object.keys(previewResult.result.matchedColumns).length}</strong> kolom terdeteksi otomatis.
              </div>

              {previewResult.result.missingRequired.length > 0 && (
                <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                  Catatan: Kolom berikut tidak ditemukan persis dan akan diisi nilai default:{' '}
                  <span className="font-mono">{previewResult.result.missingRequired.join(', ')}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPreviewResult(null)}
                  className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-white rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmApply}
                  className="min-h-[38px] px-4 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
                >
                  Terapkan ke Dashboard
                </button>
              </div>
            </div>
          )}

          {/* Current dataset status & restore */}
          {isUsingCustomData && (
            <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
              <div>
                File aktif: <strong className="text-slate-900">{currentFileName}</strong>
              </div>
              <button
                type="button"
                onClick={() => {
                  onRestoreSample();
                  setPreviewResult(null);
                  onClose();
                }}
                className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 self-start sm:self-auto"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset ke Data Awal
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
