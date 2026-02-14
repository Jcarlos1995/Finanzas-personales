import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../lib/api';
import Layout from '../components/Layout';
import TransactionForm from '../components/TransactionForm';
import { useCurrency } from '../context/CurrencyContext';
import { ArrowRight, ArrowUpRight, ArrowDownLeft } from 'lucide-react';

const RegisterPage = () => {
    const { formatMoney } = useCurrency();
    const [recent, setRecent] = useState([]);

    const fetchRecent = async () => {
        try {
            const res = await api.get('/transactions');
            const data = res.data;
            const list = Array.isArray(data) ? data : (data?.data && Array.isArray(data.data) ? data.data : []);
            setRecent(list.slice(0, 10));
        } catch (err) {
            console.error('Error fetching transactions', err);
            setRecent([]);
        }
    };

    useEffect(() => {
        fetchRecent();
    }, []);

    return (
        <Layout>
            <div className="flex flex-col lg:flex-row gap-6 sm:gap-8">
                {/* Formulario de registro */}
                <div className="lg:w-[400px] flex-shrink-0 min-w-0">
                    <div className="mb-4 sm:mb-6">
                        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">Registro de Ingresos y Egresos</h1>
                        <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm sm:text-base">Registra tus ingresos y gastos aquí.</p>
                    </div>
                    <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-zinc-800 overflow-hidden shadow-sm">
                        <TransactionForm onSuccess={fetchRecent} />
                    </div>
                </div>

                {/* Últimos movimientos */}
                <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-4 gap-2">
                        <h2 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white truncate">Últimos movimientos</h2>
                        <Link
                            to="/transactions"
                            className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white flex items-center gap-1"
                        >
                            Ver todo
                            <ArrowRight size={16} />
                        </Link>
                    </div>
                    <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-zinc-800 overflow-hidden">
                        {recent.length === 0 ? (
                            <div className="p-8 text-center text-gray-500 dark:text-gray-400 text-sm">
                                Aún no hay movimientos. Registra tu primer ingreso o gasto con el formulario.
                            </div>
                        ) : (
                            <ul className="divide-y divide-gray-100 dark:divide-zinc-800">
                                {recent.map((t) => (
                                    <li
                                        key={t._id}
                                        className="flex items-center justify-between gap-4 py-3 px-4 hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div
                                                className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${
                                                    t.type === 'income'
                                                        ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400'
                                                        : 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-500'
                                                }`}
                                            >
                                                {t.type === 'income' ? <ArrowUpRight size={18} /> : <ArrowDownLeft size={18} />}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="font-medium text-gray-900 dark:text-white truncate">{t.category}</p>
                                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                                    {new Date(t.date).toLocaleDateString()}
                                                    {t.description ? ` · ${t.description}` : ''}
                                                </p>
                                            </div>
                                        </div>
                                        <span
                                            className={`font-semibold flex-shrink-0 ${
                                                t.type === 'income' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-500'
                                            }`}
                                        >
                                            {t.type === 'income' ? '+' : '-'}
                                            {formatMoney(t.amount)}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            </div>
        </Layout>
    );
};

export default RegisterPage;
