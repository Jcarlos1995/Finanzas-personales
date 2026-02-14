import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../lib/api';
import Layout from '../components/Layout';
import { useCurrency } from '../context/CurrencyContext';
import { useTheme } from '../context/ThemeContext';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { X, AlertCircle, Bell } from 'lucide-react';

const CHART_COLORS = ['#dc2626', '#ea580c', '#ca8a04', '#65a30d', '#059669', '#0891b2', '#7c3aed', '#c026d3', '#e11d48', '#94a3b8'];

const DAYS_AHEAD = 7;

const defaultSummary = {
    historicalBalance: 0,
    currentBalance: 0,
    month: { income: 0, expense: 0 }
};

const Dashboard = () => {
    const { formatMoney } = useCurrency();
    const { theme } = useTheme();
    const location = useLocation();
    const isDark = theme === 'dark';
    const [summary, setSummary] = useState(defaultSummary);
    const [transactions, setTransactions] = useState([]);
    const [fixedExpenses, setFixedExpenses] = useState([]);
    // No persistir: así la alerta vuelve a mostrarse al recargar, abrir otra pestaña o otro navegador
    const [dismissedAlerts, setDismissedAlerts] = useState(() => new Set());
    const [notificationsOpen, setNotificationsOpen] = useState(false);

    const fetchData = useCallback(async () => {
        try {
            const [summaryRes, transactionsRes, fixedRes] = await Promise.all([
                api.get('/summary'),
                api.get('/transactions'),
                api.get('/fixed-expenses').catch(() => ({ data: [] }))
            ]);
            const summaryData = summaryRes.data;
            if (summaryData && typeof summaryData === 'object') {
                setSummary({
                    historicalBalance: Number(summaryData.historicalBalance) || 0,
                    currentBalance: Number(summaryData.currentBalance) ?? summaryData.historicalBalance ?? 0,
                    month: {
                        income: Number(summaryData.month?.income) || 0,
                        expense: Number(summaryData.month?.expense) || 0
                    }
                });
            }
            const list = transactionsRes.data;
            const arr = Array.isArray(list) ? list : (list?.data && Array.isArray(list.data) ? list.data : []);
            setTransactions(arr);
            const feList = Array.isArray(fixedRes?.data) ? fixedRes.data : [];
            setFixedExpenses(feList);
        } catch (error) {
            console.error("Error fetching data", error);
            setSummary(defaultSummary);
            setTransactions([]);
            setFixedExpenses([]);
        }
    }, []);

    useEffect(() => {
        if (location.pathname === '/') {
            fetchData();
        }
    }, [location.pathname, fetchData]);

    // Si el navegador restaura la página desde bfcache (p. ej. volver atrás), resetear alertas para volver a verlas
    useEffect(() => {
        const handlePageShow = (e) => {
            if (e.persisted) setDismissedAlerts(new Set());
        };
        window.addEventListener('pageshow', handlePageShow);
        return () => window.removeEventListener('pageshow', handlePageShow);
    }, []);

    const upcomingPayments = useMemo(() => {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const inDays = (d) => {
            const t = new Date(d);
            t.setHours(0, 0, 0, 0);
            const diff = (t - today) / (1000 * 60 * 60 * 24);
            return Math.round(diff);
        };
        return fixedExpenses
            .filter((e) => e.isActive !== false)
            .map((exp) => {
                const dueDay = Math.min(exp.dueDay || 1, 28);
                let nextDate = new Date(now.getFullYear(), now.getMonth(), dueDay);
                if (nextDate < today) nextDate = new Date(now.getFullYear(), now.getMonth() + 1, dueDay);
                const daysUntil = inDays(nextDate);
                const amount = exp.frequency === 'yearly' ? exp.amount / 12 : exp.amount;
                return { ...exp, nextDate, daysUntil, amount };
            })
            .filter((e) => e.daysUntil >= 0 && e.daysUntil <= DAYS_AHEAD);
    }, [fixedExpenses]);

    // Filtramos por _id del gasto fijo; al ser estado en memoria, en otra pestaña/ventana se verán de nuevo
    const visibleAlerts = useMemo(
        () => upcomingPayments.filter((a) => !dismissedAlerts.has(a._id)),
        [upcomingPayments, dismissedAlerts]
    );

    const dismissAlert = (id) => {
        setDismissedAlerts((prev) => new Set(prev).add(id));
    };

    const recentTransactions = useMemo(() => transactions.slice(0, 5), [transactions]);

    const expenseByCategory = useMemo(() => {
        const now = new Date();
        const thisMonth = now.getMonth();
        const thisYear = now.getFullYear();
        const expenses = transactions.filter(
            (t) => t.type === 'expense' && new Date(t.date).getMonth() === thisMonth && new Date(t.date).getFullYear() === thisYear
        );
        const byCategory = {};
        expenses.forEach((t) => {
            byCategory[t.category] = (byCategory[t.category] || 0) + t.amount;
        });
        return Object.entries(byCategory).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
    }, [transactions]);

    return (
        <Layout>
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">Panel de Control</h1>
                <div className="relative">
                    <button
                        type="button"
                        onClick={() => setNotificationsOpen((open) => !open)}
                        className="relative flex items-center justify-center w-10 h-10 rounded-lg bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-zinc-700 transition"
                        title={notificationsOpen ? 'Ocultar notificaciones' : 'Ver notificaciones'}
                    >
                        <Bell size={22} />
                        {visibleAlerts.length > 0 && (
                            <span className="absolute -top-0.5 -right-0.5 min-w-[1.25rem] h-5 px-1 flex items-center justify-center rounded-full bg-amber-500 text-white text-xs font-semibold">
                                {visibleAlerts.length}
                            </span>
                        )}
                    </button>
                    {notificationsOpen && (
                        <>
                            <div
                                className="fixed inset-0 z-40"
                                aria-hidden
                                onClick={() => setNotificationsOpen(false)}
                            />
                            <div className="absolute right-0 top-full mt-2 z-50 w-full min-w-[320px] max-w-[calc(100vw-2rem)] sm:min-w-[380px] max-h-[70vh] overflow-y-auto rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-xl">
                                <div className="p-3 border-b border-gray-100 dark:border-zinc-800 flex items-center justify-between sticky top-0 bg-white dark:bg-zinc-900">
                                    <span className="font-semibold text-gray-900 dark:text-white">Notificaciones</span>
                                    <button
                                        type="button"
                                        onClick={() => setNotificationsOpen(false)}
                                        className="p-1 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-zinc-800"
                                        title="Cerrar"
                                    >
                                        <X size={18} />
                                    </button>
                                </div>
                                <div className="p-3 space-y-2">
                                    {visibleAlerts.length === 0 ? (
                                        <p className="text-sm text-gray-500 dark:text-gray-400 py-4 text-center">
                                            No hay pagos próximos en los próximos 7 días.
                                        </p>
                                    ) : (
                                        visibleAlerts.map((alert) => (
                                            <div
                                                key={alert._id}
                                                className="flex items-center justify-between gap-3 py-3 px-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50"
                                            >
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <AlertCircle className="flex-shrink-0 text-amber-600 dark:text-amber-400" size={20} />
                                                    <div className="min-w-0">
                                                        <p className="font-medium text-amber-900 dark:text-amber-100 text-sm">
                                                            Próximo pago: {alert.name}
                                                        </p>
                                                        <p className="text-xs text-amber-700 dark:text-amber-300">
                                                            {alert.nextDate.toLocaleDateString('es', { day: 'numeric', month: 'short' })}
                                                            {alert.daysUntil === 0 ? ' (hoy)' : alert.daysUntil === 1 ? ' (mañana)' : ` (en ${alert.daysUntil} días)`}
                                                            {' · '}
                                                            {formatMoney(alert.amount)}
                                                        </p>
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => dismissAlert(alert._id)}
                                                    className="flex-shrink-0 p-1.5 rounded-lg text-amber-600 dark:text-amber-400 hover:bg-amber-200/50 dark:hover:bg-amber-800/30 transition"
                                                    title="Cerrar (volverás a verla al recargar o en otra pestaña)"
                                                >
                                                    <X size={16} />
                                                </button>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                {/* Balance Historico */}
                <div className="bg-white dark:bg-zinc-900 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-800">
                    <h2 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Balance Histórico</h2>
                    <p className={`text-2xl font-bold mt-2 ${summary.historicalBalance >= 0 ? 'text-green-600 dark:text-green-500' : 'text-red-600 dark:text-red-500'}`}>
                        {formatMoney(summary.historicalBalance)}
                    </p>
                </div>

                {/* Balance Actual */}
                <div className="bg-white dark:bg-zinc-900 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-800">
                    <h2 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Balance Actual</h2>
                    <p className={`text-2xl font-bold mt-2 ${summary.currentBalance >= 0 ? 'text-blue-600 dark:text-blue-500' : 'text-red-600 dark:text-red-500'}`}>
                        {formatMoney(summary.currentBalance)}
                    </p>
                </div>

                {/* Resumen Mes */}
                <div className="bg-white dark:bg-zinc-900 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-800">
                    <h2 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Este Mes</h2>
                    <div className="flex justify-between mt-2">
                        <span className="text-green-500 dark:text-green-400 font-semibold">Ing: {formatMoney(summary.month.income)}</span>
                        <span className="text-red-600 dark:text-red-500 font-semibold">Gas: {formatMoney(summary.month.expense)}</span>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white dark:bg-zinc-900 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-800">
                    <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Gastos por categoría (este mes)</h2>
                    {expenseByCategory.length === 0 ? (
                        <div className="h-64 flex items-center justify-center">
                            <p className="text-gray-400 dark:text-gray-500 text-sm">No hay gastos este mes para mostrar.</p>
                        </div>
                    ) : (
                        <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={expenseByCategory}
                                        dataKey="value"
                                        nameKey="name"
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={80}
                                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                        labelLine={false}
                                    >
                                        {expenseByCategory.map((_, i) => (
                                            <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip
                                        formatter={(value) => formatMoney(value)}
                                        contentStyle={{
                                            backgroundColor: isDark ? '#27272a' : '#fff',
                                            border: isDark ? '1px solid #3f3f46' : '1px solid #e5e7eb',
                                            borderRadius: '8px',
                                            padding: '8px 12px'
                                        }}
                                        labelStyle={{ color: isDark ? '#e4e4e7' : '#374151' }}
                                    />
                                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </div>

                <div className="bg-white dark:bg-zinc-900 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-800">
                    <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Movimientos Recientes</h2>
                    <div className="space-y-3">
                        {recentTransactions.length === 0 ? (
                            <p className="text-gray-400 dark:text-gray-500 text-sm">No hay movimientos recientes.</p>
                        ) : (
                            recentTransactions.map(t => (
                                <div key={t._id} className="flex justify-between items-center py-2 border-b border-gray-50 dark:border-zinc-800 last:border-0">
                                    <div>
                                        <p className="font-medium text-gray-800 dark:text-gray-200">{t.category}</p>
                                        <p className="text-xs text-gray-400 dark:text-gray-500 text-gray-500">{new Date(t.date).toLocaleDateString()} - {t.description || 'Sin descripción'}</p>
                                    </div>
                                    <span className={`font-semibold ${t.type === 'income' ? 'text-green-600 dark:text-green-500' : 'text-red-600 dark:text-red-500'}`}>
                                        {t.type === 'income' ? '+' : '-'}{formatMoney(t.amount)}
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

        </Layout>
    );
};

export default Dashboard;
