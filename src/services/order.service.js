import http from '@/libs/http';

// params: { status, seller, search, page, limit }
export const getOrders = (params) => {
  return http.get('/admin/orders', { params });
};

// Sellers that have orders, for the seller filter
export const getOrderSellers = () => {
  return http.get('/admin/orders/sellers');
};

export const updateOrderStatus = (code, status) => {
  return http.patch(`/admin/orders/${code}/status`, { status });
};

export default {
  getOrders,
  getOrderSellers,
  updateOrderStatus,
};
