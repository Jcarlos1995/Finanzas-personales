import React, { useEffect, useState } from 'react';
import api from '../lib/api';
import Layout from '../components/Layout';
import { useCurrency } from '../context/CurrencyContext';
import { Plus, Pencil, Trash2, X, Check, Circle } from 'lucide-react';

const DEFAULT_CATEGORIES = [
    'Alquiler', 'Servicios (luz/agua/gas)', 'Internet', 'Teléfono', 'Streaming', 'Gimnasio', 'Seguro', 'Otros'
];

const EmptyForm = { name: '', amount: '', category: 'Alquiler', frequency: 'monthly', dueDay: 1, notes: '' };

const FixedExpensesPage = () => {
    const { formatMoney } = useCurrency();
    const [expenses, setExpenses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(EmptyForm);

    useEffect(() => {
        fetchExpenses();
    }, []);

    const fetchExpenses = async () => {
        try {
            const res = await api.get('/fixed-expenses');
            setExpenses(res.data);
        } catch (err) {
            console.error('Error fetching fixed expenses', err);
        } finally {
            setLoading(false);
        }
    };

    const openCreate = () => {
        setEditingId(null);
        setForm(EmptyForm);
        setModalOpen(true);
    };

    const openEdit = (exp) => {
        setEditingId(exp._id);
        setForm({
            name: exp.name,
            amount: exp.amount,
            category: exp.category,
            frequency: exp.frequency,
            dueDay: exp.dueDay ?? 1,
            notes: exp.notes || ''
        });
        setModalOpen(true);
    };

    const closeModal = () => {
        setModalOpen(false);
        setEditingId(null);
        setForm(EmptyForm);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm(prev => ({
            ...prev,
            [name]: name === 'amount' ? (value === '' ? '' : Number(value)) : name === 'dueDay' ? Number(value) || 1 : value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const payload = {
            name: form.name.trim(),
            amount: Number(form.amount) || 0,
            category: form.category.trim() || 'Otros',
            frequency: form.frequency,
            dueDay: Math.min(28, Math.max(1, Number(form.dueDay) || 1)),
            notes: (form.notes || '').trim()
        };
        try {
            if (editingId) {
                await api.put(`/fixed-expenses/${editingId}`, payload);
            } else {
                await api.post('/fixed-expenses', payload);
            }
            fetchExpenses();
            closeModal();
        } catch (err) {
            console.error('Error saving', err);
            alert(err.response?.data?.message || 'Error al guardar');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('¿Seguro que quieres eliminar? Esta acción no se puede deshacer.')) return;
        try {
            await api.delete(`/fixed-expenses/${id}`);
            fetchExpenses();
        } catch (err) {
            console.error('Error deleting', err);
        }
    };

    const currentMonth = new Date().toISOString().slice(0, 7);

    const handleApply = async (exp) => {
        if (exp.lastAppliedMonth === currentMonth) return;
        try {
            await api.post(`/fixed-expenses/${exp._id}/apply`);
            fetchExpenses();
        } catch (err) {
            alert(err.response?.data?.message || 'No se pudo aplicar. Ya está aplicado este mes.');
            fetchExpenses();
        }
    };

    const activeExpenses = expenses.filter(e => e.isActive !== false);
    const totalMonthly = activeExpenses.reduce((acc, e) => {
        return acc + (e.frequency === 'yearly' ? e.amount / 12 : e.amount);
    }, 0);
    const totalYearly = activeExpenses.reduce((acc, e) => {
        return acc + (e.frequency === 'monthly' ? e.amount * 12 : e.amount);
    }, 0);

    return (
        <Layout>
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6 sm:mb-8">
                <div className="min-w-0">
                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">Gastos Fijos</h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm sm:text-base">Gastos recurrentes: alquiler, servicios, suscripciones.</p>
                </div>
                <button
                    type="button"
                    onClick={openCreate}
                    className="flex items-center justify-center gap-2 bg-gray-900 dark:bg-zinc-800 text-white px-4 py-2.5 rounded-lg hover:bg-gray-800 dark:hover:bg-zinc-700 transition w-full sm:w-auto"
                >
                    <Plus size={20} />
                    Nuevo gasto fijo
                </button>
            </div>

            {/* Resumen */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                <div className="bg-white dark:bg-zinc-900 p-5 rounded-xl border border-gray-200 dark:border-zinc-800">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total mensual</p>
                    <p className="text-2xl font-bold text-red-600 dark:text-red-500 mt-1">{formatMoney(totalMonthly)}</p>
                </div>
                <div className="bg-white dark:bg-zinc-900 p-5 rounded-xl border border-gray-200 dark:border-zinc-800">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total anual</p>
                    <p className="text-2xl font-bold text-blue-600 dark:text-blue-500 mt-1">{formatMoney(totalYearly)}</p>
                </div>
            </div>

            {/* Lista */}
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                Marca el check verde cuando hayas pagado: se registrará como egreso en Transacciones y no podrás volver a marcarlo hasta el mes siguiente.
            </p>
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-zinc-800 overflow-hidden">
                {loading ? (
                    <div className="p-8 text-center text-gray-500 dark:text-gray-400">Cargando...</div>
                ) : activeExpenses.length === 0 ? (
                    <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                        No hay gastos fijos. Agrega uno para llevar el control.
                    </div>
                ) : (
                    <ul className="divide-y divide-gray-100 dark:divide-zinc-800">
                        {activeExpenses.map((exp) => (
                            <li
                                key={exp._id}
                                className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 py-3 px-4 sm:py-4 sm:px-6 hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition"
                            >
                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                    <button
                                        type="button"
                                        onClick={() => handleApply(exp)}
                                        disabled={exp.lastAppliedMonth === currentMonth}
                                        title={exp.lastAppliedMonth === currentMonth ? 'Ya aplicado este mes' : 'Marcar como pagado (añade egreso al historial)'}
                                        className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center border-2 transition ${
                                            exp.lastAppliedMonth === currentMonth
                                                ? 'bg-green-500 dark:bg-green-600 border-green-600 dark:border-green-500 text-white cursor-default'
                                                : 'border-gray-300 dark:border-zinc-600 text-gray-400 hover:border-green-500 hover:bg-green-50 dark:hover:bg-green-900/20 hover:text-green-600 dark:hover:text-green-400 cursor-pointer'
                                        }`}
                                    >
                                        {exp.lastAppliedMonth === currentMonth ? (
                                            <Check size={18} strokeWidth={3} />
                                        ) : (
                                            <Circle size={18} className="opacity-50" />
                                        )}
                                    </button>
                                    <div className="min-w-0">
                                        <p className="font-medium text-gray-900 dark:text-white">{exp.name}</p>
                                        <p className="text-sm text-gray-500 dark:text-gray-400">
                                            {exp.category} · {exp.frequency === 'monthly' ? 'Mensual' : 'Anual'} · Día {exp.dueDay}
                                            {exp.notes ? ` · ${exp.notes}` : ''}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <span className="font-semibold text-red-600 dark:text-red-500">
                                        {exp.frequency === 'monthly' ? formatMoney(exp.amount) : `${formatMoney(exp.amount)}/año`}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => openEdit(exp)}
                                        className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-zinc-300 rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-700"
                                        title="Editar"
                                    >
                                        <Pencil size={18} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(exp._id)}
                                        className="p-2 text-gray-400 hover:text-red-500 dark:hover:text-red-500 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
                                        title="Eliminar"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {/* Modal formulario */}
            {modalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4 z-50 backdrop-blur-sm">
                    <div className="bg-white dark:bg-zinc-900 rounded-t-xl sm:rounded-xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto border border-gray-200 dark:border-zinc-800">
                        <div className="flex items-center justify-between p-4 border-b border-gray-100 dark:border-zinc-800">
                            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                                {editingId ? 'Editar gasto fijo' : 'Nuevo gasto fijo'}
                            </h2>
                            <button
                                type="button"
                                onClick={closeModal}
                                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-white rounded-lg"
                            >
                                <X size={20} />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nombre</label>
                                <input
                                    type="text"
                                    name="name"
                                    value={form.name}
                                    onChange={handleChange}
                                    required
                                    placeholder="Ej. Alquiler"
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-black dark:focus:ring-white outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Monto</label>
                                <input
                                    type="number"
                                    name="amount"
                                    value={form.amount === '' ? '' : form.amount}
                                    onChange={handleChange}
                                    required
                                    min="0"
                                    step="0.01"
                                    placeholder="0.00"
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-black dark:focus:ring-white outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Categoría</label>
                                <select
                                    name="category"
                                    value={form.category}
                                    onChange={handleChange}
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-black dark:focus:ring-white outline-none"
                                >
                                    {DEFAULT_CATEGORIES.map(cat => (
                                        <option key={cat} value={cat}>{cat}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Frecuencia</label>
                                    <select
                                        name="frequency"
                                        value={form.frequency}
                                        onChange={handleChange}
                                        className="w-full px-3 py-2 border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-black dark:focus:ring-white outline-none"
                                    >
                                        <option value="monthly">Mensual</option>
                                        <option value="yearly">Anual</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Día de vencimiento</label>
                                    <input
                                        type="number"
                                        name="dueDay"
                                        value={form.dueDay}
                                        onChange={handleChange}
                                        min={1}
                                        max={28}
                                        className="w-full px-3 py-2 border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-black dark:focus:ring-white outline-none"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notas (opcional)</label>
                                <input
                                    type="text"
                                    name="notes"
                                    value={form.notes}
                                    onChange={handleChange}
                                    placeholder="Ej. Incluye estacionamiento"
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-black dark:focus:ring-white outline-none"
                                />
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="flex-1 py-2 px-4 border border-gray-300 dark:border-zinc-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-zinc-800"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 py-2 px-4 bg-gray-900 dark:bg-zinc-100 text-white dark:text-zinc-900 rounded-lg hover:bg-gray-800 dark:hover:bg-white font-medium"
                                >
                                    {editingId ? 'Guardar cambios' : 'Agregar'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </Layout>
    );
};

export default FixedExpensesPage;
