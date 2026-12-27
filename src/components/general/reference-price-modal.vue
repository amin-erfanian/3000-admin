<template>
  <BaseModal v-model="showModal" title="ویرایش قیمت مرجع" width="480px">
    <div class="reference-price-modal">
      <div class="reference-price-modal__current">
        <span class="reference-price-modal__label">قیمت مرجع فعلی</span>
        <span class="reference-price-modal__value">
          {{ formatPrice(product.referencePrice) }} ریال
        </span>
      </div>

      <div class="reference-price-modal__field">
        <div class="reference-price-modal__row">
          <label
            class="reference-price-modal__label"
            :for="`reference-price-modal-${productId}`"
          >
            قیمت مرجع جدید (ریال)
          </label>
          <div class="reference-price-modal__input">
            <BaseNumberInput
              v-model="newPrice"
              :name="`reference-price-modal-${productId}`"
              separator
            />
          </div>
        </div>
      </div>

      <div class="reference-price-modal__actions">
        <BaseButton variant="outlined" @click="closeModal">انصراف</BaseButton>
        <BaseButton
          :disabled="!newPrice"
          :is-loading="loading"
          @click="submitPrice"
        >
          ثبت قیمت مرجع
        </BaseButton>
      </div>
    </div>
  </BaseModal>
</template>

<script setup>
  import { computed, ref, watch } from 'vue';
  import { toast } from 'vue3-toastify';
  import { usePromise } from '@/composables';
  import { updateReferencePrice } from '@/services/product.service';
  import BaseModal from '@/components/common/base/base-modal.vue';
  import BaseButton from '@/components/common/base/base-button.vue';
  import BaseNumberInput from '@/components/common/base/base-number-input.vue';

  const showModal = defineModel({ default: false });

  const props = defineProps({
    product: {
      type: Object,
      required: true,
    },
  });

  const emit = defineEmits(['updated']);

  const newPrice = ref('');

  const { loading, isRejected, execute } = usePromise(updateReferencePrice);

  const productId = computed(() => props.product._id || props.product.id);

  const formatPrice = (value) => (Number(value) || 0).toLocaleString('fa-IR');

  const closeModal = () => {
    showModal.value = false;
  };

  watch(showModal, (isOpen) => {
    if (isOpen) return;
    newPrice.value = '';
  });

  const submitPrice = async () => {
    if (!newPrice.value) return;

    const referencePrice = Number(newPrice.value);
    await execute(productId.value, referencePrice);
    // error toast handled by the http interceptor
    if (isRejected.value) return;

    toast.success('قیمت مرجع با موفقیت به‌روزرسانی شد');
    emit('updated', { productId: productId.value, referencePrice });
    closeModal();
  };
</script>

<style lang="scss" scoped>
  .reference-price-modal {
    width: 100%;
    @include stack(4);

    &__field {
      width: 100%;
    }

    &__current,
    &__row {
      width: 100%;
      min-height: $control-height;
      @include flex($align: center, $justify: space-between);
      gap: space(4);
    }

    &__label {
      @include typography(body-medium);
      color: var(--palette-text-on-main-30);
      white-space: nowrap;
    }

    &__value {
      @include typography(title-small);
      color: var(--palette-text-on-main-10);
    }

    &__input {
      @include field;
      flex: 0 1 220px;
    }

    &__actions {
      width: 100%;
      margin-top: space(2);
      @include flex($align: center, $justify: flex-end);
      gap: space(2);
    }
  }
</style>
