import React, { useEffect, useState, useMemo, useRef } from 'react';
import Layout from '../components/Layout';
import api from '../lib/api';
import { useCurrency } from '../context/CurrencyContext';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { FileDown, FileText, Printer, Loader2 } from 'lucide-react';

const MONTHS = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const ReportsPage = () => {
    const { formatMoney } = useCurrency();
    const reportRef = useRef(null);
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const now = new Date();
    const [selectedYear, setSelectedYear] = useState(now.getFullYear());
    const [selectedMonth, setSelectedMonth] = useState(now.getMonth());

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const res = await api.get('/transactions');
            const data = res.data;
            const list = Array.isArray(data) ? data : (data?.data && Array.isArray(data.data) ? data.data : []);
            setTransactions(list);
        } catch (err) {
            console.error('Error fetching transactions', err);
            setTransactions([]);
        } finally {
            setLoading(false);
        }
    };

    const filtered = useMemo(() => {
        return transactions.filter((t) => {
            const d = new Date(t.date);
            return d.getFullYear() === selectedYear && d.getMonth() === selectedMonth;
        });
    }, [transactions, selectedYear, selectedMonth]);

    const summary = useMemo(() => {
        const income = filtered.filter((t) => t.type === 'income').reduce((a, t) => a + t.amount, 0);
        const expense = filtered.filter((t) => t.type === 'expense').reduce((a, t) => a + t.amount, 0);
        return { income, expense, balance: income - expense };
    }, [filtered]);

    const periodLabel = `${MONTHS[selectedMonth]} ${selectedYear}`;

    const downloadPDF = () => {
        const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        doc.setFontSize(18);
        doc.text('Reporte de movimientos', 14, 20);
        doc.setFontSize(11);
        doc.text(periodLabel, 14, 28);
        doc.setFontSize(10);
        doc.text(`Ingresos: ${formatMoney(summary.income)}  |  Gastos: ${formatMoney(summary.expense)}  |  Balance: ${formatMoney(summary.balance)}`, 14, 36);

        const tableData = filtered.map((t) => [
            new Date(t.date).toLocaleDateString('es'),
            t.type === 'income' ? 'Ingreso' : 'Gasto',
            t.category,
            (t.type === 'income' ? '+' : '-') + formatMoney(t.amount),
            (t.description || '-').slice(0, 40)
        ]);

        doc.autoTable({
            startY: 42,
            head: [['Fecha', 'Tipo', 'Categoría', 'Monto', 'Descripción']],
            body: tableData,
            theme: 'grid',
            headStyles: { fillColor: [41, 41, 41], fontSize: 9 },
            bodyStyles: { fontSize: 8 },
            columnStyles: { 4: { cellWidth: 50 } }
        });

        doc.save(`reporte-${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}.pdf`);
    };

    const downloadCSV = () => {
        const headers = ['Fecha', 'Tipo', 'Categoría', 'Monto', 'Descripción'];
        const rows = filtered.map((t) => [
            new Date(t.date).toLocaleDateString('es'),
            t.type === 'income' ? 'Ingreso' : 'Gasto',
            t.category,
            (t.type === 'income' ? '' : '-') + String(t.amount),
            (t.description || '').replace(/"/g, '""')
        ]);
        const csvContent = [
            headers.join(','),
            ...rows.map((r) => r.map((c) => `"${c}"`).join(','))
        ].join('\n');
        const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `reporte-${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const handlePrint = () => {
        const content = reportRef.current;
        if (!content) return;
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Reporte ${periodLabel} - MyFinance</title>
                <style>
                    body { font-family: system-ui, sans-serif; padding: 20px; color: #111; }
                    h1 { font-size: 1.5rem; margin-bottom: 4px; }
                    .meta { color: #666; margin-bottom: 16px; }
                    .summary { display: flex; gap: 24px; margin-bottom: 24px; flex-wrap: wrap; }
                    .summary span { font-weight: 600; }
                    table { width: 100%; border-collapse: collapse; font-size: 14px; }
                    th, td { border: 1px solid #ddd; padding: 8px 12px; text-align: left; }
                    th { background: #f5f5f5; font-weight: 600; }
                    .ingreso { color: #16a34a; }
                    .gasto { color: #dc2626; }
                </style>
            </head>
            <body>
                <h1>Reporte de movimientos</h1>
                <p class="meta">${periodLabel}</p>
                <div class="summary">
                    <span>Ingresos: ${formatMoney(summary.income)}</span>
                    <span>Gastos: ${formatMoney(summary.expense)}</span>
                    <span>Balance: ${formatMoney(summary.balance)}</span>
                </div>
                <table>
                    <thead><tr><th>Fecha</th><th>Tipo</th><th>Categoría</th><th>Monto</th><th>Descripción</th></tr></thead>
                    <tbody>
                        ${filtered.map((t) => `
                            <tr>
                                <td>${new Date(t.date).toLocaleDateString('es')}</td>
                                <td>${t.type === 'income' ? 'Ingreso' : 'Gasto'}</td>
                                <td>${t.category}</td>
                                <td class="${t.type === 'income' ? 'ingreso' : 'gasto'}">${t.type === 'income' ? '+' : '-'}${formatMoney(t.amount)}</td>
                                <td>${(t.description || '-').replace(/</g, '&lt;')}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </body>
            </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => {
            printWindow.print();
            printWindow.close();
        }, 250);
    };

    const years = useMemo(() => {
        const y = new Date().getFullYear();
        return Array.from({ length: 5 }, (_, i) => y - i);
    }, []);

    return (
        <Layout>
            <div className="flex flex-col gap-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">Reportes</h1>
                        <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm sm:text-base">Visualiza, descarga e imprime tus movimientos por periodo.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <select
                            value={selectedMonth}
                            onChange={(e) => setSelectedMonth(Number(e.target.value))}
                            className="border border-gray-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 text-gray-900 dark:text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-black dark:focus:ring-white outline-none"
                        >
                            {MONTHS.map((m, i) => (
                                <option key={i} value={i}>{m}</option>
                            ))}
                        </select>
                        <select
                            value={selectedYear}
                            onChange={(e) => setSelectedYear(Number(e.target.value))}
                            className="border border-gray-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 text-gray-900 dark:text-white rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-black dark:focus:ring-white outline-none"
                        >
                            {years.map((y) => (
                                <option key={y} value={y}>{y}</option>
                            ))}
                        </select>
                    </div>
                </div>

                {loading ? (
                    <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-zinc-800 p-12 flex items-center justify-center gap-2 text-gray-500 dark:text-gray-400">
                        <Loader2 size={24} className="animate-spin" />
                        Cargando movimientos...
                    </div>
                ) : (
                    <>
                        <div className="flex flex-wrap gap-4 no-print">
                            <button
                                type="button"
                                onClick={downloadPDF}
                                className="flex items-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition"
                            >
                                <FileDown size={18} />
                                Descargar PDF
                            </button>
                            <button
                                type="button"
                                onClick={downloadCSV}
                                className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium transition"
                            >
                                <FileText size={18} />
                                Descargar CSV
                            </button>
                            <button
                                type="button"
                                onClick={handlePrint}
                                className="flex items-center gap-2 px-4 py-2.5 bg-gray-700 hover:bg-gray-800 dark:bg-zinc-600 dark:hover:bg-zinc-700 text-white rounded-lg font-medium transition"
                            >
                                <Printer size={18} />
                                Imprimir
                            </button>
                        </div>

                        <div ref={reportRef} className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-zinc-800 overflow-hidden">
                            <div className="p-4 sm:p-6 border-b border-gray-100 dark:border-zinc-800">
                                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Resumen — {periodLabel}</h2>
                                <div className="flex flex-wrap gap-6 mt-3 text-sm">
                                    <span className="text-green-600 dark:text-green-400 font-semibold">Ingresos: {formatMoney(summary.income)}</span>
                                    <span className="text-red-600 dark:text-red-500 font-semibold">Gastos: {formatMoney(summary.expense)}</span>
                                    <span className={`font-semibold ${summary.balance >= 0 ? 'text-blue-600 dark:text-blue-400' : 'text-red-600 dark:text-red-500'}`}>
                                        Balance: {formatMoney(summary.balance)}
                                    </span>
                                </div>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-gray-50 dark:bg-zinc-800/50">
                                        <tr>
                                            <th className="py-3 px-4 font-semibold text-gray-700 dark:text-gray-300">Fecha</th>
                                            <th className="py-3 px-4 font-semibold text-gray-700 dark:text-gray-300">Tipo</th>
                                            <th className="py-3 px-4 font-semibold text-gray-700 dark:text-gray-300">Categoría</th>
                                            <th className="py-3 px-4 font-semibold text-gray-700 dark:text-gray-300 text-right">Monto</th>
                                            <th className="py-3 px-4 font-semibold text-gray-700 dark:text-gray-300">Descripción</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">
                                        {filtered.length === 0 ? (
                                            <tr>
                                                <td colSpan={5} className="py-8 text-center text-gray-500 dark:text-gray-400">
                                                    No hay movimientos en este periodo.
                                                </td>
                                            </tr>
                                        ) : (
                                            filtered.map((t) => (
                                                <tr key={t._id} className="hover:bg-gray-50/50 dark:hover:bg-zinc-800/50">
                                                    <td className="py-3 px-4 text-gray-600 dark:text-gray-400">{new Date(t.date).toLocaleDateString('es')}</td>
                                                    <td className="py-3 px-4">{t.type === 'income' ? 'Ingreso' : 'Gasto'}</td>
                                                    <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">{t.category}</td>
                                                    <td className={`py-3 px-4 text-right font-semibold ${t.type === 'income' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-500'}`}>
                                                        {t.type === 'income' ? '+' : '-'}{formatMoney(t.amount)}
                                                    </td>
                                                    <td className="py-3 px-4 text-gray-600 dark:text-gray-400 max-w-xs truncate">{t.description || '-'}</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </Layout>
    );
};

export default ReportsPage;
