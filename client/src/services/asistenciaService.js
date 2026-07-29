import api from './api';

const asistenciaService = {
  async getAll(reunionId) {
    const { data } = await api.get(`/asistencia/reunion/${reunionId}`);
    return data;
  },

  async getById(id) {
    const { data } = await api.get(`/asistencia/${id}`);
    return data;
  },

  async create(reunionId, asistenciaData) {
    const { data } = await api.post(`/asistencia/reunion/${reunionId}`, asistenciaData);
    return data;
  },

  async update(id, asistenciaData) {
    const { data } = await api.put(`/asistencia/${id}`, asistenciaData);
    return data;
  },

  async delete(id) {
    const { data } = await api.delete(`/asistencia/${id}`);
    return data;
  },

  async bulkCreate(reunionId, asistencias) {
    const { data } = await api.post(`/asistencia/reunion/${reunionId}/bulk`, { asistencias });
    return data;
  },

  async getEstadisticas(reunionId) {
    const { data } = await api.get(`/asistencia/estadisticas/${reunionId}`);
    return data;
  }
};

export default asistenciaService;
