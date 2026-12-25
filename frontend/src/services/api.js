import axios from 'axios';

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const publicPaths = ['/verify', '/login', '/'];
      const isPublic = publicPaths.some((p) =>
        p === '/' ? window.location.pathname === '/' : window.location.pathname.startsWith(p)
      );
      if (!isPublic) {
        localStorage.removeItem('auth_user');
        window.dispatchEvent(new Event('certledger:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export const authService = {
  async login(email, password) {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('auth_user', JSON.stringify(res.data.institution));
    return res.data;
  },
  async getMe() {
    const res = await api.get('/auth/me');
    localStorage.setItem('auth_user', JSON.stringify(res.data));
    return res.data;
  },
  async logout() {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network errors on logout
    } finally {
      localStorage.removeItem('auth_user');
    }
  },
  async changePassword(currentPassword, newPassword) {
    const res = await api.post('/auth/change-password', {
      current_password: currentPassword,
      new_password: newPassword,
    });
    return res.data;
  },
  getCurrentUser() {
    try {
      const user = localStorage.getItem('auth_user');
      return user ? JSON.parse(user) : null;
    } catch {
      return null;
    }
  },
  isAuthenticated() {
    return !!this.getCurrentUser();
  },
};

export const certificateService = {
  async issue(certificateData) {
    const res = await api.post('/certificates', certificateData);
    return res.data;
  },
  async list(params = {}) {
    const res = await api.get('/certificates', { params });
    return res.data;
  },
  async get(id) {
    const res = await api.get(`/certificates/${id}`);
    return res.data;
  },
  async revoke(id) {
    const res = await api.post(`/certificates/${id}/revoke`);
    return res.data;
  },
  async getOnchainStatus(id) {
    const res = await api.get(`/certificates/${id}/status`);
    return res.data;
  },
  getDownloadUrl(id) {
    return `${API_BASE_URL}/certificates/${id}/download`;
  },
};

export const verifyService = {
  async verifyById(certificateId) {
    const res = await api.get(`/verify/${encodeURIComponent(certificateId)}`);
    return res.data;
  },
  async verifyFile(file, certificateId = null, onUploadProgress = null) {
    const formData = new FormData();
    formData.append('file', file);
    if (certificateId) {
      formData.append('certificate_id', certificateId);
    }
    const res = await api.post('/verify', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress,
    });
    return res.data;
  },
  async testTamper(certificateId) {
    const res = await api.post(`/verify/tamper-test/${encodeURIComponent(certificateId)}`);
    return res.data;
  },
};

export const blockchainService = {
  async getStatus() {
    const res = await api.get('/blockchain/status');
    return res.data;
  },
  async listTransactions(params = {}) {
    const res = await api.get('/blockchain/transactions', { params });
    return res.data;
  },
  async getTransaction(txHash) {
    const res = await api.get(`/blockchain/transaction/${txHash}`);
    return res.data;
  },
};

export const statsService = {
  async getDashboardStats() {
    const res = await api.get('/stats');
    return res.data;
  },
};

export const activityService = {
  async list(params = {}) {
    const res = await api.get('/activity', { params });
    return res.data;
  },
};

export const institutionService = {
  async get() {
    const res = await api.get('/institution');
    return res.data;
  },
  async update(data) {
    const res = await api.patch('/institution', data);
    return res.data;
  },
};

export default api;
