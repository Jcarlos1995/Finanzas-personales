import axios from 'axios';

// En desarrollo Vite hace proxy de /api a localhost:5000, así evitamos CORS
const baseURL = import.meta.env.DEV ? '/api' : (import.meta.env.VITE_API_URL || 'http://localhost:5000/api');

const api = axios.create({
    baseURL,
});

export default api;
