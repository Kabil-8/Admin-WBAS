// src/components/Layout/index.tsx
import { ReactNode, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { LogOut, User, Menu, X } from 'lucide-react';
import { Navbar } from '../../pages/admin/Navbar';

interface LayoutProps {
    children: ReactNode;
    useNewNavbar?: boolean;
    isDark?: boolean;
    onToggleDark?: () => void;
}

export function Layout({ children, useNewNavbar = true, isDark, onToggleDark }: LayoutProps) {
    const { user, logout } = useAuth();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const toggleSidebar = () => {
        setSidebarOpen(!sidebarOpen);
    };

    // If user is not logged in, show simple layout
    if (!user) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
                <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    {children}
                </main>
            </div>
        );
    }

    // Use new navbar if feature flag is enabled
    if (useNewNavbar) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
                <Navbar
                    toggleSidebar={toggleSidebar}
                    isSidebarOpen={sidebarOpen}
                />
                <main className="pt-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    {children}
                </main>
            </div>
        );
    }

    // Old navbar (temporary, will be removed)
    return (
        <div className="min-h-screen bg-gray-50">
            <nav className="bg-white shadow-sm border-b border-gray-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16">
                        <div className="flex items-center">
                            <div className="flex-shrink-0 flex items-center">
                                <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                                    <span className="text-white font-bold text-xl">A</span>
                                </div>
                                <span className="ml-3 text-xl font-bold text-gray-900">Attendance System</span>
                            </div>
                        </div>

                        <div className="hidden sm:flex sm:items-center sm:space-x-4">
                            {user && (
                                <>
                                    <div className="flex items-center space-x-2 text-gray-700">
                                        <User className="w-5 h-5" />
                                        <span className="font-medium">{user.name}</span>
                                        <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                                            {user.role}
                                        </span>
                                    </div>
                                    <button
                                        onClick={logout}
                                        className="flex items-center space-x-2 px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
                                    >
                                        <LogOut className="w-4 h-4" />
                                        <span>Logout</span>
                                    </button>
                                </>
                            )}
                        </div>

                        <div className="sm:hidden flex items-center">
                            <button
                                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                                className="text-gray-700 hover:text-gray-900"
                            >
                                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                            </button>
                        </div>
                    </div>
                </div>

                {mobileMenuOpen && (
                    <div className="sm:hidden border-t border-gray-200">
                        <div className="px-4 py-3 space-y-3">
                            {user && (
                                <>
                                    <div className="flex items-center space-x-2 text-gray-700 pb-3">
                                        <User className="w-5 h-5" />
                                        <span className="font-medium">{user.name}</span>
                                        <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                                            {user.role}
                                        </span>
                                    </div>
                                    <button
                                        onClick={logout}
                                        className="w-full flex items-center justify-center space-x-2 px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700"
                                    >
                                        <LogOut className="w-4 h-4" />
                                        <span>Logout</span>
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </nav>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {children}
            </main>
        </div>
    );
}