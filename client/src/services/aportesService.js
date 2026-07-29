import api from './api';

const aportesService = {
  async getAll(params = {}) {
    const { data } = await api.get('/aportes', { params });
    return data;
  },

  async getById(id) {
    const { data } = await api.get(`/aportes/${id}`);
    return data;
  },

  async create(aporteData) {
    const { data } = await api.post('/aportes', aporteData);
    return data;
  },

  async update(id, aporteData) {
    const { data } = await api.put(`/aportes/${id}`, aporteData);
    return data;
  },

  async delete(id) {
    const { data } = await api.delete(`/aportes/${id}`);
    return data;
  },

  async getEstadisticas(periodo, mes, anio) {
    const params = {};
    if (periodo) params.periodo = periodo;
    else {
      if (mes) params.mes = mes;
      if (anio) params.anio = anio;
    }
    const { data } = await api.get('/aportes/estadisticas', { params });
    return data;
  },

  async getBySocio(socioId) {
    const { data } = await api.get(`/aportes/socio/${socioId}`);
    return data;
  },

  async checkExistente(socioId, periodo) {
    const { data } = await api.get('/aportes/check', { params: { socio_id: socioId, periodo } });
    return data;
  }
};

export default aportesService;
