import http from '@/libs/http';

export const getAttributes = () => {
  return http.get('/admin/attributes');
};

export const createAttribute = (data) => {
  return http.post('/admin/attributes', data);
};

export const createAttributesBatch = (attributes) => {
  return http.post('/admin/attributes/batch', { attributes });
};

export const updateAttribute = (id, data) => {
  return http.put(`/admin/attributes/${id}`, data);
};

// The categories using an attribute, each with the attribute's settings there
export const getAttributeCategories = (id) => {
  return http.get(`/admin/attributes/${id}/categories`);
};

// links: [{ attribute, required, filterable, isMain, order }], added after the category's own
export const attachCategoryAttributes = (categoryId, links) => {
  return http.post(`/admin/attributes/category/${categoryId}`, {
    attributes: links,
  });
};

export const removeCategoryAttribute = (categoryId, attributeId) => {
  return http.delete(`/admin/attributes/category/${categoryId}/${attributeId}`);
};

export const getHeaders = () => {
  return http.get('/admin/attributes/headers');
};

export default {
  getAttributes,
  createAttribute,
  createAttributesBatch,
  updateAttribute,
  getAttributeCategories,
  attachCategoryAttributes,
  removeCategoryAttribute,
  getHeaders,
};
