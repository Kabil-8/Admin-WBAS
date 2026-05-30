// src/pages/admin/UserManagement.tsx
import { useState, useEffect, useMemo } from "react";
import { Layout } from "../../components/Layout";
import { apiRequest } from "../../utils/api";
import toast from "react-hot-toast";

// ─── Icons (matching dashboard style) ─────────────────────────────────────────
const Icons = {
    Users: () => (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 00-3-3.87" />
            <path d="M16 3.13a4 4 0 010 7.75" />
        </svg>
    ),
    Edit: () => (
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <path d="M17 3l4 4-7 7H10v-4l7-7z" />
            <path d="M4 20h16" />
        </svg>
    ),
    Trash: () => (
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
        </svg>
    ),
    Refresh: () => (
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <polyline points="1 4 1 10 7 10" />
            <path d="M3.51 15a9 9 0 102.13-9.36L1 10" />
        </svg>
    ),
    Search: () => (
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
    ),
    ChevLeft: () => (
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <polyline points="15 18 9 12 15 6" />
        </svg>
    ),
    ChevRight: () => (
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <polyline points="9 18 15 12 9 6" />
        </svg>
    ),
    Shield: () => (
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <path d="M12 2L3 7v7c0 5 9 8 9 8s9-3 9-8V7l-9-5z" />
            <path d="M12 8v4M12 16h.01" />
        </svg>
    ),
    Star: () => (
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
    ),
    User: () => (
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
            <circle cx="12" cy="7" r="4" />
        </svg>
    ),
    Mail: () => (
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <rect x="2" y="4" width="20" height="16" rx="2" />
            <path d="M22 7L12 13 2 7" />
        </svg>
    ),
    Close: () => (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
    ),
};

// ─── Avatar Component (matching dashboard) ────────────────────────────────────
function Avatar({ name, size = 34 }: { name: string; size?: number }) {
    const colors = ["#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#f43f5e", "#06b6d4"];
    const hue = colors[(name || "?").charCodeAt(0) % colors.length];
    return (
        <div
            className="flex-shrink-0 flex items-center justify-center text-white font-bold"
            style={{
                width: size,
                height: size,
                borderRadius: size * 0.3,
                background: `linear-gradient(135deg, ${hue}, ${hue}88)`,
                fontSize: size * 0.38,
                boxShadow: `0 2px 8px ${hue}44`,
            }}
        >
            {(name || "?").charAt(0).toUpperCase()}
        </div>
    );
}

// ─── Role Badge Component ─────────────────────────────────────────────────────
function RoleBadge({ role }: { role: string }) {
    const config: Record<string, { color: string; bg: string; label: string }> = {
        ADMIN: { color: "#f43f5e", bg: "rgba(244,63,94,0.12)", label: "Admin" },
        STAFF: { color: "#f59e0b", bg: "rgba(245,158,11,0.12)", label: "Staff" },
        STUDENT: { color: "#10b981", bg: "rgba(16,185,129,0.12)", label: "Student" },
        USER: { color: "#8b5cf6", bg: "rgba(139,92,246,0.12)", label: "User" },
    };
    const cfg = config[role] || config.USER;

    return (
        <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold"
            style={{
                background: cfg.bg,
                color: cfg.color,
                border: `1px solid ${cfg.color}33`,
            }}
        >
            {role === "ADMIN" ? <Icons.Shield /> : role === "STAFF" ? <Icons.Star /> : <Icons.User />}
            {cfg.label}
        </span>
    );
}

// ─── KPI Card (matching dashboard) ────────────────────────────────────────────
function KpiCard({
    label,
    value,
    icon,
    color,
}: {
    label: string;
    value: string | number;
    icon: React.ReactNode;
    color: string;
}) {
    return (
        <div className="bg-white dark:bg-gray-800/80 backdrop-blur-sm border border-gray-200 dark:border-gray-700 rounded-2xl p-6 relative overflow-hidden">
            <div
                className="absolute -top-6 -right-6 w-20 h-20 rounded-full opacity-15 blur-2xl pointer-events-none"
                style={{ background: color }}
            />
            <div className="flex justify-between items-start">
                <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{
                        background: `${color}22`,
                        border: `1px solid ${color}33`,
                        color: color,
                    }}
                >
                    {icon}
                </div>
            </div>
            <p className="mt-4 text-3xl font-extrabold text-gray-900 dark:text-white tabular-nums">
                {value}
            </p>
            <p className="mt-1 text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase">
                {label}
            </p>
        </div>
    );
}

// ─── Section Card (matching dashboard) ────────────────────────────────────────
function SectionCard({
    title,
    action,
    children,
    className = "",
}: {
    title: string;
    action?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <div
            className={`bg-white dark:bg-gray-800/90 backdrop-blur-sm border border-gray-200 dark:border-gray-700 rounded-2xl p-6 ${className}`}
        >
            <div className="flex justify-between items-center mb-5">
                <h2 className="text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase">
                    {title}
                </h2>
                {action}
            </div>
            {children}
        </div>
    );
}

// ─── Edit User Modal ──────────────────────────────────────────────────────────
function EditUserModal({
    user,
    onClose,
    onUpdate,
}: {
    user: User | null;
    onClose: () => void;
    onUpdate: (userId: string, role: string) => Promise<void>;
}) {
    const [selectedRole, setSelectedRole] = useState(user?.role || "STUDENT");
    const [loading, setLoading] = useState(false);

    if (!user) return null;

    const handleSubmit = async () => {
        setLoading(true);
        await onUpdate(user._id, selectedRole);
        setLoading(false);
        onClose();
    };

    return (
        <div
            onClick={onClose}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: "rgba(0,0,0,0.65)", backdropFilter: "blur(8px)" }}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-md border border-gray-200 dark:border-gray-700 shadow-2xl"
            >
                <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-start">
                    <div>
                        <p className="text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase">
                            User Management
                        </p>
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white">Edit User Role</h3>
                    </div>
                    <button
                        onClick={onClose}
                        className="w-8 h-8 rounded-lg flex items-center justify-center bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                    >
                        <Icons.Close />
                    </button>
                </div>

                <div className="p-6 space-y-5">
                    <div className="flex items-center gap-4 p-4 rounded-xl bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700">
                        <Avatar name={user.name} size={48} />
                        <div>
                            <p className="font-bold text-gray-900 dark:text-white text-lg">{user.name}</p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">{user.email}</p>
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase mb-2">
                            Role
                        </label>
                        <select
                            value={selectedRole}
                            onChange={(e) => setSelectedRole(e.target.value)}
                            className="w-full px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                        >
                            <option value="STUDENT">Student</option>
                            <option value="STAFF">Staff</option>
                            <option value="ADMIN">Admin</option>
                        </select>
                    </div>

                    <div className="flex gap-3 pt-2">
                        <button
                            onClick={handleSubmit}
                            disabled={loading}
                            className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-purple-500 text-white font-bold text-sm shadow-lg shadow-blue-500/25 hover:opacity-90 transition-opacity disabled:opacity-50"
                        >
                            {loading ? "Updating..." : "Save Changes"}
                        </button>
                        <button
                            onClick={onClose}
                            className="flex-1 px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 font-bold text-sm hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

// ─── Main Component ───────────────────────────────────────────────────────────
interface User {
    _id: string;
    name: string;
    email: string;
    role: string;
    createdAt?: string;
    lastActive?: string;
}

export function UserManagement() {
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState<string>("all");
    const [page, setPage] = useState(1);
    const ITEMS_PER_PAGE = 10;

    useEffect(() => {
        loadUsers();
    }, []);

    const loadUsers = async () => {
        try {
            const data = await apiRequest<User[]>("/admin/users");
            setUsers(data);
        } catch (error) {
            toast.error("Failed to load users");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const handleRefresh = async () => {
        setRefreshing(true);
        await loadUsers();
        toast.success("Users refreshed");
    };

    const handleRoleChange = async (userId: string, newRole: string) => {
        try {
            await apiRequest(`/admin/users/${userId}`, {
                method: "PUT",
                data: { role: newRole },
            });
            toast.success("User role updated");
            loadUsers();
        } catch (error) {
            toast.error("Failed to update role");
        }
    };

    // Stats calculation
    const stats = useMemo(() => {
        const total = users.length;
        const admins = users.filter((u) => u.role === "ADMIN").length;
        const staff = users.filter((u) => u.role === "STAFF").length;
        const students = users.filter((u) => u.role === "STUDENT").length;
        return { total, admins, staff, students };
    }, [users]);

    // Filtered users
    const filteredUsers = useMemo(() => {
        const searchLower = search.toLowerCase();
        return users.filter((user) => {
            if (roleFilter !== "all" && user.role !== roleFilter) return false;
            if (search && !user.name.toLowerCase().includes(searchLower) && !user.email.toLowerCase().includes(searchLower))
                return false;
            return true;
        });
    }, [users, search, roleFilter]);

    const totalPages = Math.max(1, Math.ceil(filteredUsers.length / ITEMS_PER_PAGE));
    const paginatedUsers = filteredUsers.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

    useEffect(() => {
        setPage(1);
    }, [search, roleFilter]);

    return (
        <Layout useNewNavbar={true}>
            <div className="space-y-6">
                {/* Page Header */}
                <div className="flex items-center justify-between flex-wrap gap-4">
                    <div>
                        <p className="text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase">
                            Administration
                        </p>
                        <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                            User Management
                        </h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                            Manage all system users and their roles
                        </p>
                    </div>

                    <button
                        onClick={handleRefresh}
                        disabled={refreshing}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-100 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 text-sm font-bold hover:opacity-85 transition-opacity disabled:opacity-60"
                    >
                        <span className={refreshing ? "animate-spin" : ""}>
                            <Icons.Refresh />
                        </span>
                        Refresh
                    </button>
                </div>

                {/* KPI Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <KpiCard
                        label="Total Users"
                        value={loading ? "—" : stats.total}
                        icon={<Icons.Users />}
                        color="#3b82f6"
                    />
                    <KpiCard
                        label="Admins"
                        value={loading ? "—" : stats.admins}
                        icon={<Icons.Shield />}
                        color="#f43f5e"
                    />
                    <KpiCard
                        label="Staff"
                        value={loading ? "—" : stats.staff}
                        icon={<Icons.Star />}
                        color="#f59e0b"
                    />
                    <KpiCard
                        label="Students"
                        value={loading ? "—" : stats.students}
                        icon={<Icons.User />}
                        color="#10b981"
                    />
                </div>

                {/* Role Distribution Row */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {[
                        { label: "Admins", value: stats.admins, color: "#f43f5e", icon: <Icons.Shield /> },
                        { label: "Staff", value: stats.staff, color: "#f59e0b", icon: <Icons.Star /> },
                        { label: "Students", value: stats.students, color: "#10b981", icon: <Icons.User /> },
                    ].map(({ label, value, color, icon }) => (
                        <div
                            key={label}
                            className="flex items-center gap-4 p-5 rounded-2xl backdrop-blur-sm"
                            style={{
                                background: `${color}12`,
                                border: `1px solid ${color}30`,
                            }}
                        >
                            <div
                                className="w-10 h-10 rounded-xl flex items-center justify-center"
                                style={{
                                    background: `${color}22`,
                                    border: `1px solid ${color}33`,
                                    color: color,
                                }}
                            >
                                {icon}
                            </div>
                            <div>
                                <p className="text-2xl font-extrabold text-gray-900 dark:text-white tabular-nums">
                                    {loading ? "—" : value}
                                </p>
                                <p className="text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase">
                                    {label}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Loading State */}
                {loading && (
                    <div className="flex justify-center items-center h-64">
                        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500/20 border-t-blue-500"></div>
                    </div>
                )}

                {/* Users Table */}
                {!loading && (
                    <SectionCard
                        title={`All Users · ${filteredUsers.length} entries`}
                        action={
                            <div className="flex gap-2">
                                {/* Search */}
                                <div className="relative">
                                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500">
                                        <Icons.Search />
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="Search users..."
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        className="pl-9 pr-3 py-1.5 rounded-xl bg-gray-100 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                                    />
                                </div>
                                {/* Role Filter */}
                                <select
                                    value={roleFilter}
                                    onChange={(e) => setRoleFilter(e.target.value)}
                                    className="px-3 py-1.5 rounded-xl bg-gray-100 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none"
                                >
                                    <option value="all">All Roles</option>
                                    <option value="ADMIN">Admin</option>
                                    <option value="STAFF">Staff</option>
                                    <option value="STUDENT">Student</option>
                                </select>
                            </div>
                        }
                    >
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                <thead className="bg-gray-50 dark:bg-gray-900/50">
                                    <tr>
                                        <th className="px-4 py-3 text-left text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase">
                                            User
                                        </th>
                                        <th className="px-4 py-3 text-left text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase">
                                            Email
                                        </th>
                                        <th className="px-4 py-3 text-left text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase">
                                            Role
                                        </th>
                                        <th className="px-4 py-3 text-left text-xs font-bold tracking-wider text-gray-500 dark:text-gray-400 uppercase">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                    {paginatedUsers.length === 0 ? (
                                        <tr>
                                            <td colSpan={4} className="px-4 py-12 text-center text-gray-400 dark:text-gray-500">
                                                No users found
                                            </td>
                                        </tr>
                                    ) : (
                                        paginatedUsers.map((user) => (
                                            <tr
                                                key={user._id}
                                                className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                                            >
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-3">
                                                        <Avatar name={user.name} size={34} />
                                                        <span className="font-bold text-gray-900 dark:text-white">
                                                            {user.name}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-400">
                                                        <Icons.Mail />
                                                        {user.email}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <RoleBadge role={user.role} />
                                                </td>
                                                <td className="px-4 py-3">
                                                    <button
                                                        onClick={() => setEditingUser(user)}
                                                        className="w-8 h-8 rounded-lg flex items-center justify-center bg-blue-500/10 text-blue-500 border border-blue-500/20 hover:bg-blue-500/20 transition-colors"
                                                        title="Edit user role"
                                                    >
                                                        <Icons.Edit />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div className="flex justify-between items-center mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                                <button
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    disabled={page === 1}
                                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-bold bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                                >
                                    <Icons.ChevLeft /> Prev
                                </button>
                                <span className="text-sm font-semibold text-gray-600 dark:text-gray-400">
                                    Page {page} of {totalPages}
                                </span>
                                <button
                                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                    disabled={page === totalPages}
                                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-bold bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                                >
                                    Next <Icons.ChevRight />
                                </button>
                            </div>
                        )}
                    </SectionCard>
                )}
            </div>

            {/* Edit Modal */}
            {editingUser && (
                <EditUserModal
                    user={editingUser}
                    onClose={() => setEditingUser(null)}
                    onUpdate={handleRoleChange}
                />
            )}
        </Layout>
    );
}