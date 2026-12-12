<template>
  <div class="brand-list">
    <div class="brand-list__heading heading">
      <div class="heading__headline">مدیریت برندها</div>
      <div class="heading__border"></div>
      <div class="heading__text">
        اینجا می‌توانید برندهای ثبت شده را مشاهده و تعیین وضعیت کنید
      </div>
    </div>

    <div class="brand-list__filter">
      <ProductFilter :filterItems="BRAND_FILTER_ITEMS" />
    </div>

    <div class="brand-list__content">
      <template v-if="loading">
        <div
          v-for="index in 3"
          :key="`skeleton-${index}`"
          class="brand-list__skeleton"
        >
          <BaseSkeleton width="100%" height="220px" radius="12px" />
        </div>
      </template>

      <template v-else-if="items.length">
        <BrandDetailsCard
          v-for="item in items"
          :key="item._id || item.id"
          :brand="item"
          @approve="handleApprove"
          @reject="handleReject"
          @approve-category="handleApproveCategory"
          @reject-category="handleRejectCategory"
          @edit="openEditModal"
          @delete="brandToDelete = $event"
        />
      </template>

      <div v-else class="brand-list__empty">موردی برای نمایش وجود ندارد.</div>
    </div>

    <div class="brand-list__pagination" v-if="pager">
      <BasePagination
        :current-page="pager.page"
        :total-pages="pager.total_pages"
        @change="goToPage"
      />
    </div>

    <EditBrandModal
      v-model="isEditModalOpen"
      :brand="editingBrand"
      @saved="refetchBrands"
    />

    <ConfirmationModal
      :model-value="!!brandToDelete"
      width="420px"
      :title="`آیا از حذف برند «${brandToDelete?.titleFa || ''}» مطمئن هستید؟`"
      hint="برند به همراه درخواست‌های دسته‌بندی آن به طور کامل حذف می‌شود و قابل بازگشت نیست. برندی که در کالاها استفاده شده باشد حذف نمی‌شود."
      confirm-text="حذف برند"
      cancel-text="انصراف"
      variant="danger"
      :submit-loading="deleting"
      @update:model-value="(open) => !open && (brandToDelete = null)"
      @confirm="confirmDelete"
      @cancel="brandToDelete = null"
    />
  </div>
</template>

<script setup>
  import { ref, watch, computed } from 'vue';
  import { usePromise } from '@/composables';

  import { useRoute, useRouter } from 'vue-router';
  import { toast } from 'vue3-toastify';

  import ProductFilter from '@/components/general/product-filter.vue';
  import BasePagination from '@/components/common/base/base-pagination.vue';
  import BaseSkeleton from '@/components/common/base/base-skeleton.vue';
  import BrandDetailsCard from '@/components/general/brand-details-card.vue';
  import EditBrandModal from '@/components/general/edit-brand-modal.vue';
  import ConfirmationModal from '@/components/general/confirmation-modal.vue';

  import {
    getBrands,
    deleteBrand,
    approveBrand,
    rejectBrand,
    approveCategoryRequest,
    rejectCategoryRequest,
  } from '@/services/brand.service';
  import { BRAND_FILTER_ITEMS } from '@/constants/filters';

  const router = useRouter();
  const route = useRoute();

  const { data: brandList, loading, execute } = usePromise(getBrands);
  const { execute: approveExecute } = usePromise(approveBrand);
  const { execute: rejectExecute } = usePromise(rejectBrand);
  const { execute: approveCategoryExecute } = usePromise(
    approveCategoryRequest,
  );
  const { execute: rejectCategoryExecute } = usePromise(rejectCategoryRequest);
  const {
    loading: deleting,
    isRejected: deleteFailed,
    execute: deleteExecute,
  } = usePromise(deleteBrand);

  const isEditModalOpen = ref(false);
  const editingBrand = ref(null);
  const brandToDelete = ref(null);

  const openEditModal = (brand) => {
    editingBrand.value = brand;
    isEditModalOpen.value = true;
  };

  const confirmDelete = async () => {
    const brand = brandToDelete.value;
    if (!brand) return;

    await deleteExecute(brand._id || brand.id);
    // error toast (e.g. brand in use) handled by the http interceptor
    if (deleteFailed.value) return;

    toast.success('برند با موفقیت حذف شد');
    brandToDelete.value = null;
    await refetchBrands();
  };

  // The filter bar writes status / type / search into the URL query
  watch(
    () => route.query,
    async (newQuery) => {
      await execute({
        ...newQuery,
      });
    },
    { immediate: true },
  );

  const items = computed(() => {
    if (Array.isArray(brandList.value)) return brandList.value;
    return brandList.value?.items ?? [];
  });
  const pager = computed(() => brandList.value?.pager ?? null);

  function goToPage(page) {
    router.replace({
      query: {
        ...route.query,
        page: String(page),
      },
    });
  }

  const refetchBrands = async () => {
    await execute({
      ...route.query,
    });
  };

  const handleApprove = async ({ brandId }) => {
    const result = await approveExecute(brandId);
    if (!result) return;

    toast.success('برند با موفقیت تایید شد');
    await refetchBrands();
  };

  const handleReject = async ({ brandId, reason, propertyKeys }) => {
    const result = await rejectExecute(brandId, {
      reason,
      propertyKeys,
    });
    if (!result) return;

    toast.success('برند با موفقیت رد شد');
    await refetchBrands();
  };

  const handleApproveCategory = async ({ brandId, requestId }) => {
    const result = await approveCategoryExecute(brandId, requestId);
    if (!result) return;

    toast.success('برند به دسته‌بندی اضافه شد');
    await refetchBrands();
  };

  const handleRejectCategory = async ({ brandId, requestId, reason }) => {
    const result = await rejectCategoryExecute(brandId, requestId, { reason });
    if (!result) return;

    toast.success('درخواست افزودن به دسته‌بندی رد شد');
    await refetchBrands();
  };
</script>

<style lang="scss" scoped>
  .brand-list {
    width: 100%;
    @include flex(column);
    gap: space(10);

    &__heading {
      width: 100%;
    }

    .heading {
      @include flex($align: center);
      gap: space(2);

      &__headline {
        @include typography(label-medium);
        font-weight: 900;
        color: var(--palette-text-on-main-10);
      }

      &__border {
        width: 2px;
        height: 20px;
        background-color: var(--palette-text-on-main-10);
        border-radius: 4px;
      }

      &__text {
        @include typography(body-small);
        color: var(--palette-text-on-main-30);
      }
    }

    &__filter,
    &__content {
      width: 100%;
    }

    &__content {
      @include flex(column);
      gap: space(3);
    }

    &__empty {
      width: 100%;
      border: 1px dashed var(--palette-border-10);
      border-radius: $radius-2x;
      padding: space(6);
      text-align: center;
      color: var(--palette-text-on-main-40);
    }

    &__pagination {
      width: 100%;
      @include flex($align: center, $justify: center);
      margin-top: 12px;
      gap: space(4);
    }
  }
</style>
