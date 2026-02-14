import React, { createContext, useContext, useState, useEffect } from 'react';

const CurrencyContext = createContext();

export const CurrencyProvider = ({ children }) => {
    const [currency, setCurrency] = useState(() => {
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem('currency');
            return saved || 'PEN'; // Default to PEN (S/)
        }
        return 'PEN';
    });

    useEffect(() => {
        localStorage.setItem('currency', currency);
    }, [currency]);

    // Helper to format money
    const formatMoney = (amount) => {
        const symbol = currency === 'PEN' ? 'S/' : currency === 'USD' ? '$' : '€';
        return `${symbol} ${amount.toFixed(2)}`;
    };

    return (
        <CurrencyContext.Provider value={{ currency, setCurrency, formatMoney }}>
            {children}
        </CurrencyContext.Provider>
    );
};

export const useCurrency = () => {
    const context = useContext(CurrencyContext);
    if (!context) {
        throw new Error('useCurrency must be used within a CurrencyProvider');
    }
    return context;
};
