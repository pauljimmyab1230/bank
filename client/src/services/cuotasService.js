import api from './api';

const cuotasService = {
  async getAll(params = {}) {
    const { data } = await api.get('/cuotas', { params });
    return data;
  },

  async getById(id) {
    const { data } = await api.get(`/cuotas/${id}`);
    return data;
  },

  async create(cuotaData) {
    const { data } = await api.post('/cuotas', cuotaData);
    return data;
  },

  async update(id, cuotaData) {
    const { data } = await api.put(`/cuotas/${id}`, cuotaData);
    return data;
  },

  async getByPrestamo(prestamoId) {
    const { data } = await api.get(`/cuotas/prestamo/${prestamoId}`);
    return data;
  },

  async getPorVencer(dias = 7) {
    const { data } = await api.get('/cuotas/por-vencer', { params: { dias } });
    return data;
  },

  async getNotificaciones(dias = 7) {
    const { data } = await api.get('/cuotas/notificaciones', { params: { dias } });
    return data;
  }
};

export default cuotasService;
