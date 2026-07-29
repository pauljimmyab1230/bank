import api from './api';

const pagosService = {
  async getAll(params = {}) {
    const { data } = await api.get('/pagos', { params });
    return data;
  },

  async getById(id) {
    const { data } = await api.get(`/pagos/${id}`);
    return data;
  },

  async create(pagoData) {
    const { data } = await api.post('/pagos', pagoData);
    return data;
  },

  async update(id, pagoData) {
    const { data } = await api.put(`/pagos/${id}`, pagoData);
    return data;
  },

  async delete(id) {
    const { data } = await api.delete(`/pagos/${id}`);
    return data;
  },

  async getByPrestamo(prestamoId) {
    const { data } = await api.get(`/pagos/prestamo/${prestamoId}`);
    return data;
  }
};

export default pagosService;
