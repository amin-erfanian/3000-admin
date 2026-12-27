<template>
  <aside class="sidebar" :class="{ 'sidebar--collapsed': isCollapsed }">
    <div class="sidebar__toggle" @click="toggleSidebar">
      <BaseIcon
        class="toggle-icon"
        :class="{ 'toggle-icon--collapsed': isCollapsed }"
        :iconName="'arrow-left'"
      />
    </div>

    <nav class="sidebar__nav">
      <template v-for="(item, index) in menuItems" :key="index">
        <div
          class="sidebar__item"
          :class="{ 'sidebar__item--active': isActive(item.link) }"
          @click="handleNavigate(item)"
        >
          <BaseIcon :iconName="item.icon" class="sidebar__icon" />
          <span v-if="!isCollapsed" class="sidebar__label">{{
            item.label
          }}</span>
        </div>
      </template>
    </nav>
  </aside>
</template>

<script setup>
  import { ref } from 'vue';
  import { useRouter, useRoute } from 'vue-router';
  import BaseIcon from '../common/base/base-icon.vue';

  const router = useRouter();
  const route = useRoute();
  const isCollapsed = ref(false);

  const menuItems = [
    {
      label: 'داشبورد',
      icon: 'dashboard',
      link: '/',
    },
    {
      label: 'مدیریت کالا',
      icon: 'product',
      link: '/products',
    },
    {
      label: 'درخواست‌های قیمت مرجع',
      icon: 'coin',
      link: '/reference-prices',
    },
    {
      label: 'مدیریت سفارش‌ها',
      icon: 'order',
      link: '/orders',
    },
    {
      label: 'سفارش‌های آماده جمع آوری',
      icon: 'transfer',
      link: '/orders/ready-to-collect',
    },
    {
      label: 'مدیریت دسته‌بندی‌ها',
      icon: 'category',
      link: '/categories',
    },
    {
      label: 'مدیریت برندها',
      icon: 'brand',
      link: '/brands',
    },
    {
      label: 'مدیریت گارانتی‌ها',
      icon: 'warranty',
      link: '/warranties',
    },
    {
      label: 'شناسه‌های عمومی',
      icon: 'serial-number',
      link: '/public-ids',
    },
    {
      label: 'بانک اطلاعات',
      icon: 'list',
      link: '/info-banks',
    },
    {
      label: 'هزینه پردازش',
      icon: 'process',
      link: '/process',
    },
    {
      label: 'فروشندگان',
      icon: 'seller',
      link: '/sellers',
    },
    {
      label: 'گزارشات',
      icon: 'report',
      // link: '/reports',
    },
  ];

  const toggleSidebar = () => {
    isCollapsed.value = !isCollapsed.value;
  };

  const handleNavigate = (item) => {
    if (item.link) {
      router.push(item.link);
    }
  };

  const isActive = (link) => {
    return route.path === link;
  };
</script>

<style lang="scss" scoped>
  .sidebar {
    position: relative;
    width: 240px;
    background-color: var(--palette-surface);
    border-left: 1px solid var(--palette-border-10);
    transition: width 0.2s ease;
    @include flex($dir: column, $align: stretch);

    &--collapsed {
      width: 64px;

      .sidebar__item {
        justify-content: center;
        padding: 0;
      }
    }

    &__toggle {
      position: absolute;
      top: space(3);
      left: -12px;
      z-index: 10;
      width: $inline-control-size;
      height: $inline-control-size;
      border: 1px solid var(--palette-border-20);
      border-radius: $circle;
      background-color: var(--palette-surface);
      color: var(--palette-text-on-main-30);
      @include flex($align: center, $justify: center);
      cursor: pointer;

      &:hover {
        background-color: var(--palette-surface-variant);
      }

      .toggle-icon {
        width: 16px;
        height: 16px;
        transform: rotate(180deg);

        &--collapsed {
          transform: rotate(0);
        }
      }
    }

    &__nav {
      flex: 1;
      min-height: 0;
      width: 100%;
      padding: space(10) space(3) space(4);
      overflow-x: hidden;
      overflow-y: auto;
      @include stack(1);
    }

    &__item {
      flex-shrink: 0;
      height: $control-height;
      padding: 0 $control-padding;
      border-radius: $control-radius;
      @include flex($align: center);
      gap: space(3);
      @include typography(body-medium);
      color: var(--palette-text-on-main-20);
      cursor: pointer;
      transition: background-color 0.15s ease;

      &:hover {
        background-color: var(--palette-surface-variant);
      }

      &--active,
      &--active:hover {
        background-color: var(--palette-primary-container);
        color: var(--palette-primary);
        font-weight: 700;
      }
    }

    &__icon {
      flex-shrink: 0;
      width: 20px;
      height: 20px;
    }

    &__label {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
</style>
