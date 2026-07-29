import api from './api';

const movimientosService = {
  async getAll(params = {}) {
    const { data } = await api.get('/movimientos', { params });
    return data;
  },

  async getById(id) {
    const { data } = await api.get(`/movimientos/${id}`);
    return data;
  },

  async create(movimientoData) {
    const { data } = await api.post('/movimientos', movimientoData);
    return data;
  },

  async getSaldoActual() {
    const { data } = await api.get('/movimientos/saldo');
    return data;
  },

  async getResumen(params = {}) {
    const { data } = await api.get('/movimientos/resumen', { params });
    return data;
  },

  async getHistorialMensual(meses = 12) {
    const { data } = await api.get('/movimientos/historial-mensual', { params: { meses } });
    return data;
  }
};

export default movimientosService;
