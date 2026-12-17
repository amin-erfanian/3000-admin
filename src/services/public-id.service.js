import http from '@/libs/http';

// params: { page, limit, search, type, category, isActive } -> { pager, items }
// Items come with their categories populated ({ _id, titleFa, slug, type })
export const getPublicIds = (params) => {
  return http.get('/admin/public-ids', { params });
};

// { [category id]: [ID, ...] }
export const getPublicIdCategoryLinks = () => {
  return http.get('/admin/public-ids/category-links');
};

// The category whose public IDs sellers get for `categoryId`: itself or the nearest one above
// it with public IDs. { _id, titleFa, inherited, count } or null
export const getPublicIdSource = (categoryId) => {
  return http.get(`/admin/public-ids/source/${categoryId}`);
};

// payload: { id, description, vat, taxable, type, categories: [category id], isActive }
export const createPublicId = (payload) => {
  return http.post('/admin/public-ids', payload);
};

export const updatePublicId = (publicIdId, payload) => {
  return http.put(`/admin/public-ids/${publicIdId}`, payload);
};

export const deletePublicId = (publicIdId) => {
  return http.delete(`/admin/public-ids/${publicIdId}`);
};

// All or nothing; row errors are listed in the import modal rather than in a toast.
// publicIds: [{ row, id, description, vat, taxable, type, categories: [slug] }]
export const importPublicIds = (publicIds) => {
  return http.post(
    '/admin/public-ids/batch',
    { publicIds },
    { errorNotification: { show: false } },
  );
};

export default {
  getPublicIds,
  getPublicIdCategoryLinks,
  createPublicId,
  updatePublicId,
  deletePublicId,
  importPublicIds,
};
