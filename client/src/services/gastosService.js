import api from './api';

const gastosService = {
  async getAll(params = {}) {
    const { data } = await api.get('/gastos', { params });
    return data;
  },

  async getById(id) {
    const { data } = await api.get(`/gastos/${id}`);
    return data;
  },

  async create(gastoData) {
    const { data } = await api.post('/gastos', gastoData);
    return data;
  },

  async update(id, gastoData) {
    const { data } = await api.put(`/gastos/${id}`, gastoData);
    return data;
  },

  async delete(id) {
    const { data } = await api.delete(`/gastos/${id}`);
    return data;
  },

  async getEstadisticas(params = {}) {
    const { data } = await api.get('/gastos/estadisticas', { params });
    return data;
  }
};

export default gastosService;
