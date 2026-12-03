import api from './api';
export const comprovanteService = {
  // `chaveDeEnvio` identifica a foto: repetir a mesma chave não cria um segundo comprovante.
  criar: (imagem, chaveDeEnvio) => {
    const dados = new FormData();
    dados.append('imagem', { uri: imagem.uri, name: imagem.fileName || 'comprovante.jpg', type: imagem.mimeType || 'image/jpeg' });
    const headers = { 'Content-Type': 'multipart/form-data' };
    if (chaveDeEnvio) headers['Idempotency-Key'] = chaveDeEnvio;
    return api.post('/comprovantes', dados, { headers, enviarComprovante: true });
  },
  listar: (params) => api.get('/comprovantes', { params }),
  resumo: (params) => api.get('/comprovantes/resumo', { params }),
  detalhar: (id) => api.get(`/comprovantes/${id}`),
  atualizar: (id, dados) => api.patch(`/comprovantes/${id}`, dados),
  remover: (id) => api.delete(`/comprovantes/${id}`),
  imagem: (id) => `${api.defaults.baseURL}/comprovantes/${id}/imagem`,
};
