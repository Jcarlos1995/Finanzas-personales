import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../lib/api';
import TransactionForm from '../components/TransactionForm';
import Layout from '../components/Layout';
import { useCurrency } from '../context/CurrencyContext';
import { useTheme } from '../context/ThemeContext';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { Plus, X, AlertCircle } from 'lucide-react';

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
    const [dismissedAlerts, setDismissedAlerts] = useState(new Set());
    const [isModalOpen, setIsModalOpen] = useState(false);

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

    const handleSuccess = () => {
        setIsModalOpen(false);
        fetchData();
    };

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
            {visibleAlerts.length > 0 && (
                <div className="mb-6 space-y-2">
                    {visibleAlerts.map((alert) => (
                        <div
                            key={alert._id}
                            className="flex items-center justify-between gap-3 sm:gap-4 py-3 px-3 sm:px-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50"
                        >
                            <div className="flex items-center gap-3 min-w-0">
                                <AlertCircle className="flex-shrink-0 text-amber-600 dark:text-amber-400" size={20} />
                                <div className="min-w-0">
                                    <p className="font-medium text-amber-900 dark:text-amber-100">
                                        Próximo pago: {alert.name}
                                    </p>
                                    <p className="text-sm text-amber-700 dark:text-amber-300">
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
                                title="Cerrar (se ocultará hasta actualizar la página)"
                            >
                                <X size={18} />
                            </button>
                        </div>
                    ))}
                </div>
            )}
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">Panel de Control</h1>
                <button
                    type="button"
                    onClick={() => setIsModalOpen(true)}
                    className="flex items-center justify-center gap-2 bg-gray-900 dark:bg-zinc-800 text-white px-4 py-2.5 rounded-lg hover:bg-gray-800 dark:hover:bg-zinc-700 transition shadow-lg w-full sm:w-auto"
                >
                    <Plus size={20} />
                    Nuevo Movimiento
                </button>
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

            {/* Modal Overlay */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4 z-50 backdrop-blur-sm">
                    <div className="w-full sm:max-w-md sm:my-4 max-h-[90vh] overflow-y-auto bg-white dark:bg-zinc-900 rounded-t-xl sm:rounded-xl shadow-xl">
                        <TransactionForm onSuccess={handleSuccess} onCancel={() => setIsModalOpen(false)} />
                    </div>
                </div>
            )}
        </Layout>
    );
};

export default Dashboard;
