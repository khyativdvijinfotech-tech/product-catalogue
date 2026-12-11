import mongoose from 'mongoose';

const imagePathPattern =
  /^(?:https?:\/\/\S+|\/uploads\/[^/]+\.(?:jpe?g|png|webp))$/i;

export function getProductImages(product) {
  if (Array.isArray(product?.images) && product.images.length > 0) {
    return product.images;
  }

  if (typeof product?.product_image === 'string' && product.product_image) {
    return [product.product_image];
  }

  if (typeof product?.thumbnail === 'string' && product.thumbnail) {
    return [product.thumbnail];
  }

  return [];
}

export function getProductImageVisibility(product) {
  const images = getProductImages(product);

  if (
    Array.isArray(product?.image_visibility) &&
    product.image_visibility.length === images.length &&
    product.image_visibility.every((visible) => typeof visible === 'boolean')
  ) {
    return product.image_visibility;
  }

  return images.map(() => true);
}

export function getVisibleProductImages(product) {
  const images = getProductImages(product);
  const visibility = getProductImageVisibility(product);

  return images.filter((_image, index) => visibility[index]);
}

export function getProductThumbnail(product) {
  const visibleImages = getVisibleProductImages(product);

  if (
    typeof product?.thumbnail === 'string' &&
    visibleImages.includes(product.thumbnail)
  ) {
    return product.thumbnail;
  }

  return visibleImages[0];
}

const productSchema = new mongoose.Schema(
  {
    id: {
      type: Number,
      required: true,
      min: 1
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 150
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 2000
    },
    price: {
      type: Number,
      required: true,
      min: 0.01
    },
    rating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
      index: true
    },
    images: {
      type: [
        {
          type: String,
          required: true,
          trim: true,
          match: imagePathPattern
        }
      ],
      required: true,
      validate: {
        validator(images) {
          return (
            Array.isArray(images) &&
            images.length >= 1 &&
            images.length <= 8
          );
        },
        message: 'A product must have between 1 and 8 images.'
      }
    },
    image_visibility: {
      type: [Boolean],
      default: undefined
    },
    thumbnail: {
      type: String,
      required: false,
      trim: true,
      match: imagePathPattern
    },
    product_image: {
      type: String,
      trim: true,
      match: imagePathPattern
    }
  },
  {
    timestamps: true,
    id: false
  }
);

productSchema.index(
  { id: 1 },
  {
    unique: true,
    partialFilterExpression: { id: { $type: 'number' } }
  }
);

productSchema.pre('validate', function setDefaultThumbnail() {
  if (
    (!Array.isArray(this.image_visibility) ||
      this.image_visibility.length === 0) &&
    Array.isArray(this.images) &&
    this.images.length > 0
  ) {
    this.image_visibility = this.images.map(() => true);
  }

  const firstVisibleImage = Array.isArray(this.images)
    ? this.images.find(
        (_image, index) =>
          Array.isArray(this.image_visibility) &&
          this.image_visibility[index] === true
      )
    : undefined;
  const thumbnailIndex = Array.isArray(this.images)
    ? this.images.indexOf(this.thumbnail)
    : -1;

  if (
    firstVisibleImage &&
    (
      !this.thumbnail ||
      thumbnailIndex < 0 ||
      this.image_visibility?.[thumbnailIndex] !== true
    )
  ) {
    this.thumbnail = firstVisibleImage;
  }
});

productSchema.set('toJSON', {
  transform(_document, returnedObject) {
    const images = getProductImages(returnedObject);
    const imageVisibility = getProductImageVisibility(returnedObject);
    const thumbnail = getProductThumbnail(returnedObject);
    returnedObject.images = images;
    returnedObject.image_visibility = imageVisibility;
    returnedObject.visible_images = getVisibleProductImages(returnedObject);
    returnedObject.thumbnail = thumbnail;
    returnedObject.product_image = thumbnail;

    delete returnedObject.__v;
    return returnedObject;
  }
});

const Product = mongoose.model('Product', productSchema);

export default Product;
