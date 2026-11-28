import axios from 'axios';
const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000/api',
});
client.interceptors.request.use((config) => {
  const token = localStorage.getItem('hostel_token');
  if (token) config.headers.Authorization = 'Bearer ' + token;
  return config;
});
client.interceptors.response.use(
  (r) => r,
  (e) => {
    if (e.response?.status === 401 && location.pathname !== '/login') {
      localStorage.removeItem('hostel_token');
      localStorage.removeItem('hostel_user');
      location.assign('/login');
    }
    return Promise.reject(e);
  }
);
export default client;
