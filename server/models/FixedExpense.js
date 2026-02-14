const mongoose = require('mongoose');

const FixedExpenseSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    amount: {
        type: Number,
        required: true,
        min: 0
    },
    category: {
        type: String,
        required: true,
        trim: true
    },
    frequency: {
        type: String,
        required: true,
        enum: ['monthly', 'yearly'],
        default: 'monthly'
    },
    dueDay: {
        type: Number,
        min: 1,
        max: 28,
        default: 1
    },
    notes: {
        type: String,
        default: ''
    },
    isActive: {
        type: Boolean,
        default: true
    },
    lastAppliedMonth: {
        type: String,
        default: null
    }
}, { timestamps: true });

module.exports = mongoose.model('FixedExpense', FixedExpenseSchema);
