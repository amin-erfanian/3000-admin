import http from '@/libs/http';

// params: { page, status, type: 'create' | 'add-category', search }
export const getBrands = (params) => {
  return http.get(`/admin/brands`, { params });
};

export const approveBrand = (brandId) => {
  return http.post(`/admin/brands/${brandId}/approve`, {});
};

export const rejectBrand = (brandId, payload) => {
  return http.post(`/admin/brands/${brandId}/reject`, payload);
};

export const approveCategoryRequest = (brandId, requestId) => {
  return http.post(
    `/admin/brands/${brandId}/category-requests/${requestId}/approve`,
    {},
  );
};

export const rejectCategoryRequest = (brandId, requestId, payload) => {
  return http.post(
    `/admin/brands/${brandId}/category-requests/${requestId}/reject`,
    payload,
  );
};

export default {
  getBrands,
  approveBrand,
  rejectBrand,
  approveCategoryRequest,
  rejectCategoryRequest,
};
