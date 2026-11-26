import React, { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  FileSpreadsheet,
  LayoutGrid,
  Route,
  ShieldAlert,
  Table2,
  Upload,
  X,
} from 'lucide-react';
import { FatigueMonitorSection } from './components/FatigueMonitorSection';
import { GlobalFilterBar } from './components/GlobalFilterBar';
import { HistoryTableSection } from './components/HistoryTableSection';
import { KpiAndTrendSection } from './components/KpiAndTrendSection';
import { RouteBottleneckAndKmSection } from './components/RouteBottleneckAndKmSection';
import { SafetyKpiTableSection } from './components/SafetyKpiTableSection';
import { TripDetailDrawer } from './components/TripDetailDrawer';
import { UploadModal } from './components/UploadModal';
import { SAMPLE_TRIP_RECORDS } from './data/sampleData';
import { ActiveSection, FilterState, ProcessedTrip, RawTripRecord } from './types/logistics';
import { ParseResult } from './utils/excelParser';
import { processTripRecord } from './utils/logisticsCalculations';

const INITIAL_FILTERS: FilterState = {
  area: '',
  bulan: '',
  tanggal: '',
  namaDriver: '',
  noPol: '',
  search: '',
};

export default function App() {
  const [rawRecords, setRawRecords] = useState<RawTripRecord[]>(SAMPLE_TRIP_RECORDS);
  const [isCustomData, setIsCustomData] = useState(false);
  const [customFileName, setCustomFileName] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [activeSection, setActiveSection] = useState<ActiveSection>('semua');
  const [selectedTrip, setSelectedTrip] = useState<ProcessedTrip | null>(null);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);

  const processedTrips = useMemo(
    () => rawRecords.map(processTripRecord),
    [rawRecords]
  );

  // Extract unique slicer options sorted cleanly
  const filterOptions = useMemo(() => {
    const areas = Array.from(new Set(processedTrips.map((t) => t.area).filter(Boolean))).sort();
    const bulans = Array.from(new Set(processedTrips.map((t) => t.bulan).filter(Boolean)));
    const tanggals = Array.from(new Set(processedTrips.map((t) => t.tanggal).filter(Boolean))).sort(
      (a, b) => b.localeCompare(a)
    );
    const drivers = Array.from(
      new Set(processedTrips.map((t) => t.namaDriver).filter(Boolean))
    ).sort();
    const noPols = Array.from(new Set(processedTrips.map((t) => t.noPol).filter(Boolean))).sort();

    return { areas, bulans, tanggals, drivers, noPols };
  }, [processedTrips]);

  const filteredTrips = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return processedTrips.filter((t) => {
      if (filters.area && t.area !== filters.area) return false;
      if (filters.bulan && t.bulan !== filters.bulan) return false;
      if (filters.tanggal && t.tanggal !== filters.tanggal) return false;
      if (filters.namaDriver && t.namaDriver !== filters.namaDriver) return false;
      if (filters.noPol && t.noPol !== filters.noPol) return false;

      if (q) {
        const haystack = [
          t.id,
          t.area,
          t.bulan,
          t.tanggal,
          t.namaDriver,
          t.noPol,
          t.tujuanCustomer ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [processedTrips, filters]);

  const handleDataLoaded = (result: ParseResult, filename: string) => {
    setRawRecords(result.records);
    setIsCustomData(true);
    setCustomFileName(filename);
    setFilters(INITIAL_FILTERS);
    setUploadNotice(
      `Berhasil memuat ${result.totalRowsRead} baris data pengiriman dari "${filename}".`
    );
  };

  const handleRestoreSample = () => {
    setRawRecords(SAMPLE_TRIP_RECORDS);
    setIsCustomData(false);
    setCustomFileName(null);
    setFilters(INITIAL_FILTERS);
    setUploadNotice('Data awal operasional telah dipulihkan.');
  };

  const navItems: { id: ActiveSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'semua', label: 'Semua', icon: LayoutGrid },
    { id: 'ringkasan', label: 'Ringkasan', icon: Activity },
    { id: 'fatigue', label: 'Fatigue', icon: ShieldAlert },
    { id: 'rute', label: 'Rute & KM', icon: Route },
    { id: 'riwayat', label: 'Riwayat', icon: Table2 },
  ];

  const showRingkasan = activeSection === 'semua' || activeSection === 'ringkasan';
  const showFatigue = activeSection === 'semua' || activeSection === 'fatigue';
  const showRute = activeSection === 'semua' || activeSection === 'rute';
  const showRiwayat = activeSection === 'semua' || activeSection === 'riwayat';

  return (
    <div className="min-h-screen bg-[#F6FAF7] text-slate-900 pb-20 md:pb-12">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="md:sticky md:top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-emerald-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark + Logo */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveSection('semua');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-2.5 text-base sm:text-lg font-display font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            <img
              src="/assets/aistudio/Logospil_53573a23.png"
              alt="Logo PT SPIL ARMADA"
              referrerPolicy="no-referrer"
              className="h-7 w-auto object-contain shrink-0"
            />
            <span>PT SPIL ARMADA</span>
          </a>

          {/* Zone 2: 5 concise single-line nav links (Desktop / Tablet) */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium" aria-label="Navigasi Modul Dashboard">
            {navItems.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-emerald-700 text-emerald-950 font-semibold'
                      : 'border-transparent text-slate-600 hover:text-emerald-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setUploadModalOpen(true)}
              className="min-h-[40px] px-4 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Excel</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main id="top" className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 space-y-6">
        {/* Workspace Intro & Dataset Strip */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-900 text-balance">
              Monitoring Operasional
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-slate-600">
              {isCustomData && customFileName && (
                <>
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                    <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                    {customFileName}
                  </span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span className="tabular-nums">{processedTrips.length} total trip</span>
              <span aria-hidden="true">·</span>
              <span>{filterOptions.areas.length} area operasional</span>
            </div>
          </div>

          {isCustomData && (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleRestoreSample}
                className="min-h-[40px] px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Reset ke Data Awal
              </button>
            </div>
          )}
        </div>

        {/* Upload / Restore Notification */}
        {uploadNotice && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm text-emerald-900">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{uploadNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setUploadNotice(null)}
              className="p-1 text-emerald-700 hover:text-emerald-950 rounded"
              aria-label="Tutup notifikasi"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Dimension 1: Global Slicers & Quick Search */}
        <GlobalFilterBar
          filters={filters}
          onChange={setFilters}
          onReset={() => setFilters(INITIAL_FILTERS)}
          options={filterOptions}
          totalCount={processedTrips.length}
          filteredCount={filteredTrips.length}
        />

        {/* Dimension 2A: KPI & Target Keselamatan Armada */}
        {(showRingkasan || showFatigue) && (
          <SafetyKpiTableSection
            trips={filteredTrips}
            onNavigateSection={(sec) => {
              setActiveSection(sec);
            }}
          />
        )}

        {/* Dimension 2B: 5 Metrik Utama & Grafik Perbandingan */}
        {showRingkasan && <KpiAndTrendSection trips={filteredTrips} />}

        {/* Dimension 3: Kontrol Keselamatan / Fatigue Driver */}
        {showFatigue && (
          <FatigueMonitorSection
            trips={filteredTrips}
            onSelectTrip={(trip) => setSelectedTrip(trip)}
          />
        )}

        {/* Dimension 4: Audit Titik Kritis Rute (Bottleneck) & Validasi KM */}
        {showRute && (
          <RouteBottleneckAndKmSection
            trips={filteredTrips}
            onSelectTrip={(trip) => setSelectedTrip(trip)}
          />
        )}

        {/* Dimension 5: Tabel Riwayat Lengkap & Export CSV */}
        {showRiwayat && (
          <HistoryTableSection
            trips={filteredTrips}
            onSelectTrip={(trip) => setSelectedTrip(trip)}
          />
        )}
      </main>

      {/* Mobile Bottom Thumb Navigation Bar (< md, height 56px <= 15% cap) */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white/95 backdrop-blur-md border-t border-slate-200"
        aria-label="Navigasi Bawah Mobile"
      >
        <div className="grid grid-cols-5 h-14 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveSection(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 px-1 transition-colors ${
                  active ? 'text-emerald-700 font-semibold' : 'text-slate-500 hover:text-emerald-800'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] tracking-tight truncate max-w-full">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Trip Detail Inspection Drawer / Bottom Sheet */}
      <TripDetailDrawer
        trip={selectedTrip}
        onClose={() => setSelectedTrip(null)}
      />

      {/* Upload Excel/CSV Modal */}
      <UploadModal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        onDataLoaded={handleDataLoaded}
        onRestoreSample={handleRestoreSample}
        isUsingCustomData={isCustomData}
        currentFileName={customFileName}
      />
    </div>
  );
}
