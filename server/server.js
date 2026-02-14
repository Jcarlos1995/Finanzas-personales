require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Database Connection: esperar a MongoDB antes de aceptar peticiones
const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/personal_accounting';

// Models
const Transaction = require('./models/Transaction');
const FixedExpense = require('./models/FixedExpense');

// Routes

// Get all transactions
app.get('/api/transactions', async (req, res) => {
    try {
        const transactions = await Transaction.find().sort({ date: -1 });
        res.json(transactions);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Add new transaction
app.post('/api/transactions', async (req, res) => {
    try {
        const { type, amount, category, date, description } = req.body;
        const numAmount = Number(amount);
        if (!Number.isFinite(numAmount) || numAmount <= 0) {
            return res.status(400).json({ message: 'Monto inválido' });
        }
        const transaction = new Transaction({
            type: type === 'income' ? 'income' : 'expense',
            amount: numAmount,
            category: (category && String(category).trim()) || 'Otros',
            date: date ? new Date(date) : new Date(),
            description: description ? String(description).trim() : undefined
        });
        const newTransaction = await transaction.save();
        res.status(201).json(newTransaction);
    } catch (err) {
        const isDbError = err.name === 'MongoServerSelectionError' || err.message?.includes('buffering timed out');
        const message = isDbError
            ? 'Base de datos no disponible. Asegúrate de tener MongoDB en ejecución (ej: mongod).'
            : (err.message || 'Error al guardar');
        res.status(isDbError ? 503 : 400).json({ message });
    }
});

// Delete transaction
app.delete('/api/transactions/:id', async (req, res) => {
    try {
        await Transaction.findByIdAndDelete(req.params.id);
        res.json({ message: 'Transaction deleted' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ========== Fixed Expenses ==========
app.get('/api/fixed-expenses', async (req, res) => {
    try {
        const expenses = await FixedExpense.find().sort({ name: 1 });
        res.json(expenses);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.post('/api/fixed-expenses', async (req, res) => {
    const { name, amount, category, frequency, dueDay, notes, isActive } = req.body;
    const expense = new FixedExpense({
        name: name || '',
        amount: amount ?? 0,
        category: category || 'Otros',
        frequency: frequency || 'monthly',
        dueDay: dueDay ?? 1,
        notes: notes || '',
        isActive: isActive !== false
    });
    try {
        const saved = await expense.save();
        res.status(201).json(saved);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

app.put('/api/fixed-expenses/:id', async (req, res) => {
    try {
        const updated = await FixedExpense.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );
        if (!updated) return res.status(404).json({ message: 'Gasto fijo no encontrado' });
        res.json(updated);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

app.delete('/api/fixed-expenses/:id', async (req, res) => {
    try {
        const deleted = await FixedExpense.findByIdAndDelete(req.params.id);
        if (!deleted) return res.status(404).json({ message: 'Gasto fijo no encontrado' });
        res.json({ message: 'Gasto fijo eliminado' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Aplicar gasto fijo: crea un egreso en transacciones y marca el mes (no se puede volver a activar hasta el siguiente)
app.post('/api/fixed-expenses/:id/apply', async (req, res) => {
    try {
        const expense = await FixedExpense.findById(req.params.id);
        if (!expense) return res.status(404).json({ message: 'Gasto fijo no encontrado' });
        const now = new Date();
        const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        if (expense.lastAppliedMonth === currentMonth) {
            return res.status(400).json({ message: 'Ya aplicado este mes. Podrás marcarlo de nuevo el próximo mes.' });
        }
        const amount = expense.frequency === 'yearly' ? expense.amount / 12 : expense.amount;
        const dueDay = Math.min(expense.dueDay || 1, 28);
        const txDate = new Date(now.getFullYear(), now.getMonth(), dueDay);
        const transaction = new Transaction({
            type: 'expense',
            amount,
            category: expense.category,
            date: txDate,
            description: `Gasto fijo: ${expense.name}${expense.notes ? ` (${expense.notes})` : ''}`
        });
        await transaction.save();
        expense.lastAppliedMonth = currentMonth;
        await expense.save();
        res.json({ transaction, expense });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get Summary stats
app.get('/api/summary', async (req, res) => {
    try {
        const transactions = await Transaction.find();

        // Historical Balance (all time)
        const historicalBalance = transactions.reduce((acc, curr) => {
            return curr.type === 'income' ? acc + curr.amount : acc - curr.amount;
        }, 0);

        // Current Month calculations
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        const currentMonthTransactions = transactions.filter(t => {
            const d = new Date(t.date);
            return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
        });

        const income = currentMonthTransactions
            .filter(t => t.type === 'income')
            .reduce((acc, curr) => acc + curr.amount, 0);

        const expense = currentMonthTransactions
            .filter(t => t.type === 'expense')
            .reduce((acc, curr) => acc + curr.amount, 0);

        // Note: "Balance Actual" implies current available money. 
        // Usually this is the same as Historical Balance unless there are "Starting Balances" or accounts.
        // For this simple app, we'll return both but they might match for now.

        res.json({
            historicalBalance,
            currentBalance: historicalBalance,
            month: {
                income,
                expense
            }
        });

    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Start Server solo cuando MongoDB esté conectado
mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 })
    .then(() => {
        console.log('Connected to MongoDB');
        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });
    })
    .catch((err) => {
        console.error('MongoDB connection error:', err.message);
        process.exit(1);
    });
