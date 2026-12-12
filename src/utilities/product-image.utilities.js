// Product images are stored as { id, sm, md, lg, width, height, alt, needsReview, ... }
// (see server/services/image). Images uploaded before that are plain path strings.

export const PRODUCT_IMAGE_PLACEHOLDER = '/images/product-placeholder.svg';

// Fallback order when the requested size is missing
const SIZE_FALLBACKS = {
  sm: ['sm', 'md', 'lg'],
  md: ['md', 'lg', 'sm'],
  lg: ['lg', 'md', 'sm'],
};

/**
 * URL of a product image in the given size ('sm' | 'md' | 'lg').
 * Handles the old string format and returns the placeholder when there is no image.
 */
export const getProductImage = (image, size = 'md') => {
  if (typeof image === 'string') return image.trim() || PRODUCT_IMAGE_PLACEHOLDER;
  if (!image || typeof image !== 'object') return PRODUCT_IMAGE_PLACEHOLDER;
  const key = (SIZE_FALLBACKS[size] || SIZE_FALLBACKS.md).find((k) => image[k]);
  return key ? image[key] : image.url || PRODUCT_IMAGE_PLACEHOLDER;
};

export const getProductImageAlt = (image, fallback = '') =>
  (image && typeof image === 'object' && image.alt) || fallback;

// Swap a broken image for the placeholder: <img @error="onProductImageError">
export const onProductImageError = (event) => {
  if (!event.target.src.endsWith(PRODUCT_IMAGE_PLACEHOLDER)) {
    event.target.src = PRODUCT_IMAGE_PLACEHOLDER;
  }
};

// { main, gallery } → ordered list (first = main), skipping empty entries
export const listProductImages = (images) =>
  [images?.main, ...(images?.gallery || [])].filter((image) =>
    typeof image === 'string' ? image.trim() : image && typeof image === 'object',
  );

// Media items for product-media-slider: md in the slider, sm thumbnails, lg in the lightbox
export const toProductImageMedia = (images, title = 'تصویر کالا') =>
  listProductImages(images).map((image) => ({
    type: 'image',
    src: getProductImage(image, 'md'),
    thumb: getProductImage(image, 'sm'),
    full: getProductImage(image, 'lg'),
    width: image?.width,
    height: image?.height,
    title: getProductImageAlt(image, title),
  }));

// True when an image was flagged as possibly blurry on upload (shown to admins only)
export const productNeedsReview = (images) =>
  listProductImages(images).some((image) => image?.needsReview === true);
