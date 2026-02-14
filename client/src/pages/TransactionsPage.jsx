import React, { useEffect, useState, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../lib/api';
import Layout from '../components/Layout';
import { useCurrency } from '../context/CurrencyContext';
import { Search, ArrowUpRight, ArrowDownLeft, Trash2 } from 'lucide-react';

const TransactionsPage = () => {
    const { formatMoney } = useCurrency();
    const location = useLocation();
    const [transactions, setTransactions] = useState([]);
    const [filter, setFilter] = useState('all');
    const [search, setSearch] = useState('');

    const fetchTransactions = useCallback(async () => {
        try {
            const res = await api.get('/transactions');
            const data = res.data;
            const list = Array.isArray(data) ? data : (data?.data && Array.isArray(data.data) ? data.data : []);
            setTransactions(list);
        } catch (error) {
            console.error("Error fetching transactions", error);
            setTransactions([]);
        }
    }, []);

    // Al entrar a esta página, cargar siempre el historial actualizado
    useEffect(() => {
        if (location.pathname === '/transactions') {
            fetchTransactions();
        }
    }, [location.pathname, fetchTransactions]);

    // Si el usuario vuelve a la pestaña (ej. después de registrar en otra), refrescar
    useEffect(() => {
        const onFocus = () => fetchTransactions();
        window.addEventListener('focus', onFocus);
        return () => window.removeEventListener('focus', onFocus);
    }, [fetchTransactions]);

    const handleDelete = async (id) => {
        if (!window.confirm("¿Seguro que quieres eliminar? Esta acción no se puede deshacer.")) return;
        try {
            await api.delete(`/transactions/${id}`);
            fetchTransactions();
        } catch (error) {
            console.error("Error deleting", error);
        }
    };

    const filteredTransactions = transactions.filter(t => {
        const matchesFilter = filter === 'all' || t.type === filter;
        const matchesSearch = t.category.toLowerCase().includes(search.toLowerCase()) ||
            (t.description && t.description.toLowerCase().includes(search.toLowerCase()));
        return matchesFilter && matchesSearch;
    });

    return (
        <Layout>
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 sm:mb-8 gap-4">
                <div className="min-w-0">
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white truncate">Historial de Transacciones</h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm sm:text-base">Gestiona todos tus ingresos y gastos.</p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto min-w-0">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input
                            type="text"
                            placeholder="Buscar..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-10 pr-4 py-2 border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-black dark:focus:ring-white focus:border-transparent outline-none w-full"
                        />
                    </div>

                    <div className="flex bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg p-1">
                        <button
                            onClick={() => setFilter('all')}
                            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${filter === 'all' ? 'bg-gray-100 dark:bg-zinc-800 text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
                        >
                            Todos
                        </button>
                        <button
                            onClick={() => setFilter('income')}
                            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${filter === 'income' ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
                        >
                            Ingresos
                        </button>
                        <button
                            onClick={() => setFilter('expense')}
                            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${filter === 'expense' ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-500' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
                        >
                            Gastos
                        </button>
                    </div>
                </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-sm border border-gray-200 dark:border-zinc-800 overflow-hidden">
                <div className="overflow-x-auto -mx-4 sm:mx-0">
                    <table className="w-full text-left min-w-[600px]">
                        <thead className="bg-gray-50 dark:bg-zinc-800/50 border-b border-gray-100 dark:border-zinc-800">
                            <tr>
                                <th className="py-3 px-3 sm:py-4 sm:px-6 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Categoría</th>
                                <th className="py-3 px-3 sm:py-4 sm:px-6 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Fecha</th>
                                <th className="py-3 px-3 sm:py-4 sm:px-6 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider hidden sm:table-cell">Descripción</th>
                                <th className="py-3 px-3 sm:py-4 sm:px-6 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-right">Monto</th>
                                <th className="py-3 px-3 sm:py-4 sm:px-6 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-center w-14">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">
                            {filteredTransactions.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="py-8 text-center text-gray-500 dark:text-gray-400 text-sm">No se encontraron transacciones.</td>
                                </tr>
                            ) : (
                                filteredTransactions.map((t) => (
                                    <tr key={t._id} className="hover:bg-gray-50/50 dark:hover:bg-zinc-800/50 transition-colors">
                                        <td className="py-3 px-3 sm:py-4 sm:px-6">
                                            <div className="flex items-center gap-2 sm:gap-3">
                                                <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center flex-shrink-0 ${t.type === 'income' ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400' : 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-500'}`}>
                                                    {t.type === 'income' ? <ArrowUpRight size={14} className="sm:w-4 sm:h-4" /> : <ArrowDownLeft size={14} className="sm:w-4 sm:h-4" />}
                                                </div>
                                                <span className="font-medium text-gray-900 dark:text-gray-100 text-sm sm:text-base truncate">{t.category}</span>
                                            </div>
                                        </td>
                                        <td className="py-3 px-3 sm:py-4 sm:px-6 text-xs sm:text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">
                                            {new Date(t.date).toLocaleDateString()}
                                        </td>
                                        <td className="py-3 px-3 sm:py-4 sm:px-6 text-sm text-gray-500 dark:text-gray-400 max-w-[120px] sm:max-w-xs truncate hidden sm:table-cell">
                                            {t.description || '-'}
                                        </td>
                                        <td className={`py-3 px-3 sm:py-4 sm:px-6 text-right font-semibold text-sm sm:text-base whitespace-nowrap ${t.type === 'income' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-500'}`}>
                                            {t.type === 'income' ? '+' : '-'}{formatMoney(t.amount)}
                                        </td>
                                        <td className="py-3 px-3 sm:py-4 sm:px-6 text-center">
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(t._id)}
                                                className="p-2 text-gray-400 hover:text-red-500 dark:hover:text-red-500 transition-colors rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 touch-manipulation"
                                                title="Eliminar"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </Layout>
    );
};

export default TransactionsPage;
