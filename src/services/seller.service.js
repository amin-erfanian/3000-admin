import http from '@/libs/http';

// params: { search, status, type, province, registration, sort, page, limit }
export const getSellers = (params) => {
  return http.get('/admin/sellers', { params });
};

// Provinces sellers are in, for the province filter
export const getSellerProvinces = () => {
  return http.get('/admin/sellers/provinces');
};

// { seller, stats, latestProducts, latestOrders }
export const getSeller = (sellerId) => {
  return http.get(`/admin/sellers/${sellerId}`);
};

export default {
  getSellers,
  getSellerProvinces,
  getSeller,
};
