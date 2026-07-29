import api from './api';

const actasService = {
  async getAll(params = {}) {
    const { data } = await api.get('/actas', { params });
    return data;
  },

  async getById(id) {
    const { data } = await api.get(`/actas/${id}`);
    return data;
  },

  async create(actaData) {
    const { data } = await api.post('/actas', actaData);
    return data;
  },

  async update(id, actaData) {
    const { data } = await api.put(`/actas/${id}`, actaData);
    return data;
  },

  async delete(id) {
    const { data } = await api.delete(`/actas/${id}`);
    return data;
  },

  async updateEstado(id, estado) {
    const { data } = await api.put(`/actas/${id}/estado`, { Estado: estado });
    return data;
  }
};

export default actasService;
