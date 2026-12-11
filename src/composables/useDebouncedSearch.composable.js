import { watch, onBeforeUnmount } from 'vue';
import { SEARCH_DEBOUNCE_MS } from '@/constants/search.constants';

// Calls `apply` once `source` has stopped changing for SEARCH_DEBOUNCE_MS.
// `flush` applies right away (Enter, search button) and drops the pending call.
export function useDebouncedSearch(source, apply) {
  let timer = null;
  const cancel = () => clearTimeout(timer);
  const flush = () => {
    cancel();
    apply();
  };

  watch(source, () => {
    cancel();
    timer = setTimeout(apply, SEARCH_DEBOUNCE_MS);
  });
  onBeforeUnmount(cancel);

  return { flush, cancel };
}

export default useDebouncedSearch;
