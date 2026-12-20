const ROUTES = [
  {
    name: 'sign-in',
    path: '/sign-in',
    component: () => import('@/views/auth/sign-in-view.vue'),
    meta: {
      layout: 'auth',
      title: 'ورود',
    },
  },
  {
    name: 'dashboard',
    path: '/',
    redirect: '/products',
    component: () => import('@/views/dashboard/index.vue'),
    meta: {
      layout: 'main',
      title: 'داشبورد',
      authRequired: true,
    },
  },
  {
    name: 'products',
    path: '/products',
    component: () => import('@/views/products/index.vue'),
    meta: {
      layout: 'main',
      title: 'مدیریت کالا',
      authRequired: true,
    },
  },
  {
    name: 'product-details',
    path: '/products/:id',
    component: () => import('@/views/products/show.vue'),
    meta: {
      layout: 'main',
      title: 'جزئیات کالا',
      authRequired: true,
    },
  },
  {
    name: 'product-variants',
    path: '/products/:id/variants',
    component: () => import('@/views/products/variants.vue'),
    meta: {
      layout: 'main',
      title: 'تنوع‌های کالا',
      authRequired: true,
    },
  },
  {
    name: 'reference-prices',
    path: '/reference-prices',
    component: () => import('@/views/reference-prices/index.vue'),
    meta: {
      layout: 'main',
      title: 'درخواست‌های قیمت مرجع',
      authRequired: true,
    },
  },
  {
    name: 'categories',
    path: '/categories',
    component: () => import('@/views/categories/index.vue'),
    meta: {
      layout: 'main',
      title: 'مدیریت دسته‌بندی‌ها',
      authRequired: true,
    },
  },
  {
    name: 'category-attributes',
    path: '/categories/:id/attributes',
    component: () => import('@/views/categories/EditAttributes.vue'),
    meta: {
      layout: 'main',
      title: 'ویرایش ویژگی‌ها',
      authRequired: true,
    },
  },
  {
    name: 'brands',
    path: '/brands',
    component: () => import('@/views/brands/index.vue'),
    meta: {
      layout: 'main',
      title: 'مدیریت برندها',
      authRequired: true,
    },
  },
  {
    name: 'warranties',
    path: '/warranties',
    component: () => import('@/views/warranties/index.vue'),
    meta: {
      layout: 'main',
      title: 'مدیریت گارانتی‌ها',
      authRequired: true,
    },
  },
  {
    name: 'public-ids',
    path: '/public-ids',
    component: () => import('@/views/public-ids/index.vue'),
    meta: {
      layout: 'main',
      title: 'شناسه‌های عمومی',
      authRequired: true,
    },
  },
  {
    name: 'info-banks',
    path: '/info-banks',
    component: () => import('@/views/info-banks/index.vue'),
    meta: {
      layout: 'main',
      title: 'بانک اطلاعات',
      authRequired: true,
    },
  },
  {
    name: 'process',
    path: '/process',
    component: () => import('@/views/process/index.vue'),
    meta: {
      layout: 'main',
      title: 'مدیریت برندها',
      authRequired: true,
    },
  },
  {
    name: 'orders',
    path: '/orders',
    component: () => import('@/views/orders/index.vue'),
    meta: {
      layout: 'main',
      title: 'مدیریت سفارش‌ها',
      authRequired: true,
    },
  },
  {
    name: 'orders-ready-to-collect',
    path: '/orders/ready-to-collect',
    component: () => import('@/views/orders/index.vue'),
    meta: {
      layout: 'main',
      title: 'سفارش‌های آماده جمع آوری',
      authRequired: true,
      readyOnly: true,
    },
  },
  {
    name: 'sellers',
    path: '/sellers',
    component: () => import('@/views/sellers/index.vue'),
    meta: {
      layout: 'main',
      title: 'فروشندگان',
      authRequired: true,
    },
  },
  {
    name: 'seller-details',
    path: '/sellers/:id',
    component: () => import('@/views/sellers/show.vue'),
    meta: {
      layout: 'main',
      title: 'جزئیات فروشنده',
      authRequired: true,
    },
  },
  // {
  //   name: 'reports',
  //   path: '/reports',
  //   component: () => import('@/views/reports/index.vue'),
  //   meta: {
  //     layout: 'main',
  //     title: 'گزارشات',
  //     authRequired: true,
  //   },
  // },
];

export default ROUTES;
