/**
 * Prueba directa de conexión a MongoDB.
 * Ejecutar: node test-mongo-connect.js
 */
require('dotenv').config();
const mongoose = require('mongoose');

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/personal_accounting';

console.log('Conectando a:', uri.replace(/\/\/[^@]+@/, '//***@'));

mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 })
    .then(async () => {
        console.log('Conexión OK.');
        const Test = mongoose.model('TestColl', new mongoose.Schema({ x: Number }, { strict: false }));
        await Test.create({ x: 1 });
        console.log('create OK.');
        await Test.deleteOne({ x: 1 });
        mongoose.connection.close();
        process.exit(0);
    })
    .catch((err) => {
        console.error('Error:', err.message);
        process.exit(1);
    });
