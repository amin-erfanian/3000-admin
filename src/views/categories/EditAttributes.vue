<template>
  <div class="category-attributes">
    <div class="header">
      <button @click="goBack" class="btn-back">
        <BaseIcon iconName="arrow-right" class="back-icon" />
        بازگشت
      </button>
      <h2 v-if="category">
        ویرایش ویژگی‌های دسته‌بندی «{{ category.titleFa }}»
      </h2>
    </div>

    <div v-if="loading" class="loading">در حال بارگذاری...</div>

    <div v-else-if="error" class="error">
      خطا در بارگذاری دسته‌بندی: {{ errorMessage(error) }}
    </div>

    <div v-else-if="category && !isFinal" class="notice">
      فقط دسته‌بندی‌های نهایی ویژگی دارند؛ این دسته‌بندی از نوع «{{
        CATEGORY_TYPE[category.type]?.label ?? category.type
      }}» است.
    </div>

    <template v-else-if="category">
      <div class="card">
        <div class="card-header">
          <h3>ویژگی‌ها</h3>
          <button v-if="!adding" @click="openAdd" class="btn-primary">
            <span class="icon">+</span>
            افزودن ویژگی
          </button>
        </div>

        <p class="hint">
          ترتیب گروه‌ها و ترتیب ویژگی‌های هر گروه، ترتیب نمایش در فرم فروشنده و
          صفحه کالا است. «اجباری»، «قابل فیلتر» و «مشخصات اصلی» فقط برای همین
          دسته‌بندی است؛ ویرایش خود ویژگی در همه دسته‌بندی‌ها اعمال می‌شود.
        </p>

        <!-- Add an attribute: pick one from the catalog or create a new one -->
        <div v-if="adding" class="add-panel">
          <AttributeDefinitionForm
            v-if="creatingNew"
            :headers="knownHeaders"
            :busy="creating"
            :error="errorMessage(createError)"
            @submit="createAndAdd"
            @cancel="creatingNew = false"
          />
          <template v-else>
            <div class="add-search">
              <input
                v-model="search"
                type="text"
                placeholder="جستجوی ویژگی با کلید، عنوان یا شناسه"
              />
              <button class="btn-primary btn-sm" @click="creatingNew = true">
                ساخت ویژگی جدید
              </button>
              <button class="btn-secondary btn-sm" @click="closeAdd">
                بستن
              </button>
            </div>
            <div class="catalog-list">
              <div v-if="attributesLoading" class="catalog-empty">
                در حال بارگذاری ویژگی‌ها...
              </div>
              <div v-else-if="!catalogResults.length" class="catalog-empty">
                ویژگی‌ای یافت نشد.
              </div>
              <button
                v-for="attribute in catalogResults"
                v-else
                :key="attribute._id"
                class="catalog-option"
                @click="addLink(attribute)"
              >
                <span class="value-mono">{{ attribute.key }}</span>
                <span>{{ attribute.label }}</span>
                <span class="muted">{{ typeLabel(attribute.type) }}</span>
                <span class="muted">{{ attribute.header || 'بدون گروه' }}</span>
                <span v-if="!attribute.isActive" class="badge badge-off">
                  غیرفعال
                </span>
              </button>
            </div>
          </template>
        </div>

        <div v-if="!links.length && !adding" class="empty">
          هیچ ویژگی‌ای تعریف نشده است. روی «افزودن ویژگی» بزنید تا یکی اضافه
          کنید.
        </div>

        <div
          v-for="(group, groupIndex) in groups"
          :key="group.header || '-'"
          class="group"
        >
          <div class="group-header">
            <h4>{{ group.header || 'بدون گروه' }}</h4>
            <div v-if="group.header" class="move-buttons">
              <button
                class="btn-move"
                title="انتقال گروه به بالا"
                :disabled="groupIndex === 0"
                @click="moveGroup(groupIndex, -1)"
              >
                ▲
              </button>
              <button
                class="btn-move"
                title="انتقال گروه به پایین"
                :disabled="groupIndex >= orderedHeaders.length - 1"
                @click="moveGroup(groupIndex, 1)"
              >
                ▼
              </button>
            </div>
          </div>

          <div
            v-for="(link, linkIndex) in group.links"
            :key="link.attribute._id"
            class="attribute-row"
          >
            <div class="attribute-main">
              <div class="move-buttons vertical">
                <button
                  class="btn-move"
                  title="بالا"
                  :disabled="linkIndex === 0"
                  @click="moveLink(group, linkIndex, -1)"
                >
                  ▲
                </button>
                <button
                  class="btn-move"
                  title="پایین"
                  :disabled="linkIndex === group.links.length - 1"
                  @click="moveLink(group, linkIndex, 1)"
                >
                  ▼
                </button>
              </div>

              <div class="attribute-info">
                <div class="attribute-title">
                  <span class="order-number">{{ linkIndex + 1 }}</span>
                  <strong>{{ link.attribute.label }}</strong>
                  <span class="value-mono">{{ link.attribute.key }}</span>
                  <span v-if="link.attribute.code" class="muted">
                    {{ link.attribute.code }}
                  </span>
                  <span v-if="!link.attribute.isActive" class="badge badge-off">
                    غیرفعال
                  </span>
                  <span v-if="!link.attribute.showToBuyer" class="badge">
                    مخفی برای خریدار
                  </span>
                </div>
                <div class="attribute-meta">
                  <span class="badge badge-type">
                    {{ typeLabel(link.attribute.type) }}
                    <template v-if="link.attribute.unit">
                      ({{ link.attribute.unit }})
                    </template>
                  </span>
                  <!-- A bank's options can run to hundreds: name the bank instead -->
                  <span v-if="link.attribute.bank" class="badge badge-bank">
                    بانک اطلاعات: {{ link.attribute.bank.title ?? '' }} ({{
                      link.attribute.options.length
                    }}
                    گزینه)
                  </span>
                  <template v-else>
                    <span
                      v-for="option in link.attribute.options"
                      :key="option"
                      class="badge"
                    >
                      {{ option }}
                    </span>
                  </template>
                </div>
              </div>

              <div class="settings">
                <label class="checkbox-inline">
                  <input v-model="link.required" type="checkbox" />
                  اجباری
                </label>
                <label
                  class="checkbox-inline"
                  :class="{ disabled: !canFilter(link) }"
                  :title="
                    canFilter(link)
                      ? ''
                      : 'فقط ویژگی‌های عددی، انتخابی، چندانتخابی و بله/خیر قابل فیلترند.'
                  "
                >
                  <input
                    v-model="link.filterable"
                    type="checkbox"
                    :disabled="!canFilter(link)"
                  />
                  قابل فیلتر
                </label>
                <label class="checkbox-inline">
                  <input v-model="link.isMain" type="checkbox" />
                  مشخصات اصلی
                </label>
              </div>

              <div class="row-actions">
                <button
                  class="btn-primary btn-sm"
                  :disabled="editingId === link.attribute._id"
                  @click="startEdit(link)"
                >
                  ویرایش
                </button>
                <button
                  class="btn-secondary btn-sm btn-delete"
                  @click="removeLink(link)"
                >
                  حذف
                </button>
              </div>
            </div>

            <!-- Edit the attribute itself (catalog) -->
            <template v-if="editingId === link.attribute._id">
              <p class="usage-note">
                <template v-if="usageLoading">در حال بررسی کاربرد...</template>
                <template v-else-if="otherUsages.length">
                  این ویژگی در {{ otherUsages.length }} دسته‌بندی دیگر هم استفاده
                  شده ({{ otherUsages.map((c) => c.titleFa).join('، ') }}) و
                  تغییرات در همه آنها اعمال می‌شود.
                </template>
                <template v-else>
                  این ویژگی فقط در همین دسته‌بندی استفاده شده است.
                </template>
              </p>
              <AttributeDefinitionForm
                :initial="link.attribute"
                :headers="knownHeaders"
                :busy="updating"
                :error="errorMessage(updateError)"
                @submit="saveEdit(link, $event)"
                @cancel="editingId = null"
              />
            </template>
          </div>
        </div>
      </div>

      <div class="footer">
        <span v-if="dirty" class="dirty-note">
          تغییرات ذخیره نشده‌اند.
        </span>
        <button
          @click="save"
          :disabled="saving || !dirty"
          class="btn-primary"
        >
          {{ saving ? 'در حال ذخیره...' : 'ذخیره تغییرات' }}
        </button>
      </div>
    </template>
  </div>
</template>

<script setup>
  import { ref, computed, onMounted } from 'vue';
  import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router';
  import { toast } from 'vue3-toastify';
  import BaseIcon from '@/components/common/base/base-icon.vue';
  import { usePromise } from '@/composables';
  import {
    getCategory,
    replaceCategoryAttributes,
  } from '@/services/category.service';
  import {
    getAttributes,
    getHeaders,
    createAttribute,
    updateAttribute,
    getAttributeCategories,
  } from '@/services/attribute.service';
  import { CATEGORY_TYPE } from '@/constants/category.constants';
  import {
    FILTERABLE_TYPES,
    sortAttributeLinks,
    typeLabel,
  } from '@/constants/attribute.constants';
  import AttributeDefinitionForm from './AttributeDefinitionForm.vue';

  const route = useRoute();
  const router = useRouter();

  const {
    data: category,
    loading,
    error,
    execute: fetchCategory,
  } = usePromise(getCategory);

  const {
    data: allAttributes,
    loading: attributesLoading,
    execute: fetchAttributes,
  } = usePromise(getAttributes);

  const { data: allHeaders, execute: fetchHeaders } = usePromise(getHeaders);

  const {
    loading: creating,
    error: createError,
    execute: createAttributePromise,
  } = usePromise(createAttribute);

  const {
    loading: updating,
    error: updateError,
    execute: updateAttributePromise,
  } = usePromise(updateAttribute);

  const { loading: usageLoading, execute: fetchUsage } = usePromise(
    getAttributeCategories,
  );

  const { loading: saving, execute: saveAttributes } = usePromise(
    replaceCategoryAttributes,
  );

  const errorMessage = (err) =>
    err?.data?.message?.fa ||
    err?.response?.data?.message?.fa ||
    err?.message ||
    '';

  // Categories saved before `type` existed have none; they count as final
  const isFinal = computed(
    () => (category.value?.type ?? 'final') === 'final',
  );

  // The category's attribute links in display order:
  // [{ attribute: {...definition}, required, filterable, isMain }]
  const links = ref([]);
  // Order of the attribute groups (headers); headers not listed come last
  const headerOrder = ref([]);

  // Headers in use, in display order. Ungrouped attributes ('') always come last.
  const orderedHeaders = computed(() => {
    const used = new Set(
      links.value.map((link) => link.attribute.header || '').filter(Boolean),
    );
    const listed = headerOrder.value.filter((header) => used.has(header));
    const unlisted = [...used].filter(
      (header) => !headerOrder.value.includes(header),
    );
    return [...listed, ...unlisted];
  });

  const groups = computed(() => {
    const headers = [...orderedHeaders.value];
    if (links.value.some((link) => !link.attribute.header)) headers.push('');
    return headers.map((header) => ({
      header,
      links: links.value.filter(
        (link) => (link.attribute.header || '') === header,
      ),
    }));
  });

  // What the save sends; `order` is the position inside the group, from 1
  const payload = computed(() => ({
    attributes: groups.value.flatMap((group) =>
      group.links.map((link, index) => ({
        attribute: link.attribute._id,
        required: link.required,
        filterable: link.filterable && canFilter(link),
        isMain: link.isMain,
        order: index + 1,
      })),
    ),
    headers: orderedHeaders.value,
  }));

  const savedSnapshot = ref('');
  const dirty = computed(
    () => !!category.value && JSON.stringify(payload.value) !== savedSnapshot.value,
  );

  const loadFrom = (data) => {
    const sorted = sortAttributeLinks(
      (data.attributes || []).filter((link) => link.attribute?._id),
      data.headers || [],
    );
    links.value = sorted.map((link) => ({
      attribute: link.attribute,
      required: !!link.required,
      filterable: !!link.filterable,
      isMain: !!link.isMain,
    }));
    headerOrder.value = [...(data.headers || [])];
    savedSnapshot.value = JSON.stringify(payload.value);
  };

  const canFilter = (link) => FILTERABLE_TYPES.includes(link.attribute.type);

  // Headers for the header autocomplete: the catalog's and this category's
  const knownHeaders = computed(() => [
    ...new Set([...(allHeaders.value || []), ...orderedHeaders.value]),
  ]);

  // --- Ordering ---
  const moveGroup = (index, step) => {
    const headers = [...orderedHeaders.value];
    const target = index + step;
    if (target < 0 || target >= headers.length) return;
    [headers[index], headers[target]] = [headers[target], headers[index]];
    headerOrder.value = headers;
  };

  const moveLink = (group, index, step) => {
    const a = group.links[index];
    const b = group.links[index + step];
    if (!a || !b) return;
    const list = [...links.value];
    const ia = list.indexOf(a);
    const ib = list.indexOf(b);
    [list[ia], list[ib]] = [list[ib], list[ia]];
    links.value = list;
  };

  // --- Adding ---
  const adding = ref(false);
  const creatingNew = ref(false);
  const search = ref('');

  const openAdd = () => {
    editingId.value = null;
    adding.value = true;
    creatingNew.value = false;
    search.value = '';
    if (!allAttributes.value) fetchAttributes();
    if (!allHeaders.value) fetchHeaders();
  };

  const closeAdd = () => {
    adding.value = false;
    creatingNew.value = false;
  };

  // Catalog attributes this category doesn't have yet, filtered by the search
  const catalogResults = computed(() => {
    const used = new Set(links.value.map((link) => link.attribute._id));
    const query = search.value.trim().toLowerCase();
    return (allAttributes.value || [])
      .filter((attribute) => !used.has(attribute._id))
      .filter(
        (attribute) =>
          !query ||
          attribute.key.toLowerCase().includes(query) ||
          (attribute.label || '').toLowerCase().includes(query) ||
          (attribute.code || '').toLowerCase().includes(query),
      )
      .slice(0, 50);
  });

  // Added at the end of its group, with every setting off
  const addLink = (attribute) => {
    if (links.value.some((link) => link.attribute._id === attribute._id)) return;
    links.value.push({
      attribute,
      required: false,
      filterable: false,
      isMain: false,
    });
    closeAdd();
  };

  const createAndAdd = async (fields) => {
    const created = await createAttributePromise(fields);
    if (!created) return; // error shown in the form
    allAttributes.value = [created, ...(allAttributes.value || [])];
    addLink(created);
  };

  const removeLink = (link) => {
    links.value = links.value.filter((item) => item !== link);
    if (editingId.value === link.attribute._id) editingId.value = null;
  };

  // --- Editing an attribute definition ---
  const editingId = ref(null);
  const otherUsages = ref([]);

  const startEdit = async (link) => {
    closeAdd();
    editingId.value = link.attribute._id;
    otherUsages.value = [];
    if (!allHeaders.value) fetchHeaders();
    const usages = await fetchUsage(link.attribute._id);
    otherUsages.value = (usages || []).filter(
      (usage) => usage._id !== route.params.id,
    );
  };

  const saveEdit = async (link, fields) => {
    const updated = await updateAttributePromise(link.attribute._id, fields);
    if (!updated) return; // error shown in the form
    link.attribute = updated;
    // A type that can't be filtered is no longer filterable (the server does the same)
    if (!canFilter(link)) link.filterable = false;
    if (allAttributes.value) {
      allAttributes.value = allAttributes.value.map((attribute) =>
        attribute._id === updated._id ? updated : attribute,
      );
    }
    editingId.value = null;
    toast.success('ویژگی ذخیره شد.');
  };

  // --- Saving the category's list ---
  const save = async () => {
    const { attributes, headers } = payload.value;
    const updated = await saveAttributes(route.params.id, attributes, headers);
    if (!updated) return; // error handled by usePromise
    category.value = updated;
    loadFrom(updated);
    toast.success('ویژگی‌های دسته‌بندی با موفقیت ذخیره شد.');
  };

  onBeforeRouteLeave(() => {
    if (!dirty.value) return true;
    return window.confirm('تغییرات ذخیره نشده‌اند. از این صفحه خارج می‌شوید؟');
  });

  const goBack = () => {
    router.push({ name: 'categories' });
  };

  onMounted(async () => {
    fetchAttributes();
    await fetchCategory(route.params.id);
    if (category.value) loadFrom(category.value);
  });
</script>

<style scoped>
  .category-attributes {
    padding: 24px;
    max-width: 1100px;
    margin: 0 auto;
  }

  .header {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 24px;
  }

  .header h2 {
    margin: 0;
    font-size: 22px;
    font-weight: 600;
  }

  .btn-back {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 8px 14px;
    background: #e5e7eb;
    color: #374151;
    border: none;
    border-radius: 6px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 500;
  }

  .btn-back:hover {
    background: #d1d5db;
  }

  .back-icon {
    width: 18px;
    height: 18px;
  }

  .card {
    display: flex;
    flex-direction: column;
    gap: 12px;
    background: white;
    border: 1px solid #e5e7eb;
    border-radius: 10px;
    padding: 20px;
  }

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .card-header h3 {
    margin: 0;
    font-size: 18px;
    font-weight: 600;
  }

  .hint {
    margin: 0;
    font-size: 13px;
    color: #6b7280;
    line-height: 1.7;
  }

  .empty {
    padding: 28px 16px;
    text-align: center;
    color: #6b7280;
    background: #f9fafb;
    border: 1px dashed #d1d5db;
    border-radius: 8px;
  }

  .add-panel {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .add-search {
    display: flex;
    gap: 8px;
  }

  .add-search input {
    flex: 1;
    padding: 7px 10px;
    border: 1px solid #d1d5db;
    border-radius: 6px;
    font-size: 13px;
  }

  .add-search input:focus {
    outline: none;
    border-color: #3b82f6;
  }

  .catalog-list {
    display: flex;
    flex-direction: column;
    max-height: 300px;
    overflow-y: auto;
    border: 1px solid #e5e7eb;
    border-radius: 8px;
  }

  .catalog-empty {
    padding: 12px 14px;
    font-size: 13px;
    color: #6b7280;
  }

  .catalog-option {
    display: grid;
    grid-template-columns: 1.2fr 1.5fr 0.8fr 1fr auto;
    gap: 12px;
    align-items: center;
    padding: 10px 14px;
    border: none;
    border-bottom: 1px solid #f3f4f6;
    background: white;
    font-size: 13px;
    text-align: start;
    cursor: pointer;
  }

  .catalog-option:hover {
    background: #f3f4f6;
  }

  .group {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
    border: 1px solid #e5e7eb;
    border-radius: 8px;
  }

  .group-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .group-header h4 {
    margin: 0;
    font-size: 15px;
    font-weight: 600;
  }

  .attribute-row {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px 12px;
    background: #f9fafb;
    border: 1px solid #e5e7eb;
    border-radius: 8px;
  }

  .attribute-main {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .attribute-info {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
  }

  .attribute-title {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    font-size: 14px;
  }

  .order-number {
    min-width: 22px;
    height: 22px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    background: #e5e7eb;
    font-size: 12px;
  }

  .attribute-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .value-mono {
    font-family: monospace;
    font-size: 12px;
    color: #374151;
  }

  .muted {
    font-size: 12px;
    color: #6b7280;
  }

  .badge {
    font-size: 12px;
    padding: 2px 10px;
    border-radius: 999px;
    background: #e5e7eb;
    color: #374151;
  }

  .badge-type {
    background: #dbeafe;
    color: #1e40af;
  }

  .badge-off {
    background: #fee2e2;
    color: #991b1b;
  }

  .badge-bank {
    background: #ede9fe;
    color: #5b21b6;
  }

  .settings {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .checkbox-inline {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    color: #374151;
    cursor: pointer;
    white-space: nowrap;
  }

  .checkbox-inline.disabled {
    color: #9ca3af;
    cursor: not-allowed;
  }

  .row-actions {
    display: flex;
    gap: 8px;
  }

  .move-buttons {
    display: flex;
    gap: 4px;
  }

  .move-buttons.vertical {
    flex-direction: column;
  }

  .btn-move {
    width: 26px;
    height: 22px;
    border: 1px solid #d1d5db;
    border-radius: 4px;
    background: white;
    font-size: 10px;
    color: #374151;
    cursor: pointer;
  }

  .btn-move:disabled {
    opacity: 0.35;
    cursor: default;
  }

  .usage-note {
    margin: 0;
    font-size: 12px;
    color: #92400e;
  }

  .btn-primary {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 10px 20px;
    background: #3b82f6;
    color: white;
    border: none;
    border-radius: 6px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 500;
  }

  .btn-primary:hover {
    background: #2563eb;
  }

  .btn-primary:disabled {
    background: #9ca3af;
    cursor: not-allowed;
  }

  .btn-secondary {
    padding: 10px 20px;
    background: #e5e7eb;
    color: #374151;
    border: none;
    border-radius: 6px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 500;
  }

  .btn-secondary:hover {
    background: #d1d5db;
  }

  .btn-sm,
  .btn-primary.btn-sm,
  .btn-secondary.btn-sm {
    padding: 6px 12px;
    font-size: 13px;
    height: 32px;
    white-space: nowrap;
  }

  .btn-secondary.btn-delete {
    background: var(--palette-error);
    color: white;
  }

  .footer {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 16px;
    margin-top: 24px;
  }

  .dirty-note {
    font-size: 13px;
    color: #92400e;
  }

  .loading,
  .error,
  .notice {
    padding: 20px;
    text-align: center;
    border-radius: 8px;
  }

  .loading {
    background: #f3f4f6;
    color: #6b7280;
  }

  .error {
    background: #fee2e2;
    color: #991b1b;
  }

  .notice {
    background: #fef3c7;
    color: #92400e;
  }

  @media (max-width: 760px) {
    .attribute-main {
      flex-wrap: wrap;
    }

    .settings {
      flex-direction: row;
      flex-wrap: wrap;
      gap: 12px;
    }

    .catalog-option {
      grid-template-columns: 1fr 1fr;
    }

    .footer {
      flex-direction: column-reverse;
      align-items: stretch;
    }
  }
</style>
