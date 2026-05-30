import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Layout } from '../../components/Layout';
import { attendanceAPI, userAPI, adminAPI, handleApiError } from '../../utils/api';
import toast from 'react-hot-toast';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import {
    FiBarChart2,
    FiTrendingUp,
    FiDownload,
    FiCalendar,
    FiUsers,
    FiClock,
    FiCheckCircle,
    FiAlertCircle,
    FiXCircle,
    FiPrinter,
    FiRefreshCw,
} from 'react-icons/fi';
import {
    PieChart,
    Pie,
    Cell,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
    AreaChart,
    Area,
    LineChart,
    Line,
} from 'recharts';

// ──────────────────────────────────────────────────────────────────────────────
// Types — aligned with the real Attendance schema
// ──────────────────────────────────────────────────────────────────────────────

interface ReportFilters {
    startDate: Date;
    endDate: Date;
    reportType: 'attendance' | 'users' | 'performance' | 'summary';
    groupBy: 'day' | 'week' | 'month';
}

/** Shape returned by GET /api/users */
interface User {
    _id: string;
    name: string;
    email: string;
    role: string;
    studentId?: string;
    department?: string;
    class?: string;
}

/**
 * Shape returned by GET /api/attendance/*
 * Matches the Attendance mongoose schema (studentId, studentName, status uppercase, etc.)
 */
interface AttendanceRecord {
    _id: string;
    studentId: string;
    studentName: string;
    date: string;       // "YYYY-MM-DD"
    time: string;
    class: string;
    subject: string;
    status: 'PRESENT' | 'ABSENT' | 'LATE' | 'HALF-DAY' | 'HOLIDAY';
    method: string;
    markedBy: { _id: string; name: string; email: string; role: string } | string;
    notes: string;
}

interface TrendPoint {
    date: string;
    present: number;
    absent: number;
    late: number;
    percentage: number;
}

interface UserStat {
    studentId: string;
    userName: string;
    userRole: string;
    present: number;
    absent: number;
    late: number;
    halfDay: number;
    percentage: number;
}

interface ClassStat {
    className: string;
    count: number;
    present: number;
    absent: number;
    percentage: number;
}

interface ReportData {
    summary: {
        totalDays: number;
        totalUsers: number;
        totalAttendance: number;
        averageAttendance: number;
        totalPresent: number;
        totalAbsent: number;
        totalLate: number;
        totalHalfDay: number;
    };
    trends: TrendPoint[];
    userStats: UserStat[];
    classStats: ClassStat[];
}

// Pie chart helper
interface PieEntry { name: string; value: number }

// ──────────────────────────────────────────────────────────────────────────────
// Component
// ──────────────────────────────────────────────────────────────────────────────

const COLORS = ['#3B82F6', '#EF4444', '#F59E0B', '#10B981', '#8B5CF6', '#EC4899'];

export const ReportsPage = () => {
    const [filters, setFilters] = useState<ReportFilters>({
        startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        endDate: new Date(),
        reportType: 'summary',
        groupBy: 'day',
    });

    const [users, setUsers] = useState<User[]>([]);
    const [reportData, setReportData] = useState<ReportData | null>(null);
    const [generating, setGenerating] = useState(false);
    const [activeTab, setActiveTab] = useState<'summary' | 'charts' | 'details'>('summary');

    useEffect(() => { loadUsers(); }, []);

    // ── Load users ──────────────────────────────────────────────────────────
    const loadUsers = async () => {
        try {
            // Try /users first, fall back to /admin/users
            let data: User[] = [];
            try {
                data = await userAPI.getUsers();
            } catch {
                data = await adminAPI.getUsers();
            }
            setUsers(Array.isArray(data) ? data : []);
        } catch (error) {
            toast.error(`Failed to load users: ${handleApiError(error)}`);
        }
    };

    // ── Generate report ─────────────────────────────────────────────────────
    const generateReport = async () => {
        if (!filters.startDate || !filters.endDate) {
            toast.error('Please select date range');
            return;
        }
        if (filters.startDate > filters.endDate) {
            toast.error('Start date must be before end date');
            return;
        }

        setGenerating(true);
        try {
            const start = filters.startDate.toISOString().split('T')[0];
            const end = filters.endDate.toISOString().split('T')[0];

            const attendanceData: AttendanceRecord[] =
                await attendanceAPI.getAttendanceByDateRange(start, end);

            const processed = processReportData(attendanceData, users, start, end);
            setReportData(processed);
            toast.success('Report generated successfully');
        } catch (error) {
            toast.error(`Failed to generate report: ${handleApiError(error)}`);
        } finally {
            setGenerating(false);
        }
    };

    // ── Process raw data → ReportData ───────────────────────────────────────
    const processReportData = (
        attendanceData: AttendanceRecord[],
        usersData: User[],
        start: string,
        end: string,
    ): ReportData => {
        // Build date range array
        const dateRange: string[] = [];
        const cur = new Date(start);
        const endDate = new Date(end);
        while (cur <= endDate) {
            dateRange.push(cur.toISOString().split('T')[0]);
            cur.setDate(cur.getDate() + 1);
        }

        const totalStudents = usersData.length || 1; // avoid /0

        // Trends per day
        const trends: TrendPoint[] = dateRange.map(d => {
            const day = attendanceData.filter(a => a.date === d || a.date?.startsWith(d));
            const present = day.filter(a => a.status === 'PRESENT').length;
            const absent = day.filter(a => a.status === 'ABSENT').length;
            const late = day.filter(a => a.status === 'LATE').length;
            return {
                date: new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                present,
                absent,
                late,
                percentage: Math.round(((present + late) / totalStudents) * 100),
            };
        });

        // Per-student stats — match by studentId
        const userStats: UserStat[] = usersData.map(u => {
            const records = attendanceData.filter(a => a.studentId === u.studentId || a.studentId === u._id);
            const present = records.filter(a => a.status === 'PRESENT').length;
            const absent = records.filter(a => a.status === 'ABSENT').length;
            const late = records.filter(a => a.status === 'LATE').length;
            const halfDay = records.filter(a => a.status === 'HALF-DAY').length;
            return {
                studentId: u.studentId ?? u._id,
                userName: u.name,
                userRole: u.role,
                present,
                absent,
                late,
                halfDay,
                percentage: dateRange.length > 0
                    ? Math.round(((present + late) / dateRange.length) * 100)
                    : 0,
            };
        }).sort((a, b) => b.percentage - a.percentage);

        // Per-class stats (using the class field on attendance records)
        const classNames = [...new Set(attendanceData.map(a => a.class || 'Unknown'))];
        const classStats: ClassStat[] = classNames.map(cls => {
            const records = attendanceData.filter(a => (a.class || 'Unknown') === cls);
            const present = records.filter(a => a.status === 'PRESENT').length;
            const absent = records.filter(a => a.status === 'ABSENT').length;
            const studentCount = new Set(records.map(r => r.studentId)).size;
            return {
                className: cls,
                count: studentCount,
                present,
                absent,
                percentage: records.length > 0
                    ? Math.round((present / records.length) * 100)
                    : 0,
            };
        });

        const totalPresent = attendanceData.filter(a => a.status === 'PRESENT').length;
        const totalAbsent = attendanceData.filter(a => a.status === 'ABSENT').length;
        const totalLate = attendanceData.filter(a => a.status === 'LATE').length;
        const totalHalfDay = attendanceData.filter(a => a.status === 'HALF-DAY').length;
        const totalPossible = totalStudents * dateRange.length;

        return {
            summary: {
                totalDays: dateRange.length,
                totalUsers: usersData.length,
                totalAttendance: attendanceData.length,
                averageAttendance: totalPossible > 0
                    ? Math.round(((totalPresent + totalLate) / totalPossible) * 100)
                    : 0,
                totalPresent,
                totalAbsent,
                totalLate,
                totalHalfDay,
            },
            trends,
            userStats,
            classStats,
        };
    };

    // ── Export ──────────────────────────────────────────────────────────────
    const exportToCSV = () => {
        if (!reportData) return;

        const summaryRows = Object.entries(reportData.summary).map(([k, v]) => [
            k.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase()),
            String(v),
        ]);

        const csv = [
            ['Report Summary'],
            ['Metric', 'Value'],
            ...summaryRows,
            [],
            ['User Performance'],
            ['Student ID', 'Name', 'Role', 'Present', 'Absent', 'Late', 'Half Day', 'Percentage'],
            ...reportData.userStats.map(u => [
                u.studentId,
                u.userName,
                u.userRole,
                String(u.present),
                String(u.absent),
                String(u.late),
                String(u.halfDay),
                `${u.percentage}%`,
            ]),
        ].map(r => r.join(',')).join('\n');

        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `report_${filters.startDate.toISOString().split('T')[0]}_to_${filters.endDate.toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast.success('CSV exported');
    };

    const handleExport = (format: 'pdf' | 'excel' | 'csv') => {
        if (!reportData) { toast.error('Generate a report first'); return; }
        if (format === 'csv') exportToCSV();
        else toast.success(`${format.toUpperCase()} export — coming soon`);
    };

    // ── Pie data ────────────────────────────────────────────────────────────
    const pieData: PieEntry[] = reportData
        ? [
            { name: 'Present', value: reportData.summary.totalPresent },
            { name: 'Absent', value: reportData.summary.totalAbsent },
            { name: 'Late', value: reportData.summary.totalLate },
            { name: 'Half Day', value: reportData.summary.totalHalfDay },
        ].filter(d => d.value > 0)
        : [];

    // ── Render ──────────────────────────────────────────────────────────────
    return (
        <Layout>
            <div className="space-y-6">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: -16 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
                >
                    <div>
                        <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                            Reports & Analytics
                        </h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                            Generate and analyse attendance reports from real data
                        </p>
                    </div>

                    <div className="flex gap-2 flex-wrap">
                        <motion.button
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.97 }}
                            onClick={() => handleExport('csv')}
                            disabled={!reportData}
                            className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-medium flex items-center gap-2 shadow-sm hover:shadow disabled:opacity-40 transition-all"
                        >
                            <FiDownload size={15} /> Export CSV
                        </motion.button>

                        <motion.button
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.97 }}
                            onClick={() => window.print()}
                            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl text-sm font-medium flex items-center gap-2 shadow-sm hover:opacity-90 transition-all"
                        >
                            <FiPrinter size={15} /> Print
                        </motion.button>
                    </div>
                </motion.div>

                {/* Filters */}
                <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.08 }}
                    className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-gray-200 dark:border-gray-700"
                >
                    <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4 flex items-center gap-2 uppercase tracking-wide">
                        <FiBarChart2 className="text-blue-600" size={15} />
                        Report Filters
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div>
                            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                                Start Date
                            </label>
                            <DatePicker
                                selected={filters.startDate}
                                onChange={(d: Date | null) => d && setFilters(f => ({ ...f, startDate: d }))}
                                maxDate={filters.endDate}
                                className="w-full px-3 py-2 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                                End Date
                            </label>
                            <DatePicker
                                selected={filters.endDate}
                                onChange={(d: Date | null) => d && setFilters(f => ({ ...f, endDate: d }))}
                                minDate={filters.startDate}
                                maxDate={new Date()}
                                className="w-full px-3 py-2 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                                Report Type
                            </label>
                            <select
                                value={filters.reportType}
                                onChange={e => setFilters(f => ({ ...f, reportType: e.target.value as any }))}
                                className="w-full px-3 py-2 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="summary">Summary</option>
                                <option value="attendance">Attendance</option>
                                <option value="performance">Performance</option>
                                <option value="users">Users</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                                Group By
                            </label>
                            <select
                                value={filters.groupBy}
                                onChange={e => setFilters(f => ({ ...f, groupBy: e.target.value as any }))}
                                className="w-full px-3 py-2 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="day">Daily</option>
                                <option value="week">Weekly</option>
                                <option value="month">Monthly</option>
                            </select>
                        </div>
                    </div>

                    <div className="flex justify-end mt-5">
                        <motion.button
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.97 }}
                            onClick={generateReport}
                            disabled={generating}
                            className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl text-sm font-semibold flex items-center gap-2 shadow-md hover:opacity-90 disabled:opacity-60 transition-all"
                        >
                            {generating ? (
                                <><FiRefreshCw className="animate-spin" size={15} /> Generating…</>
                            ) : (
                                <><FiTrendingUp size={15} /> Generate Report</>
                            )}
                        </motion.button>
                    </div>
                </motion.div>

                {/* ── Report output ─────────────────────────────────────────── */}
                {reportData && (
                    <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.12 }}
                        className="space-y-4"
                    >
                        {/* Tab bar */}
                        <div className="flex gap-2">
                            {(['summary', 'charts', 'details'] as const).map(tab => (
                                <button
                                    key={tab}
                                    onClick={() => setActiveTab(tab)}
                                    className={`px-5 py-2 rounded-xl text-sm font-medium transition-all ${activeTab === tab
                                            ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-md'
                                            : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700'
                                        }`}
                                >
                                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                                </button>
                            ))}
                        </div>

                        {/* ── SUMMARY tab ───────────────────────────────────── */}
                        {activeTab === 'summary' && (
                            <div className="space-y-6">
                                {/* KPI cards */}
                                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                                    <StatCard title="Period (days)" value={reportData.summary.totalDays} icon={FiCalendar} gradient="from-blue-500 to-blue-600" />
                                    <StatCard title="Total Users" value={reportData.summary.totalUsers} icon={FiUsers} gradient="from-purple-500 to-purple-600" />
                                    <StatCard title="Avg Attendance" value={`${reportData.summary.averageAttendance}%`} icon={FiTrendingUp} gradient="from-emerald-500 to-teal-600" />
                                    <StatCard title="Present Records" value={reportData.summary.totalPresent} icon={FiCheckCircle} gradient="from-green-500 to-emerald-600" />
                                </div>

                                {/* Status breakdown + class bars */}
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                    {/* Status breakdown */}
                                    <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
                                        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Status Breakdown</h3>
                                        <div className="grid grid-cols-2 gap-3">
                                            <StatusBadge label="Present" value={reportData.summary.totalPresent} color="text-green-600" bg="bg-green-50 dark:bg-green-900/20" icon={FiCheckCircle} />
                                            <StatusBadge label="Absent" value={reportData.summary.totalAbsent} color="text-red-600" bg="bg-red-50 dark:bg-red-900/20" icon={FiXCircle} />
                                            <StatusBadge label="Late" value={reportData.summary.totalLate} color="text-amber-600" bg="bg-amber-50 dark:bg-amber-900/20" icon={FiAlertCircle} />
                                            <StatusBadge label="Half Day" value={reportData.summary.totalHalfDay} color="text-orange-600" bg="bg-orange-50 dark:bg-orange-900/20" icon={FiClock} />
                                        </div>

                                        {pieData.length > 0 && (
                                            <div className="h-52 mt-4">
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <PieChart>
                                                        <Pie
                                                            data={pieData}
                                                            cx="50%"
                                                            cy="50%"
                                                            outerRadius={72}
                                                            label={({ name, percent }) =>
                                                                `${name} ${((percent || 0) * 100).toFixed(0)}%`
                                                            }
                                                            labelLine={false}
                                                            dataKey="value"
                                                        >
                                                            {pieData.map((_, i) => (
                                                                <Cell key={i} fill={COLORS[i % COLORS.length]} />
                                                            ))}
                                                        </Pie>
                                                        <Tooltip />
                                                    </PieChart>
                                                </ResponsiveContainer>
                                            </div>
                                        )}
                                    </div>

                                    {/* Class performance bars */}
                                    <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
                                        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Class Performance</h3>
                                        {reportData.classStats.length === 0 ? (
                                            <p className="text-sm text-gray-400 text-center py-8">No class data available</p>
                                        ) : (
                                            <div className="space-y-4">
                                                {reportData.classStats.slice(0, 8).map(c => (
                                                    <div key={c.className}>
                                                        <div className="flex justify-between text-xs mb-1">
                                                            <span className="text-gray-600 dark:text-gray-400 font-medium truncate max-w-[70%]">
                                                                {c.className}
                                                                <span className="ml-1 text-gray-400">({c.count} students)</span>
                                                            </span>
                                                            <span className="font-semibold text-gray-800 dark:text-white">{c.percentage}%</span>
                                                        </div>
                                                        <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-2">
                                                            <motion.div
                                                                initial={{ width: 0 }}
                                                                animate={{ width: `${c.percentage}%` }}
                                                                transition={{ duration: 0.6, ease: 'easeOut' }}
                                                                className="bg-gradient-to-r from-blue-500 to-purple-600 h-2 rounded-full"
                                                            />
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* ── CHARTS tab ────────────────────────────────────── */}
                        {activeTab === 'charts' && (
                            <div className="space-y-6">
                                <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
                                    <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Attendance Trend (Stacked)</h3>
                                    <div className="h-72">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <AreaChart data={reportData.trends}>
                                                <defs>
                                                    <linearGradient id="gradPresent" x1="0" y1="0" x2="0" y2="1">
                                                        <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.7} />
                                                        <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.1} />
                                                    </linearGradient>
                                                    <linearGradient id="gradLate" x1="0" y1="0" x2="0" y2="1">
                                                        <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.7} />
                                                        <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.1} />
                                                    </linearGradient>
                                                    <linearGradient id="gradAbsent" x1="0" y1="0" x2="0" y2="1">
                                                        <stop offset="5%" stopColor="#EF4444" stopOpacity={0.7} />
                                                        <stop offset="95%" stopColor="#EF4444" stopOpacity={0.1} />
                                                    </linearGradient>
                                                </defs>
                                                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                                                <YAxis tick={{ fontSize: 11 }} />
                                                <Tooltip />
                                                <Legend />
                                                <Area type="monotone" dataKey="present" stackId="1" stroke="#3B82F6" fill="url(#gradPresent)" name="Present" />
                                                <Area type="monotone" dataKey="late" stackId="1" stroke="#F59E0B" fill="url(#gradLate)" name="Late" />
                                                <Area type="monotone" dataKey="absent" stackId="1" stroke="#EF4444" fill="url(#gradAbsent)" name="Absent" />
                                            </AreaChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>

                                <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
                                    <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Daily Attendance % (Line)</h3>
                                    <div className="h-72">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <LineChart data={reportData.trends}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                                                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                                                <Tooltip formatter={(v: number | undefined) => [`${v ?? 0}%`, 'Attendance']} />
                                                <Legend />
                                                <Line
                                                    type="monotone"
                                                    dataKey="percentage"
                                                    stroke="#8B5CF6"
                                                    strokeWidth={2.5}
                                                    dot={{ r: 3 }}
                                                    activeDot={{ r: 5 }}
                                                    name="Attendance %"
                                                />
                                            </LineChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* ── DETAILS tab ───────────────────────────────────── */}
                        {activeTab === 'details' && (
                            <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead className="bg-gray-50 dark:bg-gray-700/60">
                                            <tr>
                                                {['Student', 'Role', 'Present', 'Absent', 'Late', 'Half Day', 'Attendance %'].map(h => (
                                                    <th key={h} className="px-5 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                                        {h}
                                                    </th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                            {reportData.userStats.length === 0 ? (
                                                <tr>
                                                    <td colSpan={7} className="px-5 py-8 text-center text-gray-400">
                                                        No matching user attendance data
                                                    </td>
                                                </tr>
                                            ) : (
                                                reportData.userStats.map(stat => (
                                                    <tr key={stat.studentId} className="hover:bg-gray-50 dark:hover:bg-gray-700/40 transition-colors">
                                                        <td className="px-5 py-3.5">
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
                                                                    {stat.userName.charAt(0).toUpperCase()}
                                                                </div>
                                                                <div>
                                                                    <p className="font-medium text-gray-900 dark:text-white">{stat.userName}</p>
                                                                    <p className="text-xs text-gray-400">{stat.studentId}</p>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-5 py-3.5">
                                                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
                                                                {stat.userRole}
                                                            </span>
                                                        </td>
                                                        <td className="px-5 py-3.5 font-semibold text-green-600 dark:text-green-400">{stat.present}</td>
                                                        <td className="px-5 py-3.5 font-semibold text-red-600 dark:text-red-400">{stat.absent}</td>
                                                        <td className="px-5 py-3.5 font-semibold text-amber-600 dark:text-amber-400">{stat.late}</td>
                                                        <td className="px-5 py-3.5 font-semibold text-orange-600 dark:text-orange-400">{stat.halfDay}</td>
                                                        <td className="px-5 py-3.5">
                                                            <div className="flex items-center gap-2">
                                                                <div className="w-20 bg-gray-100 dark:bg-gray-700 rounded-full h-1.5">
                                                                    <motion.div
                                                                        initial={{ width: 0 }}
                                                                        animate={{ width: `${stat.percentage}%` }}
                                                                        transition={{ duration: 0.5 }}
                                                                        className={`h-1.5 rounded-full ${stat.percentage >= 75 ? 'bg-green-500' :
                                                                                stat.percentage >= 50 ? 'bg-amber-500' : 'bg-red-500'
                                                                            }`}
                                                                    />
                                                                </div>
                                                                <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                                                                    {stat.percentage}%
                                                                </span>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </motion.div>
                )}

                {/* Empty state before first generate */}
                {!reportData && !generating && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.2 }}
                        className="bg-white/60 dark:bg-gray-800/60 rounded-2xl border border-dashed border-gray-300 dark:border-gray-600 py-16 flex flex-col items-center gap-3 text-gray-400"
                    >
                        <FiBarChart2 size={40} className="opacity-40" />
                        <p className="text-sm font-medium">Select a date range and click <span className="text-blue-600">Generate Report</span></p>
                    </motion.div>
                )}
            </div>
        </Layout>
    );
};

// ──────────────────────────────────────────────────────────────────────────────
// Mini sub-components
// ──────────────────────────────────────────────────────────────────────────────

interface StatCardProps {
    title: string;
    value: number | string;
    icon: React.ElementType;
    gradient: string;
}

const StatCard = ({ title, value, icon: Icon, gradient }: StatCardProps) => (
    <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl shadow-lg p-5 border border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
            <div>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-medium uppercase tracking-wide">{title}</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{value}</p>
            </div>
            <div className={`w-11 h-11 bg-gradient-to-br ${gradient} rounded-xl flex items-center justify-center shadow-md`}>
                <Icon className="text-white" size={20} />
            </div>
        </div>
    </div>
);

interface StatusBadgeProps {
    label: string;
    value: number;
    color: string;
    bg: string;
    icon: React.ElementType;
}

const StatusBadge = ({ label, value, color, bg, icon: Icon }: StatusBadgeProps) => (
    <div className={`${bg} rounded-xl p-3 flex items-center gap-3`}>
        <Icon className={`${color} shrink-0`} size={18} />
        <div>
            <p className={`text-lg font-bold ${color}`}>{value}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
        </div>
    </div>
);

export default ReportsPage;