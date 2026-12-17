import http from '@/libs/http';

// Banks, each with itemCount, activeItemCount and the attributes linked to it
export const getInfoBanks = () => {
  return http.get('/admin/info-banks');
};

// payload: { key, title, description, fields: [{ key, label, type }] }
export const createInfoBank = (payload) => {
  return http.post('/admin/info-banks', payload);
};

export const updateInfoBank = (bankId, payload) => {
  return http.put(`/admin/info-banks/${bankId}`, payload);
};

export const deleteInfoBank = (bankId) => {
  return http.delete(`/admin/info-banks/${bankId}`);
};

// params: { page, limit, search, isActive } -> { pager, items }
export const getInfoBankItems = (bankId, params) => {
  return http.get(`/admin/info-banks/${bankId}/items`, { params });
};

// payload: { code, title, data: { [field key]: value }, isActive }
export const createInfoBankItem = (bankId, payload) => {
  return http.post(`/admin/info-banks/${bankId}/items`, payload);
};

export const updateInfoBankItem = (bankId, itemId, payload) => {
  return http.put(`/admin/info-banks/${bankId}/items/${itemId}`, payload);
};

export const deleteInfoBankItem = (bankId, itemId) => {
  return http.delete(`/admin/info-banks/${bankId}/items/${itemId}`);
};

export default {
  getInfoBanks,
  createInfoBank,
  updateInfoBank,
  deleteInfoBank,
  getInfoBankItems,
  createInfoBankItem,
  updateInfoBankItem,
  deleteInfoBankItem,
};
