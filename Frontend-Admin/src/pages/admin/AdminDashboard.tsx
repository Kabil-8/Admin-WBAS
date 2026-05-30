// src/pages/admin/AdminDashboard.tsx
import { useState, useEffect, useMemo, useCallback } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ChartOptions,
  ScriptableContext,
} from "chart.js";
import { Line, Bar, Doughnut } from "react-chartjs-2";
import { adminAPI, attendanceAPI, handleApiError } from "../../utils/api";
import { Layout } from "../../components/Layout";
import toast from "react-hot-toast";

ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, ArcElement, Title, Tooltip, Legend, Filler
);

// ─── Types — aligned with the real MongoDB schemas ────────────────────────────

/** Matches User mongoose model (password excluded by backend) */
interface User {
  _id: string;
  name: string;
  email: string;
  /** Backend stores lowercase: "admin" | "staff" | "user" */
  role: string;
  studentId?: string;
  class?: string;
  semester?: number;
  department?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Matches Attendance mongoose model fields exactly.
 * status enum: "PRESENT" | "ABSENT" | "LATE" | "HALF-DAY" | "HOLIDAY"
 */
interface Attendance {
  _id: string;
  studentId: string;
  studentName: string;
  date: string;           // "YYYY-MM-DD"
  time: string;           // "HH:MM"
  class: string;
  subject: string;
  method: string;
  status: string;         // "PRESENT" | "ABSENT" | "LATE" | "HALF-DAY" | "HOLIDAY"
  wifiRouter?: string | null;
  markedBy:
  | { _id: string; name: string; email: string; role: string }
  | string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────
const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmtShortDate = (iso: string) => {
  if (!iso) return "—";
  try { return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" }); }
  catch { return "—"; }
};

/** Attendance `time` field is "HH:MM" string — just return it directly */
const fmtTime = (t?: string) => t || "—";

const getRelativeTime = (date: string) => {
  if (!date) return "—";
  try {
    const diffMs = Date.now() - new Date(date).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHrs = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHrs / 24);
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHrs < 24) return `${diffHrs}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return fmtShortDate(date);
  } catch { return "—"; }
};

/** Backend stores lowercase roles. Normalise to consistently lowercase. */
const normalizeRole = (role: string): "admin" | "staff" | "user" => {
  const r = (role || "").toLowerCase();
  if (r === "admin") return "admin";
  if (r === "staff") return "staff";
  return "user";
};

// ─── Icons (inline SVG, zero extra deps) ─────────────────────────────────────
const Icons = {
  Refresh: () => <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 102.13-9.36L1 10" /></svg>,
  Users: () => <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87" /><path d="M16 3.13a4 4 0 010 7.75" /></svg>,
  Check: () => <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><polyline points="20 6 9 17 4 12" /></svg>,
  Clock: () => <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>,
  TrendUp: () => <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" /></svg>,
  BarChart: () => <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /><line x1="2" y1="20" x2="22" y2="20" /></svg>,
  Key: () => <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="8" cy="15" r="5" /><path d="M21 2l-9.6 9.6" /><path d="M15.5 7.5l3 3L22 7l-3-3" /></svg>,
  Brief: () => <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16" /></svg>,
  Grad: () => <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M22 10v6M2 10l10-5 10 5-10 5z" /><path d="M6 12v5c3 3 9 3 12 0v-5" /></svg>,
  Calendar: () => <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>,
  Subject: () => <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M4 19.5A2.5 2.5 0 016.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" /></svg>,
  Download: () => <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>,
  SearchIcon: () => <svg className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>,
};

// ─── Avatar ───────────────────────────────────────────────────────────────────
function Avatar({ name, size = 34 }: { name: string; size?: number }) {
  const palette = ["#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#f43f5e", "#06b6d4"];
  const n = name || "?";
  const hue = palette[n.charCodeAt(0) % palette.length];
  return (
    <div
      className="flex-shrink-0 flex items-center justify-center text-white font-bold"
      style={{
        width: size, height: size,
        borderRadius: size * 0.3,
        background: `linear-gradient(135deg,${hue},${hue}88)`,
        fontSize: size * 0.38,
        boxShadow: `0 2px 8px ${hue}44`,
      }}
    >
      {n.charAt(0).toUpperCase()}
    </div>
  );
}

// ─── KPI Card ─────────────────────────────────────────────────────────────────
function KpiCard({ label, value, sub, icon, color, delta }: {
  label: string; value: string | number; sub?: string;
  icon: React.ReactNode; color: string; delta?: number;
}) {
  return (
    <div className="bg-white dark:bg-gray-800/80 backdrop-blur-sm border border-gray-200 dark:border-gray-700 rounded-2xl p-6 relative overflow-hidden group hover:shadow-lg transition-all duration-300">
      <div className="absolute -top-6 -right-6 w-20 h-20 rounded-full opacity-15 blur-2xl pointer-events-none group-hover:opacity-25 transition-opacity" style={{ background: color }} />
      <div className="flex justify-between items-start">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${color}22`, border: `1px solid ${color}33`, color }}>
          {icon}
        </div>
        {delta !== undefined && (
          <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${delta >= 0 ? 'bg-green-500/10 text-green-500 border-green-500/20' : 'bg-rose-500/10 text-rose-500 border-rose-500/20'}`}>
            {delta >= 0 ? "▲" : "▼"} {Math.abs(delta)}%
          </span>
        )}
      </div>
      <p className="mt-4 text-3xl font-extrabold text-gray-900 dark:text-white tabular-nums">{value}</p>
      <p className="mt-1 text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase">{label}</p>
      {sub && <p className="mt-0.5 text-xs font-semibold text-gray-400 dark:text-gray-500">{sub}</p>}
    </div>
  );
}

// ─── Section card ─────────────────────────────────────────────────────────────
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
function TrendChart({ attendance, range }: { attendance: Attendance[]; range: "week" | "month" | "year" }) {
  const isDark = document.documentElement.classList.contains("dark");

  const { labels, vals } = useMemo(() => {
    const now = new Date();
    if (range === "week") {
      const ls: string[] = [], vs: number[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now); d.setDate(now.getDate() - i);
        const ds = d.toISOString().slice(0, 10);
        ls.push(DAY_LABELS[d.getDay()]);
        // Attendance date field is "YYYY-MM-DD" string
        vs.push(attendance.filter(a => a.date === ds).length);
      }
      return { labels: ls, vals: vs };
    }
    if (range === "month") {
      const ls: string[] = [], vs: number[] = [];
      for (let w = 3; w >= 0; w--) {
        const end = new Date(now); end.setDate(now.getDate() - w * 7);
        const start = new Date(end); start.setDate(end.getDate() - 6);
        const es = end.toISOString().slice(0, 10), ss = start.toISOString().slice(0, 10);
        ls.push(`W${4 - w}`);
        vs.push(attendance.filter(a => a.date >= ss && a.date <= es).length);
      }
      return { labels: ls, vals: vs };
    }
    // year
    const ls = MONTH_LABELS;
    const yr = now.getFullYear();
    const vs = MONTH_LABELS.map((_, i) => {
      const mm = String(i + 1).padStart(2, "0");
      return attendance.filter(a => a.date.startsWith(`${yr}-${mm}`)).length;
    });
    return { labels: ls, vals: vs };
  }, [attendance, range]);

  const data = {
    labels,
    datasets: [{
      label: "Check-ins",
      data: vals,
      borderColor: "#3b82f6",
      backgroundColor: (ctx: ScriptableContext<"line">) => {
        const g = ctx.chart.ctx.createLinearGradient(0, 0, 0, 220);
        g.addColorStop(0, "rgba(59,130,246,0.28)"); g.addColorStop(1, "rgba(59,130,246,0)");
        return g;
      },
      tension: 0.45, fill: true,
      pointBackgroundColor: "#3b82f6",
      pointBorderColor: isDark ? "#0f172a" : "#ffffff",
      pointBorderWidth: 2,
      pointRadius: vals.length <= 12 ? 5 : 0,
      pointHoverRadius: 6,
    }],
  };

  const options: ChartOptions<"line"> = {
    responsive: true, maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { backgroundColor: isDark ? "#1e293b" : "#ffffff", titleColor: isDark ? "#fff" : "#0f172a", bodyColor: isDark ? "rgba(255,255,255,0.8)" : "rgba(15,23,42,0.8)", borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)", borderWidth: 1, padding: 12, cornerRadius: 10 },
    },
    scales: {
      y: { beginAtZero: true, grid: { color: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)" }, ticks: { color: isDark ? "rgba(255,255,255,0.5)" : "rgba(15,23,42,0.5)", font: { size: 11 } }, border: { display: false } },
      x: { grid: { display: false }, ticks: { color: isDark ? "rgba(255,255,255,0.5)" : "rgba(15,23,42,0.5)", font: { size: 11 } }, border: { display: false } },
    },
  };

  return <Line data={data} options={options} />;
}

// ─── Growth Chart ─────────────────────────────────────────────────────────────
function GrowthChart({ users }: { users: User[] }) {
  const isDark = document.documentElement.classList.contains("dark");

  const { labels, vals } = useMemo(() => {
    const now = new Date();
    const ls: string[] = [], vs: number[] = [];
    for (let i = 7; i >= 0; i--) {
      const end = new Date(now); end.setDate(now.getDate() - i * 7);
      const start = new Date(end); start.setDate(end.getDate() - 6);
      const es = end.toISOString().slice(0, 10), ss = start.toISOString().slice(0, 10);
      ls.push(`W${8 - i}`);
      vs.push(users.filter(u => u.createdAt >= ss && u.createdAt <= es).length);
    }
    return { labels: ls, vals: vs };
  }, [users]);

  const data = {
    labels,
    datasets: [{ label: "New Users", data: vals, backgroundColor: "rgba(139,92,246,0.7)", borderRadius: 6 }],
  };

  const options: ChartOptions<"bar"> = {
    responsive: true, maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { backgroundColor: isDark ? "#1e293b" : "#ffffff", titleColor: isDark ? "#fff" : "#0f172a", bodyColor: isDark ? "rgba(255,255,255,0.8)" : "rgba(15,23,42,0.8)", borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)", borderWidth: 1, padding: 12, cornerRadius: 10 },
    },
    scales: {
      y: { beginAtZero: true, grid: { color: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)" }, ticks: { color: isDark ? "rgba(255,255,255,0.5)" : "rgba(15,23,42,0.5)", font: { size: 11 } }, border: { display: false } },
      x: { grid: { display: false }, ticks: { color: isDark ? "rgba(255,255,255,0.5)" : "rgba(15,23,42,0.5)", font: { size: 11 } }, border: { display: false } },
    },
  };

  return <Bar data={data} options={options} />;
}

// ─── Status Donut ─────────────────────────────────────────────────────────────
function StatusDonut({ attendance }: { attendance: Attendance[] }) {
  const isDark = document.documentElement.classList.contains("dark");

  const { labels, vals, colors } = useMemo(() => {
    // Real statuses are uppercase
    const map: Record<string, number> = {};
    attendance.forEach(a => { const s = a.status || "PRESENT"; map[s] = (map[s] || 0) + 1; });
    const entries = Object.entries(map);
    const palette = ["#10b981", "#f43f5e", "#f59e0b", "#8b5cf6", "#38bdf8", "#f97316"];
    return {
      labels: entries.map(([k]) => k.charAt(0) + k.slice(1).toLowerCase()),
      vals: entries.map(([, v]) => v),
      colors: entries.map((_, i) => palette[i % palette.length]),
    };
  }, [attendance]);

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

// ─── Main Dashboard ───────────────────────────────────────────────────────────
export function AdminDashboard() {
  const [users, setUsers] = useState<User[]>([]);
  const [attendance, setAttend] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefresh] = useState(false);
  const [range, setRange] = useState<"week" | "month" | "year">("week");
  const [activeTab, setActiveTab] = useState<"overview" | "users" | "analytics">("overview");
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  // ── Fetch ─────────────────────────────────────────────────────────────────
  const loadData = useCallback(async (initial = false) => {
    try {
      if (initial) setLoading(true);

      // Run both in parallel
      const [uRes, aRes] = await Promise.all<any>([
        adminAPI.getUsers(),          // GET /api/admin/users
        attendanceAPI.getAllAttendance(), // GET /api/attendance/all
      ]);

      // adminAPI.getUsers returns an array directly
      const usersData: User[] = Array.isArray(uRes) ? uRes
        : Array.isArray(uRes?.data) ? uRes.data
          : [];

      // attendanceAPI.getAllAttendance returns an array directly
      const attendanceData: Attendance[] = Array.isArray(aRes) ? aRes
        : Array.isArray(aRes?.data) ? aRes.data
          : [];

      setUsers(usersData);
      setAttend(attendanceData);
    } catch (err) {
      toast.error(`Failed to load: ${handleApiError(err)}`);
    } finally {
      if (initial) setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(true); }, [loadData]);

  const handleRefresh = async () => {
    setRefresh(true);
    await loadData(false);
    setRefresh(false);
    toast.success("Dashboard refreshed");
  };

  // ── Stats ─────────────────────────────────────────────────────────────────
  const stats = useMemo(() => {
    // Date field in schema is "YYYY-MM-DD" string
    const todayStr = new Date().toISOString().slice(0, 10);
    const todayAtt = attendance.filter(a => a.date === todayStr).length;

    // present = status is PRESENT or LATE (attended)
    const totalPresent = attendance.filter(a => a.status === "PRESENT").length;
    const totalAbsent = attendance.filter(a => a.status === "ABSENT").length;
    const totalLate = attendance.filter(a => a.status === "LATE").length;
    const totalHalfDay = attendance.filter(a => a.status === "HALF-DAY").length;

    const attRate = users.length
      ? Math.round((todayAtt / users.length) * 100) : 0;

    return {
      total: users.length,
      admins: users.filter(u => normalizeRole(u.role) === "admin").length,
      staff: users.filter(u => normalizeRole(u.role) === "staff").length,
      regular: users.filter(u => normalizeRole(u.role) === "user").length,
      todayAtt,
      attRate,
      totalAtt: attendance.length,
      totalPresent,
      totalAbsent,
      totalLate,
      totalHalfDay,
    };
  }, [users, attendance]);

  // ── Filtered users ────────────────────────────────────────────────────────
  const filteredUsers = useMemo(() =>
    users.filter(u => {
      if (roleFilter !== "all" && normalizeRole(u.role) !== roleFilter) return false;
      if (searchTerm &&
        !u.name?.toLowerCase().includes(searchTerm.toLowerCase()) &&
        !u.email?.toLowerCase().includes(searchTerm.toLowerCase())) return false;
      return true;
    }), [users, roleFilter, searchTerm]);

  // ── Recent feed — sorted by createdAt desc ────────────────────────────────
  const recentFeed = useMemo(() =>
    [...attendance]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 8),
    [attendance]);

  // ── Top subjects (replaces "locations" — schema has subject/class not location) ─
  const subjectData = useMemo(() =>
    Object.entries(
      attendance.reduce((m: Record<string, number>, a) => {
        const key = a.subject || "Unknown";
        m[key] = (m[key] || 0) + 1;
        return m;
      }, {})
    ).sort((a, b) => b[1] - a[1]).slice(0, 5),
    [attendance]);

  // ── Status colour helper ──────────────────────────────────────────────────
  const statusColor = (s: string) => {
    switch (s) {
      case "PRESENT": return "#10b981";
      case "ABSENT": return "#f43f5e";
      case "LATE": return "#f59e0b";
      case "HALF-DAY": return "#f97316";
      case "HOLIDAY": return "#8b5cf6";
      default: return "#6b7280";
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <Layout useNewNavbar={true}>
      <div className="space-y-6">

        {/* Page Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <p className="text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase">Admin Portal</p>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              Dashboard Overview
            </h1>
          </div>

          <div className="flex gap-2 items-center flex-wrap">
            {/* Range selector */}
            <div className="flex items-center bg-gray-100 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
              {(["week", "month", "year"] as const).map(r => (
                <button key={r} onClick={() => setRange(r)}
                  className="px-4 py-2 text-sm font-bold capitalize transition-all duration-200"
                  style={{ background: range === r ? "linear-gradient(135deg,#3b82f6,#8b5cf6)" : "transparent", color: range === r ? "#fff" : undefined }}
                >{r}</button>
              ))}
            </div>
            {/* Refresh */}
            <button onClick={handleRefresh} disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-100 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 text-sm font-bold hover:opacity-85 disabled:opacity-60 transition-opacity"
            >
              <span className={refreshing ? "animate-spin" : ""}><Icons.Refresh /></span> Refresh
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <KpiCard label="Total Users" value={loading ? "—" : stats.total} icon={<Icons.Users />} color="#3b82f6" sub="Registered" />
          <KpiCard label="Check-ins Today" value={loading ? "—" : stats.todayAtt} icon={<Icons.Calendar />} color="#f59e0b" sub={`${stats.attRate}% attendance rate`} />
          <KpiCard label="Present Today" value={loading ? "—" : stats.totalPresent} icon={<Icons.Check />} color="#10b981" sub="PRESENT status" />
          <KpiCard label="Total Records" value={loading ? "—" : stats.totalAtt} icon={<Icons.TrendUp />} color="#8b5cf6" sub="All time" />
        </div>

        {/* Role split */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            { label: "Admins", value: stats.admins, color: "#f43f5e", icon: <Icons.Key /> },
            { label: "Staff", value: stats.staff, color: "#f59e0b", icon: <Icons.Brief /> },
            { label: "Users", value: stats.regular, color: "#38bdf8", icon: <Icons.Grad /> },
          ].map(({ label, value, color, icon }) => (
            <div key={label} className="flex items-center gap-4 p-5 rounded-2xl backdrop-blur-sm"
              style={{ background: `${color}12`, border: `1px solid ${color}30` }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ background: `${color}22`, border: `1px solid ${color}33`, color }}>
                {icon}
              </div>
              <div>
                <p className="text-2xl font-extrabold text-gray-900 dark:text-white tabular-nums">{loading ? "—" : value}</p>
                <p className="text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase">{label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl w-fit">
          {([
            { id: "overview" as const, label: "Overview", icon: "TrendUp" },
            { id: "users" as const, label: "Users", icon: "Users" },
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
                }}
              ><Ic /> {label}</button>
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
                {/* Trend — spans 2 */}
                <div className="lg:col-span-2">
                  <SectionCard
                    title={`Attendance Trend · ${range}`}
                    action={
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                        {stats.totalAtt} total
                      </span>
                    }
                  >
                    <div className="h-64"><TrendChart attendance={attendance} range={range} /></div>
                  </SectionCard>
                </div>

                {/* Right column */}
                <div className="space-y-4">
                  {/* Recent check-ins */}
                  <SectionCard title="Recent Check-ins">
                    {recentFeed.length === 0
                      ? <p className="text-sm text-gray-400 dark:text-gray-500">No records yet</p>
                      : (
                        <div className="space-y-3">
                          {recentFeed.slice(0, 6).map(a => {
                            const sc = statusColor(a.status);
                            return (
                              <div key={a._id} className="flex items-center justify-between">
                                <div className="flex items-center gap-2.5">
                                  <Avatar name={a.studentName} size={30} />
                                  <div>
                                    <p className="text-sm font-bold text-gray-700 dark:text-gray-300 truncate max-w-[120px]">
                                      {a.studentName}
                                    </p>
                                    <p className="text-xs text-gray-400 dark:text-gray-500">
                                      {a.date} · {fmtTime(a.time)}
                                    </p>
                                  </div>
                                </div>
                                <span className="px-2 py-0.5 rounded-full text-xs font-bold whitespace-nowrap"
                                  style={{ background: `${sc}18`, color: sc, border: `1px solid ${sc}33` }}>
                                  {a.status}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                  </SectionCard>

                  {/* Top subjects */}
                  <SectionCard title="Top Subjects">
                    {subjectData.length === 0
                      ? <p className="text-sm text-gray-400 dark:text-gray-500">No subject data</p>
                      : (
                        <div className="space-y-3">
                          {subjectData.map(([subject, count], i) => {
                            const pct = stats.totalAtt ? Math.round((count / stats.totalAtt) * 100) : 0;
                            const colors = ["#3b82f6", "#8b5cf6", "#f59e0b", "#f43f5e", "#38bdf8"];
                            const color = colors[i % colors.length];
                            return (
                              <div key={subject}>
                                <div className="flex justify-between mb-1">
                                  <div className="flex items-center gap-1.5 text-gray-600 dark:text-gray-400">
                                    <Icons.Subject />
                                    <span className="text-xs font-bold truncate max-w-[140px]">{subject}</span>
                                  </div>
                                  <span className="text-xs font-bold" style={{ color }}>{count}</span>
                                </div>
                                <div className="h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                                  <div className="h-full rounded-full transition-all duration-1000"
                                    style={{ width: `${pct}%`, background: color }} />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                  </SectionCard>
                </div>
              </div>
            )}

            {/* ── USERS ───────────────────────────────────────────────────────── */}
            {activeTab === "users" && (
              <div className="bg-white dark:bg-gray-800/90 backdrop-blur-sm border border-gray-200 dark:border-gray-700 rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center flex-wrap gap-3">
                  <h2 className="text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase">
                    All Users — {filteredUsers.length} total
                  </h2>
                  <div className="flex gap-2">
                    <div className="relative">
                      <Icons.SearchIcon />
                      <input type="text" placeholder="Search users..."
                        value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                        className="pl-9 pr-3 py-1.5 rounded-xl bg-gray-100 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                      />
                    </div>
                    <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)}
                      className="px-3 py-1.5 rounded-xl bg-gray-100 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none"
                    >
                      <option value="all">All Roles</option>
                      <option value="admin">Admin</option>
                      <option value="staff">Staff</option>
                      <option value="user">User</option>
                    </select>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-900/50">
                      <tr>
                        {["User", "Email", "Role", "Student ID", "Class", "Joined"].map(h => (
                          <th key={h} className="px-6 py-3 text-left text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                      {filteredUsers.length === 0
                        ? <tr><td colSpan={6} className="px-6 py-12 text-center text-gray-400 dark:text-gray-500">No users found</td></tr>
                        : filteredUsers.map(u => {
                          const nr = normalizeRole(u.role);
                          const rc = nr === "admin" ? "#f43f5e" : nr === "staff" ? "#f59e0b" : "#38bdf8";
                          return (
                            <tr key={u._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                  <Avatar name={u.name} size={34} />
                                  <span className="font-bold text-gray-900 dark:text-white">{u.name}</span>
                                </div>
                              </td>
                              <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">{u.email}</td>
                              <td className="px-6 py-4">
                                <span className="px-2.5 py-1 rounded-full text-xs font-bold"
                                  style={{ background: `${rc}18`, color: rc, border: `1px solid ${rc}33` }}>
                                  {nr}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400 font-mono">
                                {u.studentId || "—"}
                              </td>
                              <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                                {u.class || "—"}
                              </td>
                              <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                                {fmtShortDate(u.createdAt)}
                              </td>
                            </tr>
                          );
                        })
                      }
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ── ANALYTICS ───────────────────────────────────────────────────── */}
            {activeTab === "analytics" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Status pie */}
                <SectionCard title="Status Distribution">
                  <div className="h-64"><StatusDonut attendance={attendance} /></div>
                </SectionCard>

                {/* Status counts */}
                <SectionCard title="Status Summary">
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: "Present", value: stats.totalPresent, color: "#10b981" },
                      { label: "Absent", value: stats.totalAbsent, color: "#f43f5e" },
                      { label: "Late", value: stats.totalLate, color: "#f59e0b" },
                      { label: "Half Day", value: stats.totalHalfDay, color: "#f97316" },
                    ].map(({ label, value, color }) => (
                      <div key={label} className="rounded-xl p-4 flex items-center gap-3"
                        style={{ background: `${color}12`, border: `1px solid ${color}30` }}>
                        <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: color }} />
                        <div>
                          <p className="text-xl font-extrabold text-gray-900 dark:text-white tabular-nums">{value}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">{label}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </SectionCard>

                {/* User growth */}
                <SectionCard title="User Registrations · Last 8 Weeks">
                  <div className="h-64"><GrowthChart users={users} /></div>
                </SectionCard>

                {/* Trend */}
                <div className="lg:col-span-2">
                  <SectionCard title={`Attendance Trend · ${range}`}
                    action={<span className="px-2 py-0.5 rounded-full text-xs font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">{stats.totalAtt} total</span>}>
                    <div className="h-56"><TrendChart attendance={attendance} range={range} /></div>
                  </SectionCard>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}