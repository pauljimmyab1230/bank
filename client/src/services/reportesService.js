import api from './api';

const reportesService = {
  async getResumenFinanciero() {
    const { data } = await api.get('/reportes/financiero');
    return data;
  },

  async getAportesPorMes(mes) {
    const params = mes ? { mes } : {};
    const { data } = await api.get('/reportes/aportes', { params });
    return data;
  },

  async getPrestamosConSaldo() {
    const { data } = await api.get('/reportes/prestamos');
    return data;
  },

  async getEstadoCuenta(miembroId) {
    const { data } = await api.get('/reportes/estado-cuenta', { params: { miembroId } });
    return data;
  }
};

export default reportesService;
