import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, PenLine, Receipt, Repeat, PieChart, Settings, LogOut, Menu, X } from 'lucide-react';

const Layout = ({ children }) => {
    const location = useLocation();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const navItems = [
        { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
        { icon: PenLine, label: 'Registro', path: '/register' },
        { icon: Receipt, label: 'Transacciones', path: '/transactions' },
        { icon: Repeat, label: 'Gastos Fijos', path: '/fixed-expenses' },
        { icon: PieChart, label: 'Reportes', path: '/reports' },
        { icon: Settings, label: 'Configuración', path: '/settings' },
    ];

    const navLinkClass = (path) => {
        const isActive = location.pathname === path;
        return `flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${isActive
            ? 'bg-gray-900 dark:bg-zinc-800 text-white dark:text-white shadow-md'
            : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-zinc-800/50 hover:text-gray-900 dark:hover:text-white'
            }`;
    };

    return (
        <div className="flex h-screen bg-gray-50 dark:bg-zinc-950 transition-colors duration-300">
            {/* Sidebar desktop */}
            <aside className="w-64 bg-white dark:bg-zinc-900 border-r border-gray-200 dark:border-zinc-800 hidden md:flex flex-col transition-colors duration-300 flex-shrink-0">
                <div className="p-6">
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <span className="w-8 h-8 bg-black dark:bg-white text-white dark:text-black rounded-lg flex items-center justify-center text-lg">M</span>
                        MyFinance
                    </h1>
                </div>
                <nav className="flex-1 px-4 space-y-2 overflow-y-auto">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Link key={item.path} to={item.path} className={navLinkClass(item.path)}>
                                <Icon size={20} />
                                <span className="font-medium">{item.label}</span>
                            </Link>
                        );
                    })}
                </nav>
                <div className="p-4 border-t border-gray-100 dark:border-zinc-800">
                    <button type="button" className="flex items-center gap-3 px-4 py-3 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 rounded-xl w-full transition-colors">
                        <LogOut size={20} />
                        <span className="font-medium">Cerrar Sesión</span>
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
                {/* Mobile Header + menú */}
                <header className="md:hidden bg-white dark:bg-zinc-900 border-b border-gray-200 dark:border-zinc-800 px-4 py-3 flex items-center justify-between sticky top-0 z-20 transition-colors duration-300 safe-area-inset-top">
                    <h1 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white truncate">MyFinance</h1>
                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen((o) => !o)}
                        className="p-2 -mr-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-lg"
                        aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
                    >
                        {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
                    </button>
                </header>

                {/* Overlay menú móvil */}
                {mobileMenuOpen && (
                    <>
                        <div
                            className="fixed inset-0 bg-black/50 z-30 md:hidden"
                            onClick={() => setMobileMenuOpen(false)}
                            aria-hidden="true"
                        />
                        <aside className="fixed top-0 right-0 bottom-0 w-72 max-w-[85vw] bg-white dark:bg-zinc-900 border-l border-gray-200 dark:border-zinc-800 z-40 flex flex-col shadow-xl md:hidden">
                            <div className="p-4 border-b border-gray-100 dark:border-zinc-800 flex items-center justify-between">
                                <span className="font-bold text-gray-900 dark:text-white">Menú</span>
                                <button type="button" onClick={() => setMobileMenuOpen(false)} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-800">
                                    <X size={20} />
                                </button>
                            </div>
                            <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
                                {navItems.map((item) => {
                                    const Icon = item.icon;
                                    return (
                                        <Link
                                            key={item.path}
                                            to={item.path}
                                            onClick={() => setMobileMenuOpen(false)}
                                            className={navLinkClass(item.path)}
                                        >
                                            <Icon size={20} />
                                            <span className="font-medium">{item.label}</span>
                                        </Link>
                                    );
                                })}
                            </nav>
                            <div className="p-4 border-t border-gray-100 dark:border-zinc-800">
                                <button type="button" className="flex items-center gap-3 px-4 py-3 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 rounded-xl w-full">
                                    <LogOut size={20} />
                                    <span className="font-medium">Cerrar Sesión</span>
                                </button>
                            </div>
                        </aside>
                    </>
                )}

                <div className="flex-1 overflow-auto p-4 sm:p-6 md:p-8 max-w-7xl mx-auto w-full">
                    {children}
                </div>
            </main>
        </div>
    );
};

export default Layout;
