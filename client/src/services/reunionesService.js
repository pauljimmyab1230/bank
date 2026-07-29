import api from './api';

const reunionesService = {
  async getAll(params = {}) {
    const { data } = await api.get('/reuniones', { params });
    return data;
  },

  async getById(id) {
    const { data } = await api.get(`/reuniones/${id}`);
    return data;
  },

  async create(reunionData) {
    const { data } = await api.post('/reuniones', reunionData);
    return data;
  },

  async update(id, reunionData) {
    const { data } = await api.put(`/reuniones/${id}`, reunionData);
    return data;
  },

  async delete(id) {
    const { data } = await api.delete(`/reuniones/${id}`);
    return data;
  },

  async updateEstado(id, estado) {
    const { data } = await api.put(`/reuniones/${id}/estado`, { Estado: estado });
    return data;
  },

  async getProxima() {
    const { data } = await api.get('/reuniones/proxima');
    return data;
  }
};

export default reunionesService;
