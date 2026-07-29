import api from './api';

const sociosService = {
  async getAll(params = {}) {
    const { data } = await api.get('/socios', { params });
    return data;
  },

  async getById(id) {
    const { data } = await api.get(`/socios/${id}`);
    return data;
  },

  async create(socioData) {
    const { data } = await api.post('/socios', socioData);
    return data;
  },

  async update(id, socioData) {
    const { data } = await api.put(`/socios/${id}`, socioData);
    return data;
  },

  async delete(id) {
    const { data } = await api.delete(`/socios/${id}`);
    return data;
  },

  async getEstadisticas() {
    const { data } = await api.get('/socios/estadisticas');
    return data;
  }
};

export default sociosService;
