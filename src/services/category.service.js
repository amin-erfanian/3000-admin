import http from '@/libs/http';

export async function getCategoryTree() {
  const categories = await http.get('/categories/tree');
  const nodesById = new Map();
  for (const category of categories) {
    nodesById.set(category._id, {
      ...category,
      children: [],
    });
  }

  const roots = [];

  for (const node of nodesById.values()) {
    const parentId =
      typeof node.parent === 'object' ? node.parent?._id : node.parent;

    if (!parentId) {
      roots.push(node);
      continue;
    }

    const parent = nodesById.get(parentId);

    if (parent) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

export async function getCategory(id) {
  return http.get(`/categories/${id}`);
}

export async function createCategory(data) {
  return http.post('/admin/categories', data);
}

// All or nothing: every new row must be valid. `parent` is the parent's slug.
export async function createCategoriesBatch(categories) {
  // Row errors are listed in the import modal rather than in a toast
  return http.post(
    '/admin/categories/batch',
    { categories },
    { errorNotification: { show: false } },
  );
}

export async function updateCategory(id, data) {
  return http.put(`/admin/categories/${id}`, data);
}

// attributes: [{ attribute, required, filterable, isMain, order }]; headers: group order
export async function replaceCategoryAttributes(id, attributes, headers) {
  return http.put(`/admin/categories/${id}/attributes`, { attributes, headers });
}

export async function deleteCategory(id) {
  return http.delete(`/admin/categories/${id}`);
}

export default {
  getCategoryTree,
  getCategory,
  createCategory,
  createCategoriesBatch,
  updateCategory,
  replaceCategoryAttributes,
  deleteCategory,
};
