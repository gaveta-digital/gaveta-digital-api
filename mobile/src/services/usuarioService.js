import api from './api';

export const usuarioService = {
  cadastrar: (dados) => api.post('/usuarios', dados),
  obterPerfil: () => api.get('/usuarios/me'),
  atualizarPerfil: (nome) => api.patch('/usuarios/me', { nome }),
};
