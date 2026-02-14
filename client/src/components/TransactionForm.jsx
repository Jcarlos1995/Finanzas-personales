import React, { useState } from 'react';
import api from '../lib/api';

const getInitialForm = () => ({
    type: 'expense',
    amount: '',
    category: '',
    description: '',
    date: new Date().toISOString().split('T')[0]
});

const TransactionForm = ({ onSuccess, onCancel }) => {
    const [formData, setFormData] = useState(() => getInitialForm());
    const [saving, setSaving] = useState(false);

    const resetForm = () => setFormData(getInitialForm());

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (saving) return;
        const amount = Number(formData.amount);
        if (!Number.isFinite(amount) || amount <= 0) {
            alert("Ingresa un monto válido mayor a 0.");
            return;
        }
        const category = formData.category?.trim?.() || (formData.type === 'income' ? 'Otros Ingresos' : 'Otros Gastos');
        if (!category) {
            alert("Selecciona una categoría.");
            return;
        }
        const payload = {
            type: formData.type === 'income' ? 'income' : 'expense',
            amount,
            category,
            date: formData.date || new Date().toISOString().split('T')[0],
            description: formData.description ? String(formData.description).trim() : ''
        };
        setSaving(true);
        try {
            const res = await api.post('/transactions', payload);
            if (res.status === 201 || res.data) {
                setFormData(getInitialForm());
                onSuccess?.();
            }
        } catch (error) {
            const msg = error.response?.data?.message || error.message || "Error al guardar. ¿Está el servidor encendido?";
            console.error("Error adding transaction", error);
            alert(msg);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4 text-gray-800 dark:text-white">Nueva Transacción</h2>
            <form onSubmit={handleSubmit} className="space-y-4">

                {/* Type Selection */}
                <div className="flex gap-4">
                    <label className={`flex-1 cursor-pointer py-2 text-center rounded-md border transition ${formData.type === 'income' ? 'bg-green-100 dark:bg-green-900/30 border-green-500 dark:border-green-600 text-green-700 dark:text-green-300' : 'border-gray-200 dark:border-zinc-600 text-gray-600 dark:text-gray-400'}`}>
                        <input
                            type="radio"
                            name="type"
                            value="income"
                            checked={formData.type === 'income'}
                            onChange={handleChange}
                            className="hidden"
                        />
                        Ingreso
                    </label>
                    <label className={`flex-1 cursor-pointer py-2 text-center rounded-md border transition ${formData.type === 'expense' ? 'bg-red-100 dark:bg-red-900/30 border-red-500 dark:border-red-600 text-red-700 dark:text-red-500' : 'border-gray-200 dark:border-zinc-600 text-gray-600 dark:text-gray-400'}`}>
                        <input
                            type="radio"
                            name="type"
                            value="expense"
                            checked={formData.type === 'expense'}
                            onChange={handleChange}
                            className="hidden"
                        />
                        Gasto
                    </label>
                </div>

                {/* Amount */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Monto</label>
                    <input
                        type="number"
                        name="amount"
                        value={formData.amount}
                        onChange={handleChange}
                        required
                        min="0.01"
                        step="0.01"
                        className="w-full p-2 border border-gray-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 text-gray-900 dark:text-white rounded-md focus:ring-2 focus:ring-black dark:focus:ring-white outline-none transition"
                        placeholder="0.00"
                    />
                </div>

                {/* Category */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Categoría</label>
                    <select
                        name="category"
                        value={formData.category}
                        onChange={handleChange}
                        required
                        className="w-full p-2 border border-gray-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 text-gray-900 dark:text-white rounded-md focus:ring-2 focus:ring-black dark:focus:ring-white outline-none"
                    >
                        <option value="">Selecciona una categoría</option>
                        {formData.type === 'income' ? (
                            <>
                                <option value="Salario">Salario</option>
                                <option value="Negocio">Negocio</option>
                                <option value="Inversiones">Inversiones</option>
                                <option value="Otros Ingresos">Otros Ingresos</option>
                            </>
                        ) : (
                            <>
                                <option value="Comida">Comida</option>
                                <option value="Transporte">Transporte</option>
                                <option value="Vivienda">Vivienda</option>
                                <option value="Ocio">Ocio</option>
                                <option value="Servicios">Servicios</option>
                                <option value="Salud">Salud</option>
                                <option value="Otros Gastos">Otros Gastos</option>
                            </>
                        )}
                    </select>
                </div>

                {/* Date */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Fecha</label>
                    <input
                        type="date"
                        name="date"
                        value={formData.date}
                        onChange={handleChange}
                        required
                        className="w-full p-2 border border-gray-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 text-gray-900 dark:text-white rounded-md outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
                    />
                </div>

                {/* Description */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descripción (Opcional)</label>
                    <input
                        type="text"
                        name="description"
                        value={formData.description}
                        onChange={handleChange}
                        className="w-full p-2 border border-gray-300 dark:border-zinc-600 bg-white dark:bg-zinc-800 text-gray-900 dark:text-white rounded-md outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
                        placeholder="Detalle..."
                    />
                </div>

                {/* Buttons */}
                <div className="flex gap-3 pt-4">
                    {onCancel != null ? (
                        <button
                            type="button"
                            onClick={onCancel}
                            className="flex-1 py-2 px-4 border border-gray-300 dark:border-zinc-600 rounded-md text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-800 transition"
                        >
                            Cancelar
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={resetForm}
                            className="flex-1 py-2 px-4 border border-gray-300 dark:border-zinc-600 rounded-md text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-zinc-800 transition"
                        >
                            Limpiar
                        </button>
                    )}
                    <button
                        type="submit"
                        disabled={saving}
                        className="flex-1 py-2 px-4 bg-gray-900 dark:bg-white text-white dark:text-zinc-900 rounded-md hover:bg-gray-800 dark:hover:bg-gray-200 transition font-medium disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        {saving ? 'Guardando…' : 'Guardar'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default TransactionForm;
