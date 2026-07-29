import api from './api';

const prestamosService = {
  async getAll(params = {}) {
    const { data } = await api.get('/prestamos', { params });
    return data;
  },

  async getById(id) {
    const { data } = await api.get(`/prestamos/${id}`);
    return data;
  },

  async create(prestamoData) {
    const { data } = await api.post('/prestamos', prestamoData);
    return data;
  },

  async update(id, prestamoData) {
    const { data } = await api.put(`/prestamos/${id}`, prestamoData);
    return data;
  },

  async delete(id) {
    const { data } = await api.delete(`/prestamos/${id}`);
    return data;
  },

  async getEstadisticas(params = {}) {
    const { data } = await api.get('/prestamos/estadisticas', { params });
    return data;
  },

  async aprobar(id) {
    const { data } = await api.put(`/prestamos/${id}/aprobar`);
    return data;
  },

  async desembolsar(id) {
    const { data } = await api.put(`/prestamos/${id}/desembolsar`);
    return data;
  },

  async rechazar(id) {
    const { data } = await api.put(`/prestamos/${id}/rechazar`);
    return data;
  },

  async cancelar(id) {
    const { data } = await api.put(`/prestamos/${id}/cancelar`);
    return data;
  }
};

export default prestamosService;
