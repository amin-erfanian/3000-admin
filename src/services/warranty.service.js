import http from '@/libs/http';

export const getWarranties = (params) => {
  return http.get('/admin/warranties', { params });
};

export const addWarranty = (payload) => {
  return http.post('/admin/warranties', payload);
};

export const updateWarranty = (warrantyId, payload) => {
  return http.put(`/admin/warranties/${warrantyId}`, payload);
};

export const deleteWarranty = (warrantyId) => {
  return http.delete(`/admin/warranties/${warrantyId}`);
};

export const approveWarranty = (warrantyId) => {
  return http.post(`/admin/warranties/${warrantyId}/approve`, {});
};

export const rejectWarranty = (warrantyId) => {
  return http.post(`/admin/warranties/${warrantyId}/reject`, {});
};

export default {
  getWarranties,
  addWarranty,
  updateWarranty,
  deleteWarranty,
  approveWarranty,
  rejectWarranty,
};
