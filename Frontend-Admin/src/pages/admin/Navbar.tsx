import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
    FiHome,
    FiUsers,
    FiCalendar,
    FiSettings,
    FiLogOut,
    FiBell,
    FiUser,
    FiMenu,
    FiX,
    FiMoon,
    FiSun,
    FiBarChart2,
    FiGrid,
    FiChevronRight,
} from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

// ─── Types ───────────────────────────────────────────────────────────────────

interface NavbarProps {
    toggleSidebar?: () => void;
    isSidebarOpen?: boolean;
}

interface Notification {
    id: string;
    title: string;
    message: string;
    createdAt: string;
    read: boolean;
    type: 'info' | 'success' | 'warning' | 'error';
}

interface NavLink {
    path: string;
    label: string;
    icon: React.ElementType;
    roles: string[];
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const getNotificationIcon = (type: string): string => {
    switch (type) {
        case 'success': return '✅';
        case 'warning': return '⚠️';
        case 'error': return '❌';
        default: return '📢';
    }
};

const formatTime = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const mins = Math.floor(diffMs / 60000);
    const hours = Math.floor(mins / 60);
    const days = Math.floor(hours / 24);

    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
};

// ─── Nav links config ─────────────────────────────────────────────────────────

const NAV_LINKS: NavLink[] = [
    { path: '/dashboard', label: 'Dashboard', icon: FiHome, roles: ['ADMIN', 'STAFF', 'user'] },
    { path: '/users', label: 'Users', icon: FiUsers, roles: ['ADMIN'] },
    { path: '/attendance', label: 'Attendance', icon: FiCalendar, roles: ['ADMIN', 'STAFF', 'user'] },
    { path: '/reports', label: 'Reports', icon: FiBarChart2, roles: ['ADMIN'] },
];

// ─── Component ────────────────────────────────────────────────────────────────

export const Navbar = ({ toggleSidebar, isSidebarOpen }: NavbarProps) => {
    const [isScrolled, setIsScrolled] = useState(false);
    const [showNotifications, setShowNotifications] = useState(false);
    const [showUserMenu, setShowUserMenu] = useState(false);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loadingNotifs, setLoadingNotifs] = useState(false);

    const notifRef = useRef<HTMLDivElement>(null);
    const userMenuRef = useRef<HTMLDivElement>(null);

    const location = useLocation();
    const navigate = useNavigate();
    const { user, logout } = useAuth();

    // ── Scroll shadow ──────────────────────────────────────────────────────
    useEffect(() => {
        const onScroll = () => setIsScrolled(window.scrollY > 10);
        window.addEventListener('scroll', onScroll);
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    // ── Dark mode ──────────────────────────────────────────────────────────
    useEffect(() => {
        const dark = localStorage.getItem('darkMode') === 'true';
        setIsDarkMode(dark);
        document.documentElement.classList.toggle('dark', dark);
    }, []);

    // ── Click-outside to close dropdowns ──────────────────────────────────
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (notifRef.current && !notifRef.current.contains(e.target as Node)) setShowNotifications(false);
            if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setShowUserMenu(false);
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    // ── Fetch notifications ────────────────────────────────────────────────
    useEffect(() => {
        if (user) fetchNotifications();
    }, [user]);

    const fetchNotifications = async () => {
        try {
            setLoadingNotifs(true);
            const token = localStorage.getItem('token') || sessionStorage.getItem('token');
            const res = await fetch('/api/notifications', {
                headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
            });
            // Silently ignore 404 — backend route not implemented yet
            if (res.ok) {
                const data = await res.json();
                setNotifications(Array.isArray(data) ? data : []);
            }
        } catch {
            // Network error — just show empty state
        } finally {
            setLoadingNotifs(false);
        }
    };

    const markAsRead = async (id: string) => {
        try {
            const token = localStorage.getItem('token') || sessionStorage.getItem('token');
            const res = await fetch(`/api/notifications/${id}/read`, {
                method: 'PATCH',
                headers: { Authorization: `Bearer ${token}` },
            });
            if (res.ok) {
                setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
            }
        } catch { /* silent */ }
    };

    const markAllAsRead = async () => {
        try {
            const token = localStorage.getItem('token') || sessionStorage.getItem('token');
            const res = await fetch('/api/notifications/mark-all-read', {
                method: 'PATCH',
                headers: { Authorization: `Bearer ${token}` },
            });
            if (res.ok) {
                setNotifications(prev => prev.map(n => ({ ...n, read: true })));
                toast.success('All notifications marked as read');
            }
        } catch {
            toast.error('Failed to update notifications');
        }
    };

    // ── Helpers ────────────────────────────────────────────────────────────
    const toggleDarkMode = () => {
        const next = !isDarkMode;
        setIsDarkMode(next);
        localStorage.setItem('darkMode', String(next));
        document.documentElement.classList.toggle('dark', next);
    };

    const handleLogout = async () => {
        try {
            logout();
            toast.success('Logged out successfully');
            navigate('/login');
        } catch {
            toast.error('Failed to logout');
        }
    };

    const isActive = (path: string) =>
        location.pathname === path || (path !== '/dashboard' && location.pathname.startsWith(path));

    const filteredLinks = NAV_LINKS.filter(l => l.roles.includes(user?.role ?? 'user'));
    const unreadCount = notifications.filter(n => !n.read).length;
    const avatar = user?.name?.charAt(0).toUpperCase() ?? 'U';

    // ── Render ─────────────────────────────────────────────────────────────
    return (
        <>
            {/* ═══════════════════════════ TOP NAVBAR ═══════════════════════════ */}
            <motion.nav
                initial={{ y: -80 }}
                animate={{ y: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                className={`fixed top-0 left-0 right-0 z-50 border-b transition-all duration-300 ${isScrolled
                    ? 'bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl shadow-md border-gray-200/60 dark:border-gray-700/60'
                    : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800'
                    }`}
            >
                <div className="px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16">

                        {/* ── Left: logo + hamburger + desktop links ──────────── */}
                        <div className="flex items-center gap-3">
                            {/* Mobile hamburger — only when toggleSidebar is wired */}
                            {toggleSidebar && (
                                <motion.button
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                    onClick={toggleSidebar}
                                    className="p-2 rounded-xl text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 lg:hidden"
                                    aria-label="Toggle sidebar"
                                >
                                    {isSidebarOpen ? <FiX size={20} /> : <FiMenu size={20} />}
                                </motion.button>
                            )}

                            {/* Logo */}
                            <Link to="/dashboard" className="flex items-center gap-2.5 shrink-0">
                                <motion.div
                                    whileHover={{ rotate: 90, scale: 1.05 }}
                                    transition={{ duration: 0.25 }}
                                    className="w-9 h-9 bg-gradient-to-br from-blue-600 to-violet-600 rounded-xl flex items-center justify-center shadow-md shadow-blue-500/25"
                                >
                                    <FiGrid className="text-white" size={18} />
                                </motion.div>
                                <span className="text-lg font-bold bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent hidden sm:block">
                                    AttendSys
                                </span>
                            </Link>

                            {/* Desktop nav links */}
                            <div className="hidden lg:flex items-center gap-1 ml-6">
                                {filteredLinks.map(link => {
                                    const active = isActive(link.path);
                                    return (
                                        <Link key={link.path} to={link.path} className="relative">
                                            <motion.div
                                                whileHover={{ y: -1 }}
                                                whileTap={{ y: 0 }}
                                                className={`px-4 py-2 rounded-xl flex items-center gap-2 text-sm font-medium transition-colors ${active
                                                    ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20'
                                                    : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800'
                                                    }`}
                                            >
                                                <link.icon size={16} />
                                                {link.label}
                                            </motion.div>
                                            {active && (
                                                <motion.div
                                                    layoutId="activeIndicator"
                                                    className="absolute -bottom-px left-2 right-2 h-0.5 rounded-full bg-gradient-to-r from-blue-600 to-violet-600"
                                                    initial={false}
                                                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                                                />
                                            )}
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>

                        {/* ── Right: actions ──────────────────────────────────── */}
                        <div className="flex items-center gap-1.5">

                            {/* Dark mode */}
                            <motion.button
                                whileHover={{ scale: 1.1, rotate: 20 }}
                                whileTap={{ scale: 0.9 }}
                                onClick={toggleDarkMode}
                                className="p-2 rounded-xl text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                                aria-label="Toggle dark mode"
                            >
                                {isDarkMode ? <FiSun size={19} /> : <FiMoon size={19} />}
                            </motion.button>

                            {/* Notifications */}
                            <div className="relative" ref={notifRef}>
                                <motion.button
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                    onClick={() => { setShowNotifications(v => !v); setShowUserMenu(false); }}
                                    className="relative p-2 rounded-xl text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                                    aria-label="Notifications"
                                >
                                    <FiBell size={19} />
                                    {unreadCount > 0 && (
                                        <motion.span
                                            key={unreadCount}
                                            initial={{ scale: 0 }}
                                            animate={{ scale: 1 }}
                                            className="absolute top-1 right-1 min-w-[16px] h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-0.5"
                                        >
                                            {unreadCount > 9 ? '9+' : unreadCount}
                                        </motion.span>
                                    )}
                                </motion.button>

                                <AnimatePresence>
                                    {showNotifications && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 8, scale: 0.95 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: 8, scale: 0.95 }}
                                            transition={{ duration: 0.18 }}
                                            className="absolute right-0 mt-2 w-80 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden z-50"
                                        >
                                            {/* Header */}
                                            <div className="px-4 py-3 bg-gradient-to-r from-blue-600 to-violet-600 flex items-center justify-between">
                                                <div>
                                                    <h3 className="text-sm font-semibold text-white">Notifications</h3>
                                                    {unreadCount > 0 && (
                                                        <p className="text-xs text-blue-100">{unreadCount} unread</p>
                                                    )}
                                                </div>
                                                {unreadCount > 0 && (
                                                    <button
                                                        onClick={markAllAsRead}
                                                        className="text-xs text-white/80 hover:text-white transition-colors underline-offset-2 hover:underline"
                                                    >
                                                        Mark all read
                                                    </button>
                                                )}
                                            </div>

                                            {/* List */}
                                            <div className="max-h-80 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-700">
                                                {loadingNotifs ? (
                                                    <div className="py-8 flex justify-center">
                                                        <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                                                    </div>
                                                ) : notifications.length > 0 ? (
                                                    notifications.map(n => (
                                                        <motion.button
                                                            key={n.id}
                                                            whileHover={{ backgroundColor: 'rgba(0,0,0,0.03)' }}
                                                            onClick={() => markAsRead(n.id)}
                                                            className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors ${!n.read ? 'bg-blue-50/60 dark:bg-blue-900/15' : ''
                                                                }`}
                                                        >
                                                            <span className="text-base mt-0.5 shrink-0">{getNotificationIcon(n.type)}</span>
                                                            <div className="flex-1 min-w-0">
                                                                <p className="text-sm font-medium text-gray-900 dark:text-white leading-snug truncate">
                                                                    {n.title}
                                                                </p>
                                                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">
                                                                    {n.message}
                                                                </p>
                                                                <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">
                                                                    {formatTime(n.createdAt)}
                                                                </p>
                                                            </div>
                                                            {!n.read && (
                                                                <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0 mt-1.5" />
                                                            )}
                                                        </motion.button>
                                                    ))
                                                ) : (
                                                    <div className="py-10 flex flex-col items-center gap-2 text-gray-400 dark:text-gray-500">
                                                        <FiBell size={28} />
                                                        <p className="text-sm">No notifications yet</p>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Footer */}
                                            <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-700/50 border-t border-gray-200 dark:border-gray-700">
                                                <button
                                                    onClick={fetchNotifications}
                                                    className="w-full text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 flex items-center justify-center gap-1 transition-colors"
                                                >
                                                    Refresh notifications
                                                </button>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            {/* User menu */}
                            <div className="relative" ref={userMenuRef}>
                                <motion.button
                                    whileHover={{ scale: 1.03 }}
                                    whileTap={{ scale: 0.97 }}
                                    onClick={() => { setShowUserMenu(v => !v); setShowNotifications(false); }}
                                    className="flex items-center gap-2.5 pl-1 pr-3 py-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                                    aria-label="User menu"
                                >
                                    <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-violet-600 rounded-xl flex items-center justify-center text-white text-sm font-bold shadow-sm">
                                        {avatar}
                                    </div>
                                    <div className="hidden sm:block text-left">
                                        <p className="text-sm font-semibold text-gray-900 dark:text-white leading-tight">
                                            {user?.name ?? 'User'}
                                        </p>
                                        <p className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                                            {user?.role ?? 'Guest'}
                                        </p>
                                    </div>
                                </motion.button>

                                <AnimatePresence>
                                    {showUserMenu && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 8, scale: 0.95 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: 8, scale: 0.95 }}
                                            transition={{ duration: 0.18 }}
                                            className="absolute right-0 mt-2 w-52 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden z-50"
                                        >
                                            {/* User info header */}
                                            <div className="px-4 py-3 bg-gradient-to-r from-blue-600 to-violet-600">
                                                <p className="text-sm font-semibold text-white">{user?.name}</p>
                                                <p className="text-xs text-blue-100 truncate">{user?.email}</p>
                                            </div>

                                            <div className="py-1">
                                                <Link
                                                    to="/profile"
                                                    onClick={() => setShowUserMenu(false)}
                                                    className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                                                >
                                                    <FiUser size={15} className="text-gray-400" />
                                                    Profile
                                                    <FiChevronRight size={13} className="ml-auto text-gray-300" />
                                                </Link>
                                                <Link
                                                    to="/settings"
                                                    onClick={() => setShowUserMenu(false)}
                                                    className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                                                >
                                                    <FiSettings size={15} className="text-gray-400" />
                                                    Settings
                                                    <FiChevronRight size={13} className="ml-auto text-gray-300" />
                                                </Link>
                                            </div>

                                            <div className="border-t border-gray-100 dark:border-gray-700">
                                                <button
                                                    onClick={handleLogout}
                                                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                                                >
                                                    <FiLogOut size={15} />
                                                    Sign out
                                                </button>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>
                    </div>
                </div>
            </motion.nav>

            {/* ═══════════════════════ MOBILE SIDEBAR DRAWER ════════════════════ */}
            <AnimatePresence>
                {isSidebarOpen && (
                    <>
                        {/* Backdrop */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={toggleSidebar}
                            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden"
                        />

                        {/* Drawer */}
                        <motion.aside
                            initial={{ x: -280 }}
                            animate={{ x: 0 }}
                            exit={{ x: -280 }}
                            transition={{ type: 'spring', damping: 28, stiffness: 220 }}
                            className="fixed top-0 left-0 bottom-0 w-72 bg-white dark:bg-gray-900 shadow-2xl z-50 lg:hidden flex flex-col"
                        >
                            {/* Drawer header */}
                            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-800">
                                <div className="flex items-center gap-3">
                                    <div className="w-9 h-9 bg-gradient-to-br from-blue-600 to-violet-600 rounded-xl flex items-center justify-center shadow-md">
                                        <FiGrid className="text-white" size={18} />
                                    </div>
                                    <span className="text-base font-bold bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
                                        AttendSys
                                    </span>
                                </div>
                                <motion.button
                                    whileTap={{ scale: 0.9 }}
                                    onClick={toggleSidebar}
                                    className="p-2 rounded-xl text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                                >
                                    <FiX size={18} />
                                </motion.button>
                            </div>

                            {/* User info */}
                            <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
                                <div className="flex items-center gap-3">
                                    <div className="w-11 h-11 bg-gradient-to-br from-blue-500 to-violet-600 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow">
                                        {avatar}
                                    </div>
                                    <div>
                                        <p className="text-sm font-semibold text-gray-900 dark:text-white">{user?.name}</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user?.email}</p>
                                        <span className="inline-block mt-0.5 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 rounded-full">
                                            {user?.role}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Nav links */}
                            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                                {filteredLinks.map(link => {
                                    const active = isActive(link.path);
                                    return (
                                        <Link
                                            key={link.path}
                                            to={link.path}
                                            onClick={toggleSidebar}
                                        >
                                            <motion.div
                                                whileHover={{ x: 3 }}
                                                whileTap={{ scale: 0.98 }}
                                                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${active
                                                    ? 'bg-gradient-to-r from-blue-50 to-violet-50 dark:from-blue-900/25 dark:to-violet-900/25 text-blue-600 dark:text-blue-400'
                                                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                                                    }`}
                                            >
                                                <link.icon size={18} className={active ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400'} />
                                                {link.label}
                                                {active && (
                                                    <span className="ml-auto w-1.5 h-1.5 rounded-full bg-gradient-to-r from-blue-500 to-violet-500" />
                                                )}
                                            </motion.div>
                                        </Link>
                                    );
                                })}
                            </nav>

                            {/* Drawer footer */}
                            <div className="px-3 py-4 border-t border-gray-100 dark:border-gray-800 space-y-1">
                                <Link to="/settings" onClick={toggleSidebar}>
                                    <motion.div
                                        whileHover={{ x: 3 }}
                                        className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                                    >
                                        <FiSettings size={18} className="text-gray-400" />
                                        Settings
                                    </motion.div>
                                </Link>
                                <motion.button
                                    whileHover={{ x: 3 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={handleLogout}
                                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                                >
                                    <FiLogOut size={18} />
                                    Sign out
                                </motion.button>
                            </div>
                        </motion.aside>
                    </>
                )}
            </AnimatePresence>

            {/* ═══════════════════════ MOBILE BOTTOM TAB BAR ════════════════════ */}
            <div className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl border-t border-gray-200 dark:border-gray-800 safe-area-bottom">
                <div className="flex items-center justify-around px-2 py-1">
                    {filteredLinks.map(link => {
                        const active = isActive(link.path);
                        return (
                            <Link
                                key={link.path}
                                to={link.path}
                                className="flex-1 flex flex-col items-center py-2 gap-0.5 min-w-0 relative"
                            >
                                {active && (
                                    <motion.div
                                        layoutId="mobileActiveTab"
                                        className="absolute inset-x-2 inset-y-1 rounded-xl bg-blue-50 dark:bg-blue-900/25"
                                        initial={false}
                                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                                    />
                                )}
                                <motion.div
                                    whileTap={{ scale: 0.85 }}
                                    className="relative z-10 flex flex-col items-center gap-0.5"
                                >
                                    <link.icon
                                        size={20}
                                        className={
                                            active
                                                ? 'text-blue-600 dark:text-blue-400'
                                                : 'text-gray-400 dark:text-gray-500'
                                        }
                                    />
                                    <span className={`text-[10px] font-medium truncate ${active ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'
                                        }`}>
                                        {link.label}
                                    </span>
                                </motion.div>
                            </Link>
                        );
                    })}

                    {/* Bell in bottom tab */}
                    <button
                        onClick={() => { setShowNotifications(v => !v); setShowUserMenu(false); }}
                        className="flex-1 flex flex-col items-center py-2 gap-0.5 relative"
                    >
                        <div className="relative">
                            <FiBell size={20} className="text-gray-400 dark:text-gray-500" />
                            {unreadCount > 0 && (
                                <span className="absolute -top-1 -right-1 min-w-[14px] h-3.5 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center px-0.5">
                                    {unreadCount > 9 ? '9+' : unreadCount}
                                </span>
                            )}
                        </div>
                        <span className="text-[10px] font-medium text-gray-500 dark:text-gray-400">Alerts</span>
                    </button>
                </div>
            </div>
        </>
    );
};