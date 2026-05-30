// src/pages/Attendance/AttendancePage.tsx
import { useState, useMemo, useEffect } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ChartOptions,
  ScriptableContext,
} from "chart.js";
import { Line, Doughnut } from "react-chartjs-2";
import { attendanceAPI, handleApiError, adminAPI } from "../../utils/api";
import toast from "react-hot-toast";
import { Layout } from "../../components/Layout";

ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement, ArcElement,
  Title, Tooltip, Legend, Filler
);

// ─── Constants ────────────────────────────────────────────────────────────────
const TODAY = new Date().toISOString().split("T")[0];
const ITEMS_PER_PAGE = 8;

/**
 * The real Attendance status enum from the Mongoose schema.
 * Backend stores and returns UPPERCASE values.
 */
const STATUSES = ["PRESENT", "ABSENT", "LATE", "HALF-DAY", "HOLIDAY"] as const;
type Status = (typeof STATUSES)[number];

// ─── Types — aligned to the actual Attendance mongoose schema ─────────────────

/**
 * A user record from GET /api/admin/users (or /api/users).
 * Used only for the employee filter dropdown.
 */
interface UserRecord {
  _id: string;
  name: string;
  email: string;
  role: string;
  studentId?: string;
}

/**
 * markedBy is populated by the backend:
 *   .populate("markedBy", "name email role")
 */
interface MarkedBy {
  _id: string;
  name: string;
  email: string;
  role: string;
}

/**
 * Matches the Attendance mongoose schema exactly.
 * Fields NOT in the schema (checkInTime, checkOutTime, user, ipAddress, location)
 * are intentionally absent.
 */
interface AttendanceRecord {
  _id: string;
  studentId: string;
  studentName: string;
  date: string;         // "YYYY-MM-DD"
  time: string;         // "HH:MM"
  class: string;
  subject: string;
  method: string;
  status: Status;       // "PRESENT" | "ABSENT" | "LATE" | "HALF-DAY" | "HOLIDAY"
  wifiRouter?: string | null;
  markedBy: MarkedBy | string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

interface StatusConfig {
  color: string;
  bg: string;
  label: string;
  icon: keyof typeof Icons;
}

// ─── Icons ────────────────────────────────────────────────────────────────────
const Icons = {
  Check: () => <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><polyline points="20 6 9 17 4 12" /></svg>,
  X: () => <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>,
  Clock: () => <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>,
  Alert: () => <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>,
  Calendar: () => <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>,
  Eye: () => <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>,
  Download: () => <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>,
  Search: () => <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>,
  ChevLeft: () => <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><polyline points="15 18 9 12 15 6" /></svg>,
  ChevRight: () => <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><polyline points="9 18 15 12 9 6" /></svg>,
  Refresh: () => <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 102.13-9.36L1 10" /></svg>,
  TrendUp: () => <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" /></svg>,
  Users: () => <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87" /><path d="M16 3.13a4 4 0 010 7.75" /></svg>,
  Close: () => <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>,
  BarChart: () => <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /><line x1="2" y1="20" x2="22" y2="20" /></svg>,
  Subject: () => <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M4 19.5A2.5 2.5 0 016.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" /></svg>,
};

// ─── Status config — uppercase keys matching the real schema ──────────────────
const statusConfig: Record<Status, StatusConfig> = {
  "PRESENT": { color: "#10b981", bg: "rgba(16,185,129,0.12)", label: "Present", icon: "Check" },
  "ABSENT": { color: "#f43f5e", bg: "rgba(244,63,94,0.12)", label: "Absent", icon: "X" },
  "LATE": { color: "#f59e0b", bg: "rgba(245,158,11,0.12)", label: "Late", icon: "Alert" },
  "HALF-DAY": { color: "#f97316", bg: "rgba(249,115,22,0.12)", label: "Half Day", icon: "Clock" },
  "HOLIDAY": { color: "#8b5cf6", bg: "rgba(139,92,246,0.12)", label: "Holiday", icon: "Calendar" },
};

// Human-readable label for a Status
const prettyStatus = (s: Status) => statusConfig[s]?.label ?? s;

// ─── Helpers ──────────────────────────────────────────────────────────────────
/** The `time` field is already "HH:MM" — just return it */
const fmtTime = (t?: string) => t || "—";

const fmtDate = (iso: string) => {
  try { return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); }
  catch { return iso; }
};
const fmtISO = (d: Date) => d.toISOString().split("T")[0];

/** Extract the markedBy user's name safely (it's populated or a raw string ID) */
const markedByName = (mb: MarkedBy | string | undefined): string => {
  if (!mb) return "—";
  if (typeof mb === "object") return mb.name || "—";
  return mb; // raw ObjectId string
};

// ─── Avatar ───────────────────────────────────────────────────────────────────
function Avatar({ name, size = 34 }: { name: string; size?: number }) {
  const palette = ["#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#f43f5e", "#06b6d4"];
  const hue = palette[(name || "?").charCodeAt(0) % palette.length];
  return (
    <div className="flex-shrink-0 flex items-center justify-center text-white font-bold"
      style={{ width: size, height: size, borderRadius: size * 0.3, background: `linear-gradient(135deg,${hue},${hue}88)`, fontSize: size * 0.38, boxShadow: `0 2px 8px ${hue}44` }}>
      {(name || "?").charAt(0).toUpperCase()}
    </div>
  );
}

// ─── Status Badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: Status }) {
  const cfg = statusConfig[status] ?? { color: "#94a3b8", bg: "rgba(148,163,184,0.12)", label: status, icon: "Clock" as const };
  const Ic = Icons[cfg.icon] ?? Icons.Clock;
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-bold"
      style={{ background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.color}33` }}>
      <Ic /> {cfg.label}
    </span>
  );
}

// ─── KPI Card ─────────────────────────────────────────────────────────────────
function KpiCard({ label, value, sub, icon, color }: {
  label: string; value: string | number; sub?: string; icon: React.ReactNode; color: string;
}) {
  return (
    <div className="bg-white dark:bg-gray-800/80 backdrop-blur-sm border border-gray-200 dark:border-gray-700 rounded-2xl p-6 relative overflow-hidden">
      <div className="absolute -top-6 -right-6 w-20 h-20 rounded-full opacity-15 blur-2xl pointer-events-none" style={{ background: color }} />
      <div className="w-10 h-10 rounded-xl flex items-center justify-center"
        style={{ background: `${color}22`, border: `1px solid ${color}33`, color }}>
        {icon}
      </div>
      <p className="mt-4 text-3xl font-extrabold text-gray-900 dark:text-white tabular-nums">{value}</p>
      <p className="mt-1 text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase">{label}</p>
      {sub && <p className="mt-0.5 text-xs font-semibold text-gray-400 dark:text-gray-500">{sub}</p>}
    </div>
  );
}

// ─── Section Card ─────────────────────────────────────────────────────────────
function SectionCard({ title, action, children, className = "" }: {
  title: string; action?: React.ReactNode; children: React.ReactNode; className?: string;
}) {
  return (
    <div className={`bg-white dark:bg-gray-800/90 backdrop-blur-sm border border-gray-200 dark:border-gray-700 rounded-2xl p-6 ${className}`}>
      <div className="flex justify-between items-center mb-5">
        <h2 className="text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase">{title}</h2>
        {action}
      </div>
      {children}
    </div>
  );
}

// ─── Trend Chart ──────────────────────────────────────────────────────────────
function TrendChart({ records, range }: { records: AttendanceRecord[]; range: "week" | "month" }) {
  const isDark = document.documentElement.classList.contains("dark");
  const days = range === "week" ? 7 : 30;

  const { labels, presentVals, absentVals } = useMemo(() => {
    const ls: string[] = [], pv: number[] = [], av: number[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const ds = fmtISO(d);
      // date field is "YYYY-MM-DD" string — compare directly
      const dayRec = records.filter(r => r.date === ds);
      ls.push(d.toLocaleDateString("en-US", { month: "short", day: "numeric" }));
      pv.push(dayRec.filter(r => r.status === "PRESENT" || r.status === "LATE").length);
      av.push(dayRec.filter(r => r.status === "ABSENT").length);
    }
    return { labels: ls, presentVals: pv, absentVals: av };
  }, [records, days]);

  const data = {
    labels,
    datasets: [
      {
        label: "Present / Late",
        data: presentVals,
        borderColor: "#10b981",
        backgroundColor: (ctx: ScriptableContext<"line">) => {
          const g = ctx.chart.ctx.createLinearGradient(0, 0, 0, 220);
          g.addColorStop(0, "rgba(16,185,129,0.28)"); g.addColorStop(1, "rgba(16,185,129,0)");
          return g;
        },
        tension: 0.45, fill: true,
        pointBackgroundColor: "#10b981", pointBorderColor: isDark ? "#0f172a" : "#ffffff",
        pointBorderWidth: 2, pointRadius: days <= 7 ? 5 : 0, pointHoverRadius: 6,
      },
      {
        label: "Absent",
        data: absentVals,
        borderColor: "#f43f5e",
        backgroundColor: "transparent",
        tension: 0.45, fill: false, borderDash: [5, 4],
        pointBackgroundColor: "#f43f5e", pointBorderColor: isDark ? "#0f172a" : "#ffffff",
        pointBorderWidth: 2, pointRadius: days <= 7 ? 5 : 0, pointHoverRadius: 6,
      },
    ],
  };

  const options: ChartOptions<"line"> = {
    responsive: true, maintainAspectRatio: false,
    plugins: {
      legend: { position: "top", labels: { color: isDark ? "rgba(255,255,255,0.6)" : "rgba(15,23,42,0.6)", font: { size: 11, weight: "bold" }, boxWidth: 10, boxHeight: 10, usePointStyle: true } },
      tooltip: { backgroundColor: isDark ? "#1e293b" : "#ffffff", titleColor: isDark ? "#fff" : "#0f172a", bodyColor: isDark ? "rgba(255,255,255,0.8)" : "rgba(15,23,42,0.8)", borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)", borderWidth: 1, padding: 12, cornerRadius: 10 },
    },
    scales: {
      y: { beginAtZero: true, grid: { color: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)" }, ticks: { color: isDark ? "rgba(255,255,255,0.5)" : "rgba(15,23,42,0.5)", font: { size: 11 } }, border: { display: false } },
      x: { grid: { display: false }, ticks: { color: isDark ? "rgba(255,255,255,0.5)" : "rgba(15,23,42,0.5)", font: { size: 11 }, maxRotation: 0 }, border: { display: false } },
    },
  };

  return <Line data={data} options={options} />;
}

// ─── Status Donut ─────────────────────────────────────────────────────────────
function StatusDonut({ records }: { records: AttendanceRecord[] }) {
  const isDark = document.documentElement.classList.contains("dark");

  const { labels, vals, colors } = useMemo(() => {
    // Count by uppercase status
    const map: Partial<Record<Status, number>> = {};
    records.forEach(r => { map[r.status] = (map[r.status] || 0) + 1; });
    const entries = Object.entries(map) as [Status, number][];
    return {
      labels: entries.map(([k]) => statusConfig[k]?.label ?? k),
      vals: entries.map(([, v]) => v),
      colors: entries.map(([k]) => statusConfig[k]?.color ?? "#94a3b8"),
    };
  }, [records]);

  if (!vals.length) return <p className="text-center text-gray-400 dark:text-gray-500 text-sm py-10">No status data yet</p>;

  const data = {
    labels,
    datasets: [{ data: vals, backgroundColor: colors, borderColor: isDark ? "#1f2937" : "#ffffff", borderWidth: 3 }],
  };

  const options: ChartOptions<"doughnut"> = {
    responsive: true, maintainAspectRatio: false, cutout: "68%",
    plugins: {
      legend: { position: "bottom", labels: { color: isDark ? "rgba(255,255,255,0.8)" : "rgba(15,23,42,0.8)", font: { size: 12, weight: "bold" }, boxWidth: 10, boxHeight: 10, padding: 14, usePointStyle: true } },
      tooltip: { backgroundColor: isDark ? "#1e293b" : "#ffffff", titleColor: isDark ? "#fff" : "#0f172a", bodyColor: isDark ? "rgba(255,255,255,0.8)" : "rgba(15,23,42,0.8)", borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)", borderWidth: 1, padding: 12, cornerRadius: 10 },
    },
  };

  return <Doughnut data={data} options={options} />;
}

// ─── Detail Modal ─────────────────────────────────────────────────────────────
function Modal({ record, onClose }: { record: AttendanceRecord | null; onClose: () => void }) {
  if (!record) return null;
  const cfg = statusConfig[record.status] ?? statusConfig["PRESENT"];
  const mb = typeof record.markedBy === "object" ? record.markedBy : null;

  return (
    <div onClick={onClose} className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.65)", backdropFilter: "blur(8px)" }}>
      <div onClick={e => e.stopPropagation()}
        className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-md border border-gray-200 dark:border-gray-700 shadow-2xl">

        <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-start">
          <div>
            <p className="text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase">Attendance Record</p>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">Details</h3>
          </div>
          <button onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center bg-gray-100 dark:bg-gray-700 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            aria-label="Close modal">
            <Icons.Close />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Student info */}
          <div className="flex items-center gap-3 p-4 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700">
            <Avatar name={record.studentName} size={46} />
            <div>
              <p className="font-bold text-gray-900 dark:text-white">{record.studentName}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400 font-mono">{record.studentId}</p>
              <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-bold bg-blue-500/10 text-blue-500 border border-blue-500/20">
                {record.class}
              </span>
            </div>
          </div>

          {/* Details grid */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Date", value: fmtDate(record.date), icon: "Calendar" },
              { label: "Status", value: prettyStatus(record.status), icon: cfg.icon },
              { label: "Time", value: fmtTime(record.time), icon: "Clock" },
              { label: "Method", value: record.method || "—", icon: "Check" },
              { label: "Subject", value: record.subject || "—", icon: "Subject" },
              { label: "Marked By", value: markedByName(record.markedBy), icon: "Users" },
            ].map(({ label, value, icon }) => {
              const Ic = Icons[icon as keyof typeof Icons] || Icons.Clock;
              return (
                <div key={label} className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400 mb-1">
                    <Ic />
                    <span className="text-[10px] font-bold tracking-wider uppercase">{label}</span>
                  </div>
                  <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{value}</p>
                </div>
              );
            })}
          </div>

          {record.notes && (
            <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700">
              <p className="text-[10px] font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase mb-1">Notes</p>
              <p className="text-sm text-gray-700 dark:text-gray-300">{record.notes}</p>
            </div>
          )}

          {mb && (
            <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-900/10 border border-purple-200 dark:border-purple-800">
              <p className="text-[10px] font-bold tracking-wider text-purple-500 uppercase mb-1">Marked By</p>
              <p className="text-sm font-bold text-gray-900 dark:text-white">{mb.name}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">{mb.email} · {mb.role}</p>
            </div>
          )}
        </div>

        <div className="p-6 pt-0">
          <button onClick={onClose}
            className="w-full px-4 py-2 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 font-bold text-sm hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function AttendancePage() {
  const [selectedDate, setSelectedDate] = useState(TODAY);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [allRecords, setAllRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [chartRange, setChartRange] = useState<"week" | "month">("month");
  const [filterStatus, setFilterStatus] = useState<Status | "all">("all");
  const [filterStudent, setFilterStudent] = useState("all"); // keyed by studentId
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "records" | "analytics">("overview");
  // For employee filter dropdown — fetched from /api/admin/users
  const [staffList, setStaffList] = useState<UserRecord[]>([]);

  // ── Load staff list for filter dropdown ──────────────────────────────────
  useEffect(() => {
    const load = async () => {
      try {
        const data = await adminAPI.getUsers();
        setStaffList(Array.isArray(data) ? data : []);
      } catch {
        // non-critical — filter just won't have names
      }
    };
    load();
  }, []);

  // ── Load attendance for selected date ────────────────────────────────────
  const loadRecords = async (date: string, quiet = false) => {
    try {
      if (!quiet) setLoading(true);
      const data = await attendanceAPI.getAttendanceByDate(date);
      setRecords(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(`Failed to load attendance: ${handleApiError(err)}`);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // ── Load 30-day history for charts ───────────────────────────────────────
  const loadHistory = async () => {
    try {
      const start = new Date(); start.setDate(start.getDate() - 30);
      const data = await attendanceAPI.getAttendanceByDateRange(fmtISO(start), TODAY);
      setAllRecords(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to load history:", err);
    }
  };

  useEffect(() => { loadRecords(selectedDate); setPage(1); }, [selectedDate]);
  useEffect(() => { loadHistory(); }, []);
  useEffect(() => { setPage(1); }, [filterStatus, filterStudent, search]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadRecords(selectedDate, true), loadHistory()]);
    toast.success("Attendance refreshed");
  };

  const offsetDate = (n: number) => {
    const d = new Date(selectedDate); d.setDate(d.getDate() + n);
    const ds = fmtISO(d);
    if (ds <= TODAY) setSelectedDate(ds);
  };

  // ── Stats — compare with UPPERCASE statuses ───────────────────────────────
  const stats = useMemo(() => {
    const total = records.length;
    const count = (s: Status) => records.filter(r => r.status === s).length;
    const attended = count("PRESENT") + count("LATE");
    return {
      total,
      PRESENT: count("PRESENT"),
      ABSENT: count("ABSENT"),
      LATE: count("LATE"),
      "HALF-DAY": count("HALF-DAY"),
      HOLIDAY: count("HOLIDAY"),
      rate: total > 0 ? Math.round((attended / total) * 100) : 0,
      attendedCount: attended,
    };
  }, [records]);

  // ── Unique students in today's records (for filter dropdown) ─────────────
  const uniqueStudents = useMemo(() => {
    const seen = new Map<string, { studentId: string; studentName: string }>();
    records.forEach(r => {
      if (r.studentId) seen.set(r.studentId, { studentId: r.studentId, studentName: r.studentName });
    });
    return Array.from(seen.values()).sort((a, b) => a.studentName.localeCompare(b.studentName));
  }, [records]);

  // ── Filtered records ──────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    return records.filter(r => {
      if (filterStatus !== "all" && r.status !== filterStatus) return false;
      if (filterStudent !== "all" && r.studentId !== filterStudent) return false;
      if (s && !r.studentName?.toLowerCase().includes(s) && !r.studentId?.toLowerCase().includes(s) && !r.subject?.toLowerCase().includes(s)) return false;
      return true;
    });
  }, [records, filterStatus, filterStudent, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paginated = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  // ── Export CSV ────────────────────────────────────────────────────────────
  const exportCSV = () => {
    try {
      const rows = [
        ["Name", "Student ID", "Class", "Subject", "Date", "Time", "Status", "Method", "Marked By", "Notes"],
        ...filtered.map(r => [
          r.studentName, r.studentId, r.class, r.subject,
          r.date, r.time, r.status, r.method,
          markedByName(r.markedBy), r.notes || "",
        ]),
      ];
      const csv = rows.map(row =>
        row.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")
      ).join("\n");
      const blob = new Blob([csv], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `attendance_${selectedDate}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Exported CSV");
    } catch {
      toast.error("Export failed");
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <Layout useNewNavbar={true}>
      <div className="space-y-6">

        {/* Page Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <p className="text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase">HR Operations</p>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              Attendance Dashboard
            </h1>
          </div>

          <div className="flex gap-2 items-center flex-wrap">
            {/* Date navigator */}
            <div className="flex items-center bg-gray-100 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
              <button onClick={() => offsetDate(-1)} className="px-3 py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors" aria-label="Previous day"><Icons.ChevLeft /></button>
              <input type="date" value={selectedDate} max={TODAY}
                onChange={e => e.target.value && setSelectedDate(e.target.value)}
                className="px-2 py-1.5 text-sm font-semibold bg-transparent text-gray-900 dark:text-white focus:outline-none cursor-pointer"
                aria-label="Select date"
              />
              <button onClick={() => offsetDate(1)} disabled={selectedDate >= TODAY}
                className={`px-3 py-2 transition-colors ${selectedDate >= TODAY ? "text-gray-400 dark:text-gray-600 cursor-not-allowed" : "text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"}`} aria-label="Next day">
                <Icons.ChevRight />
              </button>
            </div>

            <button onClick={handleRefresh} disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-100 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 text-sm font-bold hover:opacity-85 disabled:opacity-60 transition-opacity">
              <span className={refreshing ? "animate-spin" : ""}><Icons.Refresh /></span> Refresh
            </button>

            <button onClick={exportCSV}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-500 to-purple-500 text-white text-sm font-bold shadow-lg shadow-blue-500/25 hover:opacity-90 transition-opacity">
              <Icons.Download /> Export CSV
            </button>
          </div>
        </div>

        {/* Rate + KPI cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {/* Rate card */}
          <div className="md:col-span-1 lg:col-span-1 bg-white dark:bg-gray-800/80 backdrop-blur-sm border border-gray-200 dark:border-gray-700 rounded-2xl p-6 relative overflow-hidden">
            <div className="absolute -top-6 -right-6 w-20 h-20 rounded-full opacity-15 blur-2xl pointer-events-none"
              style={{ background: "linear-gradient(135deg,#3b82f6,#8b5cf6)" }} />
            <p className="text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase mb-2">Attendance Rate</p>
            <p className="text-4xl font-extrabold text-gray-900 dark:text-white font-mono">
              {loading ? "—" : stats.rate}<span className="text-2xl text-gray-400">%</span>
            </p>
            <div className="mt-3">
              <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all duration-1000"
                  style={{ width: `${stats.rate}%`, background: "linear-gradient(90deg,#3b82f6,#8b5cf6)" }} />
              </div>
              <p className="mt-2 text-xs font-semibold text-gray-500 dark:text-gray-400">
                {loading ? "Loading..." : `${stats.attendedCount} of ${stats.total} records`}
              </p>
            </div>
          </div>

          {/* Status KPI cards */}
          {STATUSES.map(s => {
            const cfg = statusConfig[s];
            const Ic = Icons[cfg.icon];
            const val = stats[s] as number;
            return (
              <KpiCard
                key={s}
                label={cfg.label}
                value={loading ? "—" : val}
                icon={<Ic />}
                color={cfg.color}
                sub={`${stats.total > 0 ? Math.round((val / stats.total) * 100) : 0}% of total`}
              />
            );
          })}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl w-fit">
          {([
            { id: "overview" as const, label: "Overview", icon: "TrendUp" },
            { id: "records" as const, label: "Records", icon: "Users" },
            { id: "analytics" as const, label: "Analytics", icon: "BarChart" },
          ]).map(({ id, label, icon }) => {
            const Ic = Icons[icon as keyof typeof Icons];
            return (
              <button key={id} onClick={() => setActiveTab(id)}
                className="px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all duration-200"
                style={{
                  background: activeTab === id ? "linear-gradient(135deg,#3b82f6,#8b5cf6)" : "transparent",
                  color: activeTab === id ? "#fff" : undefined,
                  boxShadow: activeTab === id ? "0 4px 14px rgba(59,130,246,0.25)" : "none",
                }}>
                <Ic /> {label}
              </button>
            );
          })}
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500/20 border-t-blue-500" />
          </div>
        )}

        {!loading && (
          <div>
            {/* ── OVERVIEW ────────────────────────────────────────────────────── */}
            {activeTab === "overview" && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2">
                  <SectionCard
                    title={`Attendance Trend · ${chartRange === "week" ? "Last 7 Days" : "Last 30 Days"}`}
                    action={
                      <div className="flex gap-1">
                        {(["week", "month"] as const).map(r => (
                          <button key={r} onClick={() => setChartRange(r)}
                            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${chartRange === r ? "bg-blue-500/20 text-blue-400 border border-blue-500/20" : "text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700"}`}>
                            {r === "week" ? "7D" : "30D"}
                          </button>
                        ))}
                      </div>
                    }
                  >
                    <div className="h-64"><TrendChart records={allRecords} range={chartRange} /></div>
                  </SectionCard>
                </div>

                <div>
                  <SectionCard title="Today's Breakdown">
                    <div className="space-y-3">
                      {STATUSES.map(s => {
                        const cfg = statusConfig[s];
                        const val = stats[s] as number;
                        const pct = stats.total > 0 ? Math.round((val / stats.total) * 100) : 0;
                        const Ic = Icons[cfg.icon];
                        return (
                          <div key={s}>
                            <div className="flex justify-between items-center mb-1.5">
                              <div className="flex items-center gap-2">
                                <span style={{ color: cfg.color }}><Ic /></span>
                                <span className="text-sm font-bold text-gray-700 dark:text-gray-300">{cfg.label}</span>
                              </div>
                              <span className="text-sm font-bold text-gray-900 dark:text-white">
                                {val} <span className="text-xs text-gray-500">({pct}%)</span>
                              </span>
                            </div>
                            <div className="h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                              <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${pct}%`, background: cfg.color }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {records.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                        <p className="text-[10px] font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase mb-3">Recent Records</p>
                        <div className="space-y-2">
                          {records.slice(0, 5).map(r => (
                            <div key={r._id} className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Avatar name={r.studentName} size={28} />
                                <div>
                                  <p className="text-sm font-bold text-gray-900 dark:text-white truncate max-w-[110px]">{r.studentName}</p>
                                  <p className="text-xs text-gray-500 dark:text-gray-400">{r.subject || r.class}</p>
                                </div>
                              </div>
                              <StatusBadge status={r.status} />
                            </div>
                          ))}
                          {records.length > 5 && (
                            <button onClick={() => setActiveTab("records")}
                              className="text-xs font-bold text-blue-500 hover:text-blue-600 transition-colors">
                              +{records.length - 5} more → View all
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {records.length === 0 && (
                      <p className="text-center text-gray-400 dark:text-gray-500 text-sm py-6">No records for this date.</p>
                    )}
                  </SectionCard>
                </div>
              </div>
            )}

            {/* ── RECORDS ─────────────────────────────────────────────────────── */}
            {activeTab === "records" && (
              <SectionCard title={`All Records · ${filtered.length} entries`}>
                {/* Filters */}
                <div className="flex flex-wrap gap-3 mb-4">
                  <div className="relative flex-1 min-w-[180px]">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"><Icons.Search /></div>
                    <input type="text" placeholder="Search name, student ID, subject…"
                      value={search} onChange={e => setSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-gray-100 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                      aria-label="Search records"
                    />
                  </div>
                  <select value={filterStatus} onChange={e => setFilterStatus(e.target.value as Status | "all")}
                    className="px-3 py-2 rounded-xl bg-gray-100 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none"
                    aria-label="Filter by status">
                    <option value="all">All Status</option>
                    {STATUSES.map(s => <option key={s} value={s}>{prettyStatus(s)}</option>)}
                  </select>
                  <select value={filterStudent} onChange={e => setFilterStudent(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-gray-100 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none"
                    aria-label="Filter by student">
                    <option value="all">All Students</option>
                    {uniqueStudents.map(s => <option key={s.studentId} value={s.studentId}>{s.studentName}</option>)}
                  </select>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-900/50">
                      <tr>
                        {["Student", "Class", "Subject", "Time", "Status", "Marked By", ""].map(h => (
                          <th key={h} className="px-4 py-3 text-left text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                      {paginated.length === 0
                        ? <tr><td colSpan={7} className="px-4 py-12 text-center text-gray-400 dark:text-gray-500">No records found</td></tr>
                        : paginated.map(record => (
                          <tr key={record._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <Avatar name={record.studentName} size={32} />
                                <div>
                                  <p className="font-bold text-gray-900 dark:text-white">{record.studentName}</p>
                                  <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">{record.studentId}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">{record.class || "—"}</td>
                            <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">{record.subject || "—"}</td>
                            <td className="px-4 py-3 text-sm font-mono text-gray-600 dark:text-gray-400">{fmtTime(record.time)}</td>
                            <td className="px-4 py-3"><StatusBadge status={record.status} /></td>
                            <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">{markedByName(record.markedBy)}</td>
                            <td className="px-4 py-3 text-right">
                              <button onClick={() => setSelectedRecord(record)}
                                className="w-8 h-8 rounded-lg flex items-center justify-center bg-blue-500/10 text-blue-500 border border-blue-500/20 hover:bg-blue-500/20 transition-colors"
                                aria-label="View record details">
                                <Icons.Eye />
                              </button>
                            </td>
                          </tr>
                        ))
                      }
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex justify-between items-center mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                    <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-bold bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 disabled:opacity-50 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors">
                      <Icons.ChevLeft /> Prev
                    </button>
                    <span className="text-sm font-semibold text-gray-600 dark:text-gray-400">Page {page} of {totalPages}</span>
                    <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-bold bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 disabled:opacity-50 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors">
                      Next <Icons.ChevRight />
                    </button>
                  </div>
                )}
              </SectionCard>
            )}

            {/* ── ANALYTICS ───────────────────────────────────────────────────── */}
            {activeTab === "analytics" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <SectionCard title="Status Distribution (30 Days)">
                  <div className="h-64"><StatusDonut records={allRecords} /></div>
                </SectionCard>

                {/* Per-student rate from 30-day history */}
                <SectionCard title="Student Attendance Rate (30 Days)">
                  {allRecords.length === 0
                    ? <p className="text-center text-gray-400 dark:text-gray-500 text-sm py-10">No data available.</p>
                    : (() => {
                      // Build unique students from allRecords
                      const studMap = new Map<string, string>();
                      allRecords.forEach(r => { if (!studMap.has(r.studentId)) studMap.set(r.studentId, r.studentName); });
                      const students = Array.from(studMap.entries());
                      return (
                        <div className="space-y-3 max-h-64 overflow-y-auto pr-2">
                          {students.map(([id, name]) => {
                            const recs = allRecords.filter(r => r.studentId === id);
                            const rate = recs.length > 0
                              ? Math.round((recs.filter(r => r.status === "PRESENT" || r.status === "LATE").length / recs.length) * 100)
                              : 0;
                            const color = rate >= 80 ? "#10b981" : rate >= 60 ? "#f59e0b" : "#f43f5e";
                            return (
                              <div key={id}>
                                <div className="flex justify-between items-center mb-1.5">
                                  <div className="flex items-center gap-2">
                                    <Avatar name={name} size={24} />
                                    <span className="text-sm font-bold text-gray-700 dark:text-gray-300 truncate max-w-[140px]">{name}</span>
                                  </div>
                                  <span className="text-sm font-bold" style={{ color }}>{rate}%</span>
                                </div>
                                <div className="h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                                  <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${rate}%`, background: color }} />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()
                  }
                </SectionCard>

                <div className="lg:col-span-2">
                  <SectionCard title="30-Day Attendance Trend"
                    action={<span className="px-2 py-0.5 rounded-full text-xs font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">{allRecords.length} total records</span>}>
                    <div className="h-64"><TrendChart records={allRecords} range="month" /></div>
                  </SectionCard>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {selectedRecord && <Modal record={selectedRecord} onClose={() => setSelectedRecord(null)} />}
    </Layout>
  );
}