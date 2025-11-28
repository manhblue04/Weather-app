import axios from 'axios';

const api = axios.create({
  baseURL: 'http://26.155.232.77:4567/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;

