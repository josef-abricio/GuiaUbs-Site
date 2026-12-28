const BASE_URL = import.meta.env.VITE_API_URL || '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(data?.erro || `Erro HTTP ${res.status}`);
  }
  return data;
}

export const api = {
  // Autenticação
  login: (email, senha) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ email, senha }) }),

  // UBS / Perfil / Admin
  getAdminResumo: () => request('/ubs/resumo'),
  getAllUbs: () => request('/ubs'),
  getUbs: (id = 1) => request(`/ubs/${id}`),
  getUbsByCodigo: (codigo) => request(`/ubs/codigo/${encodeURIComponent(codigo)}`),
  createUbs: (data) =>
    request('/ubs', { method: 'POST', body: JSON.stringify(data) }),
  updateUbs: (id, data) =>
    request(`/ubs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  updateUbsPassword: (id, senha) =>
    request(`/ubs/${id}/senha`, { method: 'PATCH', body: JSON.stringify({ senha }) }),
  deleteUbs: (id) =>
    request(`/ubs/${id}`, { method: 'DELETE' }),

  // Especialidades & Atendimentos (Agenda)
  getEspecialidades: () => request('/especialidades'),
  getAtendimentos: (ubsId = 1, q = '') => {
    const params = new URLSearchParams({ ubs_id: String(ubsId) });
    if (q.trim()) params.set('q', q.trim());
    return request(`/atendimentos?${params.toString()}`);
  },
  saveAtendimento: (data) =>
    request('/atendimentos', { method: 'POST', body: JSON.stringify(data) }),
  updateAtendimento: (id, data) =>
    request(`/atendimentos/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAtendimento: (id) =>
    request(`/atendimentos/${id}`, { method: 'DELETE' }),

  // Campanhas
  getCampanhas: (ubsId = 1) => request(`/campanhas?ubs_id=${ubsId}`),
  createCampanha: (data) =>
    request('/campanhas', { method: 'POST', body: JSON.stringify(data) }),
  updateCampanha: (id, data) =>
    request(`/campanhas/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  publicarCampanha: (id) =>
    request(`/campanhas/${id}/publicar`, { method: 'PATCH' }),
  deleteCampanha: (id) =>
    request(`/campanhas/${id}`, { method: 'DELETE' }),

  // Vacinas
  getVacinas: (ubsId = 1, q = '') => {
    const params = new URLSearchParams({ ubs_id: String(ubsId) });
    if (q.trim()) params.set('q', q.trim());
    return request(`/vacinas?${params.toString()}`);
  },
  createVacina: (data) =>
    request('/vacinas', { method: 'POST', body: JSON.stringify(data) }),
  updateVacina: (id, data) =>
    request(`/vacinas/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteVacina: (id) =>
    request(`/vacinas/${id}`, { method: 'DELETE' }),

  // Medicamentos
  getMedicamentos: (ubsId = 1, q = '') => {
    const params = new URLSearchParams({ ubs_id: String(ubsId) });
    if (q.trim()) params.set('q', q.trim());
    return request(`/medicamentos?${params.toString()}`);
  },
  createMedicamento: (data) =>
    request('/medicamentos', { method: 'POST', body: JSON.stringify(data) }),
  updateMedicamento: (id, data) =>
    request(`/medicamentos/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteMedicamento: (id) =>
    request(`/medicamentos/${id}`, { method: 'DELETE' }),
};
