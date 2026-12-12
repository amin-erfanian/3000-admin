<template>
  <div v-if="show" class="modal-overlay" @click.self="$emit('close')">
    <div class="modal">
      <div class="modal-header">
        <h3>{{ modalTitle }}</h3>
        <button @click="$emit('close')" class="btn-close">&times;</button>
      </div>

      <div class="modal-body">
        <div class="category-image">
          <button
            type="button"
            class="category-image__box"
            :class="{ 'category-image__box--empty': !hasImage }"
            :disabled="isUploading"
            title="تغییر تصویر"
            @click="openImagePicker"
          >
            <img
              v-if="hasImage"
              :src="image"
              alt="تصویر دسته‌بندی"
              class="category-image__img"
              @error="imageFailed = true"
            />
            <span v-else class="category-image__placeholder">
              <svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2Zm0 16H5V5h14v14Zm-5.04-6.71-2.75 3.54-1.96-2.36L6.5 17h11l-3.54-4.71Z"
                />
              </svg>
              بدون تصویر
            </span>

            <span v-if="isUploading" class="category-image__loading">
              در حال آپلود...
            </span>
            <span v-else class="category-image__edit" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="16" height="16">
                <path
                  fill="currentColor"
                  d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25ZM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83Z"
                />
              </svg>
            </span>
          </button>

          <button
            v-if="image && !isUploading"
            type="button"
            class="category-image__remove"
            @click="image = ''"
          >
            حذف تصویر
          </button>

          <input
            ref="imageInput"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            class="category-image__input"
            @change="onImageSelected"
          />
        </div>

        <div class="form-grid">
          <BaseTextInput
            class="form-grid__field"
            name="titleFa"
            label="عنوان فارسی"
            :required="true"
            placeholder="عنوان فارسی"
            variant="outlined"
            v-model="titleFa"
            :hint="showErrors ? titleFaError : ''"
            :isError="showErrors && !!titleFaError"
          />

          <BaseTextInput
            class="form-grid__field"
            name="titleEn"
            label="عنوان انگلیسی"
            placeholder="English title"
            variant="outlined"
            direction="ltr"
            v-model="titleEn"
            :hint="showErrors ? titleEnError : ''"
            :isError="showErrors && !!titleEnError"
          />

          <BaseTextInput
            class="form-grid__field"
            name="slug"
            label="اسلاگ"
            :required="true"
            placeholder="slug-example"
            variant="outlined"
            direction="ltr"
            v-model="slug"
            :hint="showErrors ? slugError : ''"
            :isError="showErrors && !!slugError"
          />

          <BaseTextInput
            class="form-grid__field"
            name="commission"
            label="کمیسیون (%)"
            placeholder="0"
            variant="outlined"
            direction="ltr"
            isNumber
            v-model="commission"
            :hint="showErrors ? commissionError : ''"
            :isError="showErrors && !!commissionError"
          />

          <div class="form-grid__field type-field">
            <BaseLabel label="نوع دسته‌بندی" />
            <BaseSelect
              v-model="typeOption"
              :options="CATEGORY_TYPE_OPTIONS"
              option-label="name"
              option-value="value"
              label="نوع دسته‌بندی"
            />
            <p class="type-field__hint">
              {{ CATEGORY_TYPE[typeOption?.value]?.hint }}
            </p>
          </div>

          <BaseTextInput
            class="form-grid__field"
            name="order"
            label="ترتیب نمایش"
            placeholder="0"
            variant="outlined"
            direction="ltr"
            isNumber
            v-model="order"
            hint="عدد کوچک‌تر بالاتر نمایش داده می‌شود"
          />

          <div class="form-grid__field form-grid__field--full public-ids">
            <BaseLabel label="شناسه‌های عمومی" />

            <div
              v-for="(publicId, index) in publicIds"
              :key="index"
              class="public-ids__row"
            >
              <BaseTextInput
                class="public-ids__input"
                :name="`publicId-${index}`"
                :placeholder="`شناسه عمومی ${index + 1}`"
                variant="outlined"
                direction="ltr"
                isNumber
                v-model="publicId.id"
                :isError="
                  showErrors && isPublicIdIncomplete(publicId) && !publicId.id
                "
              />

              <BaseTextInput
                class="public-ids__input"
                :name="`publicIdDescription-${index}`"
                placeholder="توضیحات"
                variant="outlined"
                v-model="publicId.description"
                :isError="
                  showErrors &&
                  isPublicIdIncomplete(publicId) &&
                  !publicId.description.trim()
                "
              />

              <button
                v-if="publicIds.length > 1"
                type="button"
                class="btn-icon btn-icon--remove"
                title="حذف"
                @click="removePublicId(index)"
              >
                &times;
              </button>

              <button
                v-if="index === publicIds.length - 1"
                type="button"
                class="btn-icon btn-icon--add"
                :disabled="!allPublicIdsValid"
                :title="
                  allPublicIdsValid
                    ? 'افزودن شناسه جدید'
                    : 'ابتدا شناسه‌های فعلی را کامل کنید'
                "
                @click="addPublicId"
              >
                +
              </button>
            </div>
          </div>

          <div class="form-grid__field form-grid__field--full checkbox">
            <label>
              <input v-model="isActive" type="checkbox" />
              فعال
            </label>
          </div>
        </div>

        <div v-if="modalError" class="error">{{ modalError }}</div>
      </div>

      <div class="modal-footer">
        <button @click="$emit('close')" class="btn-secondary">انصراف</button>
        <button
          @click="handleSubmit"
          :disabled="submitting || isUploading"
          class="btn-primary"
        >
          {{ submitting ? 'در حال ذخیره...' : 'ذخیره' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { ref, computed, watch } from 'vue';
  import { useForm, useField } from 'vee-validate';
  import { toast } from 'vue3-toastify';
  import { usePromise } from '@/composables';
  import { uploadFile } from '@/services/upload.service';
  import BaseTextInput from '@/components/common/base/base-text-input.vue';
  import BaseLabel from '@/components/common/base/base-label.vue';
  import BaseSelect from '@/components/common/base/base-select.vue';
  import { createCategory, updateCategory } from '@/services/category.service';
  import {
    CATEGORY_TYPE,
    CATEGORY_TYPE_OPTIONS,
    DEFAULT_CATEGORY_TYPE,
  } from '@/constants/category.constants';

  const props = defineProps({
    show: { type: Boolean, default: false },
    // The category being edited, or null when creating
    category: { type: Object, default: null },
    // Parent category id when adding a sub-category, otherwise null
    parentId: { type: String, default: null },
  });

  const emit = defineEmits(['close', 'saved']);

  const isEditMode = computed(() => !!props.category);
  const isAddingSubCategory = computed(
    () => !props.category && !!props.parentId,
  );

  const modalTitle = computed(() => {
    if (isEditMode.value) return 'ویرایش دسته‌بندی';
    if (isAddingSubCategory.value) return 'افزودن زیر دسته‌بندی';
    return 'افزودن دسته‌بندی جدید';
  });

  const { validate } = useForm();

  const { value: titleFa, errorMessage: titleFaError } = useField(
    'titleFa',
    'required|persianCharacter',
    { label: 'عنوان فارسی' },
  );

  const { value: titleEn, errorMessage: titleEnError } = useField(
    'titleEn',
    'passwordEnglish',
    { label: 'عنوان انگلیسی' },
  );

  const { value: slug, errorMessage: slugError } = useField(
    'slug',
    'required|slug',
    { label: 'اسلاگ' },
  );

  const { value: commission, errorMessage: commissionError } = useField(
    'commission',
    'between:0,100',
    { label: 'کمیسیون' },
  );

  const isActive = ref(true);
  // BaseSelect holds the whole option ({ name, value })
  const findTypeOption = (type) =>
    CATEGORY_TYPE_OPTIONS.find(
      (option) => option.value === (type || DEFAULT_CATEGORY_TYPE),
    );
  const typeOption = ref(findTypeOption());
  // The input works with strings; converted to a number in the payload
  const order = ref('0');
  const createEmptyPublicId = () => ({ id: '', description: '' });
  const publicIds = ref([createEmptyPublicId()]);
  const showErrors = ref(false);
  const submitting = ref(false);
  const modalError = ref(null);

  // A public id is valid when its id is a non-empty string of digits and it
  // has a description. `BaseTextInput` with `isNumber` already strips
  // non-digits, so the only invalid state for the id is an empty value.
  const isPublicIdValid = ({ id, description }) =>
    /^\d+$/.test(id) && !!description.trim();
  const isPublicIdEmpty = ({ id, description }) => !id && !description.trim();
  // Fully empty rows are ignored on submit; half-filled ones block it.
  const isPublicIdIncomplete = (publicId) =>
    !isPublicIdValid(publicId) && !isPublicIdEmpty(publicId);
  const allPublicIdsValid = computed(() =>
    publicIds.value.every(isPublicIdValid),
  );

  // Category image: uploaded as soon as it is picked, saved with the form
  const MAX_IMAGE_SIZE = 2 * 1024 * 1024;
  const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  const image = ref('');
  const imageFailed = ref(false);
  const imageInput = ref(null);
  const hasImage = computed(() => !!image.value && !imageFailed.value);

  watch(image, () => {
    imageFailed.value = false;
  });

  const { execute: executeUpload, loading: isUploading } = usePromise(
    uploadFile,
    {
      throwOnError: false,
      onError: async (err) => {
        console.error('Failed to upload category image:', err);
        toast.error('خطا در آپلود تصویر');
      },
    },
  );

  const openImagePicker = () => {
    if (!isUploading.value) imageInput.value?.click();
  };

  const onImageSelected = async (e) => {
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
    formData.append('dir', 'category');

    const result = await executeUpload(formData);
    if (result?.images?.[0]) image.value = result.images[0];
  };

  const addPublicId = () => {
    if (!allPublicIdsValid.value) return;
    publicIds.value.push(createEmptyPublicId());
  };

  const removePublicId = (index) => {
    publicIds.value.splice(index, 1);
  };

  // Initialize the fields each time the modal is opened, so they reflect
  // the current category / parent context.
  watch(
    () => props.show,
    (visible) => {
      if (!visible) return;
      showErrors.value = false;
      modalError.value = null;

      if (props.category) {
        titleFa.value = props.category.titleFa ?? '';
        titleEn.value = props.category.titleEn ?? '';
        slug.value = props.category.slug ?? '';
        commission.value = props.category.commission ?? 0;
        typeOption.value = findTypeOption(props.category.type);
        order.value = String(props.category.order ?? 0);
        isActive.value = props.category.isActive;
        image.value = props.category.image || '';
        publicIds.value =
          props.category.publicIds?.length > 0
            ? props.category.publicIds.map(({ id, description }) => ({
                id,
                description,
              }))
            : [createEmptyPublicId()];
      } else {
        titleFa.value = '';
        titleEn.value = '';
        slug.value = '';
        commission.value = 0;
        typeOption.value = findTypeOption();
        order.value = '0';
        isActive.value = true;
        image.value = '';
        publicIds.value = [createEmptyPublicId()];
      }
    },
  );

  const buildCategoryPayload = () => ({
    titleFa: titleFa.value,
    titleEn: titleEn.value || '',
    slug: slug.value,
    parent: isEditMode.value
      ? props.category.parent || null
      : isAddingSubCategory.value
      ? props.parentId || null
      : null,
    type: typeOption.value?.value || DEFAULT_CATEGORY_TYPE,
    order: Number(order.value) || 0,
    image: image.value || '',
    // Not editable in the form; preserve it on edit.
    returnReasonAlert: isEditMode.value
      ? props.category.returnReasonAlert || ''
      : '',
    commission: Number(commission.value) || 0,
    isActive: isActive.value,
    publicIds: publicIds.value
      .filter(isPublicIdValid)
      .map(({ id, description }) => ({ id, description: description.trim() })),
  });

  const handleSubmit = async () => {
    showErrors.value = true;
    modalError.value = null;

    const { valid } = await validate();
    if (!valid) return;

    if (publicIds.value.some(isPublicIdIncomplete)) {
      modalError.value = 'شناسه و توضیحات هر شناسه عمومی را کامل کنید.';
      return;
    }

    if (isAddingSubCategory.value && !props.parentId) {
      modalError.value = 'شناسه دسته‌بندی والد الزامی است.';
      return;
    }

    submitting.value = true;

    try {
      const payload = buildCategoryPayload();
      if (isEditMode.value) {
        await updateCategory(props.category._id, payload);
      } else {
        await createCategory(payload);
      }

      emit('saved');
    } catch (err) {
      modalError.value = err.response?.data?.message?.fa || err.message;
    } finally {
      submitting.value = false;
    }
  };
</script>

<style scoped lang="scss">
  .modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
  }

  .modal {
    background: white;
    border-radius: 12px;
    width: 90%;
    max-width: 720px;
    max-height: 90vh;
    overflow: auto;
    box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
  }

  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 20px 24px;
    border-bottom: 1px solid #e5e7eb;
  }

  .modal-header h3 {
    margin: 0;
    font-size: 18px;
    font-weight: 600;
  }

  .modal-body {
    padding: 24px;
  }

  .modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    padding: 16px 24px;
    border-top: 1px solid #e5e7eb;
  }

  .category-image {
    @include flex(column);
    align-items: center;
    gap: 8px;
    margin-bottom: 24px;

    &__box {
      position: relative;
      width: 120px;
      height: 120px;
      padding: 0;
      border: 1px solid #e5e7eb;
      border-radius: 12px;
      background: #f9fafb;
      overflow: hidden;
      cursor: pointer;
      transition: border-color 0.2s;

      &:hover:not(:disabled) {
        border-color: #3b82f6;
      }

      &:disabled {
        cursor: progress;
      }

      &--empty {
        border-style: dashed;
        border-color: #d1d5db;
      }
    }

    &__img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    &__placeholder {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 6px;
      font-size: 12px;
      color: #9ca3af;
    }

    &__edit {
      position: absolute;
      bottom: 6px;
      left: 6px;
      width: 28px;
      height: 28px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      background: #3b82f6;
      color: white;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.15);
    }

    &__loading {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(255, 255, 255, 0.8);
      font-size: 12px;
      color: #374151;
    }

    &__remove {
      padding: 0;
      background: none;
      border: none;
      font-size: 12px;
      color: #dc2626;
      cursor: pointer;

      &:hover {
        text-decoration: underline;
      }
    }

    &__input {
      display: none;
    }
  }

  .form-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 24px 20px;
  }

  .form-grid__field--full {
    grid-column: 1 / -1;
  }

  .checkbox {
    display: flex;
    align-items: center;
  }

  .checkbox label {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    font-size: 14px;
    font-weight: 500;
    color: #374151;
    cursor: pointer;
  }

  .checkbox input[type='checkbox'] {
    width: 18px;
    height: 18px;
    cursor: pointer;
  }

  .btn-primary {
    display: flex;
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
    transition: background 0.2s;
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
    transition: background 0.2s;
  }

  .btn-secondary:hover {
    background: #d1d5db;
  }

  .btn-close {
    background: none;
    border: none;
    font-size: 28px;
    cursor: pointer;
    color: #6b7280;
    padding: 0;
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .btn-close:hover {
    color: #374151;
  }

  .type-field {
    @include flex(column);
    gap: 8px;

    &__hint {
      margin: 0;
      font-size: 12px;
      color: #6b7280;
    }
  }

  .public-ids {
    @include flex(column);
    gap: 12px;

    &__row {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 12px;
    }

    &__input {
      flex: 1;
      min-width: 0;
    }
  }

  .btn-icon {
    flex-shrink: 0;
    width: 38px;
    height: 38px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    border-radius: 6px;
    cursor: pointer;
    font-size: 22px;
    line-height: 1;
    transition: background 0.2s;
  }

  .btn-icon--add {
    background: #3b82f6;
    color: white;
  }

  .btn-icon--add:hover:not(:disabled) {
    background: #2563eb;
  }

  .btn-icon--add:disabled {
    background: #9ca3af;
    color: white;
    cursor: not-allowed;
  }

  .btn-icon--remove {
    background: #fee2e2;
    color: #991b1b;
  }

  .btn-icon--remove:hover {
    background: #fecaca;
  }

  .error {
    background: #fee2e2;
    color: #991b1b;
    margin-top: 16px;
    padding: 12px 16px;
    text-align: center;
    border-radius: 8px;
  }

  @media (max-width: 600px) {
    .form-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
