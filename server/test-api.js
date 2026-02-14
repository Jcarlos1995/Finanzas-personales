/**
 * Prueba rápida de la API de transacciones.
 * Ejecutar con: node test-api.js
 * Requiere: servidor corriendo (npm start) y MongoDB en ejecución.
 */

const http = require('http');

const post = (path, body) => {
    return new Promise((resolve, reject) => {
        const data = JSON.stringify(body);
        const req = http.request({
            hostname: 'localhost',
            port: 5000,
            path,
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) }
        }, (res) => {
            let chunks = '';
            res.on('data', c => chunks += c);
            res.on('end', () => {
                try { resolve({ status: res.statusCode, data: JSON.parse(chunks || '{}') }); }
                catch { resolve({ status: res.statusCode, data: chunks }); }
            });
        });
        req.on('error', reject);
        req.write(data);
        req.end();
    });
};

const get = (path) => {
    return new Promise((resolve, reject) => {
        http.get(`http://localhost:5000${path}`, (res) => {
            let chunks = '';
            res.on('data', c => chunks += c);
            res.on('end', () => {
                try { resolve({ status: res.statusCode, data: JSON.parse(chunks || '[]') }); }
                catch { resolve({ status: res.statusCode, data: chunks }); }
            });
        }).on('error', reject);
    });
};

(async () => {
    console.log('Probando POST /api/transactions...');
    const created = await post('/api/transactions', {
        type: 'expense',
        amount: 25.5,
        category: 'Comida',
        date: '2025-02-14',
        description: 'Test desde script'
    });
    if (created.status === 201) {
        console.log('OK – Transacción creada:', created.data._id || created.data);
    } else {
        const msg = created.data?.message || created.data;
        console.log('Error', created.status, typeof msg === 'object' ? JSON.stringify(msg) : msg);
        if (created.status === 503 || (typeof msg === 'string' && msg.includes('MongoDB'))) {
            console.log('>>> Inicia MongoDB (ej: mongod) y vuelve a ejecutar el servidor (npm start).');
        }
        process.exit(1);
    }
    console.log('Probando GET /api/transactions...');
    const list = await get('/api/transactions');
    console.log('OK – Total transacciones:', Array.isArray(list.data) ? list.data.length : '?');
})();
