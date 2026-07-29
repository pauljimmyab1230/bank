import api from './api';

const usuariosService = {
  async getAll(params = {}) {
    const { data } = await api.get('/usuarios', { params });
    return data;
  },

  async getById(id) {
    const { data } = await api.get(`/usuarios/${id}`);
    return data;
  },

  async create(usuarioData) {
    const { data } = await api.post('/usuarios', usuarioData);
    return data;
  },

  async update(id, usuarioData) {
    const { data } = await api.put(`/usuarios/${id}`, usuarioData);
    return data;
  },

  async delete(id) {
    const { data } = await api.delete(`/usuarios/${id}`);
    return data;
  }
};

export default usuariosService;
