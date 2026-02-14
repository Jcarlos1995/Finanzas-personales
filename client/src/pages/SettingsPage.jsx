import React from 'react';
import Layout from '../components/Layout';
import { useTheme } from '../context/ThemeContext';
import { useCurrency } from '../context/CurrencyContext';

const CURRENCY_OPTIONS = [
    { value: 'PEN', label: 'PEN (S/)' },
    { value: 'USD', label: 'USD ($)' },
    { value: 'EUR', label: 'EUR (€)' },
];

const SettingsPage = () => {
    const { theme, toggleTheme } = useTheme();
    const { currency, setCurrency } = useCurrency();

    return (
        <Layout>
            <div className="flex flex-col gap-6">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100">Configuración</h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm sm:text-base">Administra tu cuenta y preferencias.</p>
                </div>

                <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-sm border border-gray-200 dark:border-zinc-800 overflow-hidden">
                    <div className="p-6 border-b border-gray-100 dark:border-zinc-800">
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Preferencias Generales</h2>
                    </div>
                    <div className="p-6 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                            <div className="min-w-0">
                                <p className="font-medium text-gray-900 dark:text-gray-100">Moneda</p>
                                <p className="text-sm text-gray-500 dark:text-gray-400">Selecciona tu moneda preferida</p>
                            </div>
                            <select
                                value={currency}
                                onChange={(e) => setCurrency(e.target.value)}
                                className="border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-gray-900 dark:text-gray-100 rounded-md px-3 py-1.5 text-sm focus:ring-2 focus:ring-black dark:focus:ring-white outline-none"
                            >
                                {CURRENCY_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                                ))}
                            </select>
                        </div>
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                            <div className="min-w-0">
                                <p className="font-medium text-gray-900 dark:text-gray-100">Tema</p>
                                <p className="text-sm text-gray-500 dark:text-gray-400">Modo oscuro o claro</p>
                            </div>
                            <button
                                type="button"
                                onClick={toggleTheme}
                                role="switch"
                                aria-checked={theme === 'dark'}
                                className={`${theme === 'dark' ? 'bg-gray-900 dark:bg-white' : 'bg-gray-200 dark:bg-zinc-700'} relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-400 dark:focus:ring-zinc-500`}
                            >
                                <span
                                    className={`${theme === 'dark' ? 'translate-x-5' : 'translate-x-0.5'} pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white dark:bg-zinc-900 shadow ring-0 transition duration-200 ease-in-out`}
                                />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </Layout>
    );
};

export default SettingsPage;
