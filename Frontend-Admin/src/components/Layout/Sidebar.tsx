import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
    FiHome,
    FiUsers,
    FiBookOpen,
    FiBarChart2,
    FiSettings,
    FiLogOut,
    FiChevronLeft,
    FiChevronRight,
} from 'react-icons/fi';

interface SidebarProps {
    collapsed: boolean;
    toggleSidebar: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ collapsed, toggleSidebar }) => {
    const { user, logout } = useAuth();

    const adminLinks = [
        { to: '/admin', icon: FiHome, label: 'Dashboard' },
        { to: '/admin/users', icon: FiUsers, label: 'Users' },
        { to: '/admin/classes', icon: FiBookOpen, label: 'Classes' },
        { to: '/admin/reports', icon: FiBarChart2, label: 'Reports' },
        { to: '/admin/settings', icon: FiSettings, label: 'Settings' },
    ];

    return (
        <div className={`bg-white dark:bg-gray-800 h-screen fixed left-0 top-0 shadow-lg transition-all duration-300 ${collapsed ? 'w-20' : 'w-64'
            }`}>
            <div className="flex flex-col h-full">
                {/* Logo */}
                <div className="flex items-center justify-between p-4 border-b dark:border-gray-700">
                    {!collapsed && (
                        <span className="text-xl font-bold text-blue-600">Attendify</span>
                    )}
                    <button
                        onClick={toggleSidebar}
                        className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                        {collapsed ? <FiChevronRight /> : <FiChevronLeft />}
                    </button>
                </div>

                {/* Navigation Links */}
                <nav className="flex-1 overflow-y-auto py-4">
                    {adminLinks.map((link) => (
                        <NavLink
                            key={link.to}
                            to={link.to}
                            className={({ isActive }) =>
                                `flex items-center px-4 py-3 mx-2 rounded-lg transition-colors ${isActive
                                    ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600'
                                    : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                                }`
                            }
                        >
                            <link.icon className="text-xl" />
                            {!collapsed && <span className="ml-3">{link.label}</span>}
                        </NavLink>
                    ))}
                </nav>

                {/* User Info & Logout */}
                <div className="border-t dark:border-gray-700 p-4">
                    <div className="flex items-center mb-4">
                        <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
                            <span className="text-blue-600 font-semibold">
                                {user?.name?.charAt(0) || 'A'}
                            </span>
                        </div>
                        {!collapsed && (
                            <div className="ml-3">
                                <p className="text-sm font-medium">{user?.name}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">Administrator</p>
                            </div>
                        )}
                    </div>
                    <button
                        onClick={logout}
                        className="flex items-center w-full px-4 py-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                    >
                        <FiLogOut />
                        {!collapsed && <span className="ml-3">Logout</span>}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Sidebar;