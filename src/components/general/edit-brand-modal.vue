<template>
  <DialogSheet
    v-model="isOpen"
    title="ویرایش برند"
    width="640px"
    sheet-height="85vh"
  >
    <div class="edit-brand">
      <div class="edit-brand__logo-row">
        <button
          type="button"
          class="edit-brand__logo"
          :class="{ 'edit-brand__logo--empty': !hasLogo }"
          :disabled="isUploading"
          title="تغییر لوگو"
          @click="logoInput?.click()"
        >
          <img
            v-if="hasLogo"
            :src="logo"
            alt="لوگو برند"
            @error="logoFailed = true"
          />
          <span v-else>بدون لوگو</span>
          <span v-if="isUploading" class="edit-brand__logo-loading">
            در حال آپلود...
          </span>
          <span v-else class="edit-brand__logo-edit" aria-hidden="true">
            <BaseIcon iconName="edit" />
          </span>
        </button>
        <button
          v-if="logo && !isUploading"
          type="button"
          class="edit-brand__link edit-brand__link--danger"
          @click="logo = ''"
        >
          حذف لوگو
        </button>
        <input
          ref="logoInput"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          class="edit-brand__hidden"
          @change="onLogoSelected"
        />
      </div>

      <div class="edit-brand__field">
        <BaseLabel label="عنوان فارسی" required />
        <BaseTextInput
          name="editBrandTitleFa"
          variant="outlined"
          v-model="titleFa"
          placeholder="عنوان فارسی برند"
          :isError="!!titleFaError"
          :hint="titleFaError"
        />
      </div>

      <div class="edit-brand__field">
        <BaseLabel label="عنوان انگلیسی" />
        <BaseTextInput
          dir="ltr"
          name="editBrandTitleEn"
          variant="outlined"
          v-model="titleEn"
          placeholder="English title"
          hint="با تغییر عنوان انگلیسی، شناسه (slug) برند هم تغییر می‌کند."
        />
      </div>

      <div class="edit-brand__field">
        <BaseLabel label="دسته‌بندی‌ها" />
        <div v-if="selectedCategories.length" class="edit-brand__chips">
          <span
            v-for="category in selectedCategories"
            :key="category.id"
            class="edit-brand__chip"
          >
            {{ category.label }}
            <button
              type="button"
              class="edit-brand__chip-remove"
              aria-label="حذف دسته‌بندی"
              @click="toggleCategory(category.id)"
            >
              ×
            </button>
          </span>
        </div>
        <span v-else class="edit-brand__hint">
          هیچ دسته‌بندی‌ای انتخاب نشده است.
        </span>

        <input
          v-model="categorySearch"
          type="text"
          class="edit-brand__search"
          placeholder="جستجوی دسته‌بندی نهایی..."
        />
        <div class="edit-brand__categories">
          <span v-if="categoriesLoading" class="edit-brand__hint">
            در حال بارگذاری دسته‌بندی‌ها...
          </span>
          <label
            v-for="category in filteredCategories"
            v-else
            :key="category.id"
            class="edit-brand__category"
          >
            <input
              type="checkbox"
              :checked="categoryIds.includes(category.id)"
              @change="toggleCategory(category.id)"
            />
            {{ category.label }}
          </label>
          <span
            v-if="!categoriesLoading && !filteredCategories.length"
            class="edit-brand__hint"
          >
            دسته‌بندی‌ای پیدا نشد.
          </span>
        </div>
        <span class="edit-brand__hint">
          برند فقط به دسته‌بندی‌های نهایی اضافه می‌شود.
        </span>
      </div>

      <label class="edit-brand__checkbox">
        <input v-model="isActive" type="checkbox" />
        فعال
      </label>
    </div>

    <template #footer>
      <div class="edit-brand__footer">
        <BaseButton variant="outlined" size="small" @click="isOpen = false">
          انصراف
        </BaseButton>
        <BaseButton
          variant="filled"
          size="small"
          :isLoading="isSubmitting"
          :disabled="isUploading"
          @click="submit"
        >
          ذخیره تغییرات
        </BaseButton>
      </div>
    </template>
  </DialogSheet>
</template>

<script setup>
  import { computed, ref, watch } from 'vue';
  import { useField } from 'vee-validate';
  import { toast } from 'vue3-toastify';

  import BaseButton from '@/components/common/base/base-button.vue';
  import BaseIcon from '@/components/common/base/base-icon.vue';
  import BaseLabel from '@/components/common/base/base-label.vue';
  import BaseTextInput from '@/components/common/base/base-text-input.vue';
  import DialogSheet from '@/components/general/dialog-sheet.vue';
  import { usePromise } from '@/composables';
  import { uploadFile } from '@/services/upload.service';
  import { updateBrand } from '@/services/brand.service';
  import { getCategoryTree } from '@/services/category.service';

  const props = defineProps({
    modelValue: { type: Boolean, required: true },
    // The brand being edited (categories populated as { _id, titleFa })
    brand: { type: Object, default: null },
  });

  const emit = defineEmits(['update:modelValue', 'saved']);

  const isOpen = computed({
    get: () => props.modelValue,
    set: (value) => emit('update:modelValue', value),
  });

  const {
    value: titleFa,
    errorMessage: titleFaError,
    resetField: resetTitleFa,
    validate: validateTitleFa,
  } = useField('editBrandTitleFa', 'required', {
    initialValue: '',
    label: 'عنوان فارسی',
  });
  const titleEn = ref('');
  const isActive = ref(true);
  const categoryIds = ref([]);

  // ---------- logo

  const MAX_IMAGE_SIZE = 2 * 1024 * 1024;
  const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  const logo = ref('');
  const logoFailed = ref(false);
  const logoInput = ref(null);
  const hasLogo = computed(() => !!logo.value && !logoFailed.value);

  watch(logo, () => {
    logoFailed.value = false;
  });

  const { execute: executeUpload, loading: isUploading } = usePromise(
    uploadFile,
    {
      throwOnError: false,
      onError: async (err) => {
        console.error('Failed to upload brand logo:', err);
        toast.error('خطا در آپلود تصویر');
      },
    },
  );

  async function onLogoSelected(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error('فقط JPG, PNG, WebP مجاز است');
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      toast.error('حجم تصویر باید کمتر از 2 مگابایت باشد.');
      return;
    }

    const formData = new FormData();
    formData.append('images', file);
    formData.append('dir', 'brand');

    const result = await executeUpload(formData);
    if (result?.images?.[0]) logo.value = result.images[0];
  }

  // ---------- categories (final ones only, labelled with their path)

  const {
    data: categoryTree,
    loading: categoriesLoading,
    execute: loadCategories,
  } = usePromise(getCategoryTree);
  const categorySearch = ref('');

  const finalCategories = computed(() => {
    const result = [];
    const walk = (nodes, path) => {
      for (const node of nodes ?? []) {
        const label = [...path, node.titleFa].join(' › ');
        if (node.type === 'final' || (!node.type && !node.children?.length)) {
          result.push({ id: node._id, label });
        }
        walk(node.children, [...path, node.titleFa]);
      }
    };
    walk(categoryTree.value, []);
    return result;
  });

  // Labels of the brand's own categories, for those not (yet) in the tree
  const brandCategoryLabels = computed(() =>
    Object.fromEntries(
      (props.brand?.categories ?? [])
        .filter((category) => category && typeof category === 'object')
        .map((category) => [category._id, category.titleFa]),
    ),
  );

  const selectedCategories = computed(() =>
    categoryIds.value.map((id) => ({
      id,
      label:
        finalCategories.value.find((category) => category.id === id)?.label ||
        brandCategoryLabels.value[id] ||
        id,
    })),
  );

  const filteredCategories = computed(() => {
    const keyword = categorySearch.value.trim();
    return keyword
      ? finalCategories.value.filter((category) =>
          category.label.includes(keyword),
        )
      : finalCategories.value;
  });

  function toggleCategory(id) {
    categoryIds.value = categoryIds.value.includes(id)
      ? categoryIds.value.filter((item) => item !== id)
      : [...categoryIds.value, id];
  }

  // ---------- open / submit

  watch(
    isOpen,
    (open) => {
      if (!open || !props.brand) return;
      const brand = props.brand;
      resetTitleFa({ value: brand.titleFa ?? '' });
      titleEn.value = brand.titleEn ?? '';
      isActive.value = brand.isActive !== false;
      logo.value = typeof brand.logo === 'string' ? brand.logo : '';
      categoryIds.value = (brand.categories ?? [])
        .map((category) => category?._id ?? category)
        .filter(Boolean);
      categorySearch.value = '';
      if (!categoryTree.value) loadCategories();
    },
    { immediate: true },
  );

  const { execute: executeUpdate, loading: isSubmitting } =
    usePromise(updateBrand);

  async function submit() {
    const { valid } = await validateTitleFa();
    if (!valid) return;

    const saved = await executeUpdate(props.brand._id || props.brand.id, {
      titleFa: titleFa.value.trim(),
      titleEn: titleEn.value.trim(),
      logo: logo.value || '',
      categories: categoryIds.value,
      isActive: isActive.value,
    });
    // error toast handled by the http interceptor
    if (!saved) return;

    toast.success('برند با موفقیت ویرایش شد');
    emit('saved', saved);
    isOpen.value = false;
  }
</script>

<style lang="scss" scoped>
  .edit-brand {
    @include stack(4);

    &__logo-row {
      @include flex(column, $align: center);
      gap: space(2);
    }

    &__logo {
      position: relative;
      width: 120px;
      height: 120px;
      padding: 0;
      border: 1px solid var(--palette-border-20);
      border-radius: $control-radius;
      background-color: var(--palette-container-background);
      overflow: hidden;
      cursor: pointer;
      @include typography(body-small);
      color: var(--palette-text-on-main-40);
      @include flex($align: center, $justify: center);

      &:hover:not(:disabled) {
        border-color: var(--palette-primary);
      }

      &:disabled {
        cursor: progress;
      }

      &--empty {
        border-style: dashed;
      }

      img {
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
    }

    &__logo-edit {
      position: absolute;
      bottom: space(1);
      left: space(1);
      width: $inline-control-size;
      height: $inline-control-size;
      border-radius: $radius-1x;
      background-color: var(--palette-primary);
      color: #ffffff;
      @include flex($align: center, $justify: center);

      :deep(svg) {
        width: 16px;
        height: 16px;
      }
    }

    &__logo-loading {
      position: absolute;
      inset: 0;
      background-color: var(--palette-surface);
      color: var(--palette-text-on-main-20);
      @include flex($align: center, $justify: center);
    }

    &__link {
      @include button;

      &--danger {
        @include button-text(error);
      }
    }

    &__hidden {
      display: none;
    }

    &__field {
      width: 100%;
      @include stack(1.5);
    }

    &__chips {
      @include row(2);
    }

    &__chip {
      @include badge(primary);
      padding-inline-end: 0;
    }

    &__chip-remove {
      @include inline-button;
    }

    &__search {
      @include field;
    }

    &__categories {
      max-height: 220px;
      padding: space(3);
      overflow-y: auto;
      border: 1px solid var(--palette-border-20);
      border-radius: $control-radius;
      @include stack(2);
    }

    &__category,
    &__checkbox {
      @include checkbox-label;
    }

    &__hint {
      @include typography(body-small);
      color: var(--palette-text-on-main-40);
    }

    &__footer {
      width: 100%;
      @include flex($align: center, $justify: flex-end);
      gap: space(2);
    }
  }
</style>
