import api from './api';

const configuracionService = {
  async getAll() {
    const { data } = await api.get('/configuracion');
    return data;
  },

  async update(configData) {
    const { data } = await api.put('/configuracion', configData);
    return data;
  }
};

export default configuracionService;
