import initWasm, {
  compute_duration_minutes,
  compute_internship_stats,
  export_logs_csv,
  export_report_markdown,
  wasm_engine_info,
} from '../wasm/internship_wasm.js';

let wasmReadyPromise = null;
let wasmReady = false;

export async function ensureWasmReady() {
  if (wasmReady) return true;
  if (!wasmReadyPromise) {
    wasmReadyPromise = initWasm()
      .then(() => {
        wasmReady = true;
        return true;
      })
      .catch((err) => {
        console.warn('WASM init fallback:', err);
        return false;
      });
  }
  return wasmReadyPromise;
}

export function getEngineInfo() {
  if (!wasmReady) return 'Rust/WASM Loading...';
  return wasm_engine_info();
}

export function calcDurationMinutes(startTime, endTime, breakMinutes = 60) {
  if (wasmReady) {
    return compute_duration_minutes(startTime, endTime, breakMinutes);
  }
  const [sh, sm] = (startTime || '09:00').split(':').map(Number);
  const [eh, em] = (endTime || '17:00').split(':').map(Number);
  const s = sh * 60 + sm;
  const e = eh * 60 + em;
  const raw = e >= s ? e - s : 24 * 60 - s + e;
  return Math.max(0, raw - breakMinutes);
}

export function calcInternshipStats(logs, startDate, endDate, currentDate, targetHours) {
  if (wasmReady) {
    try {
      const json = compute_internship_stats(
        JSON.stringify(logs),
        startDate,
        endDate,
        currentDate,
        targetHours
      );
      return JSON.parse(json);
    } catch (e) {
      console.error('WASM stats error:', e);
    }
  }
  return {
    totalHours: 0,
    totalMinutes: 0,
    totalLogs: logs.length,
    approvedLogs: 0,
    pendingLogs: logs.length,
    avgHoursPerDay: 0,
    daysElapsed: 0,
    totalDays: 0,
    daysRemaining: 0,
    hoursProgressPercent: 0,
    daysProgressPercent: 0,
    categoryBreakdown: [],
    recentDailyHours: [],
  };
}

export function generateCsvReport(logs, companyName, internName, roundLabel) {
  if (wasmReady) {
    return export_logs_csv(JSON.stringify(logs), companyName, internName, roundLabel);
  }
  return '';
}

export function generateMarkdownReport(logs, meta) {
  if (wasmReady) {
    return export_report_markdown(JSON.stringify(logs), JSON.stringify(meta));
  }
  return '';
}
