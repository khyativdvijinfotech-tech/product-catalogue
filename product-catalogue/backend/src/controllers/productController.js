import { basename, resolve } from 'node:path';
import Product, {
  getProductImages,
  getProductImageVisibility,
  getProductThumbnail
} from '../models/Product.js';
import {
  deleteUploadedFile,
  MAX_PRODUCT_IMAGES,
  uploadsDirectory
} from '../middleware/uploadProductImage.js';
import {
  deleteCloudinaryImages,
  uploadProductImages
} from '../services/productImageStorage.js';
import ApiError from '../utils/ApiError.js';

const productFields = [
  'id',
  'title',
  'description',
  'price',
  'rating',
  'category',
  'images',
  'thumbnail',
  'product_image',
  'existing_images',
  'thumbnail_index',
  'image_visibility'
];
const requiredProductFields = ['id', 'title', 'price', 'category'];
const imagePathPattern =
  /^(?:https?:\/\/\S+|\/uploads\/[^/]+\.(?:jpe?g|png|webp))$/i;

async function deleteStoredImage(imagePath) {
  if (
    typeof imagePath !== 'string' ||
    !imagePath.startsWith('/uploads/')
  ) {
    return;
  }

  const filename = basename(imagePath);

  if (!filename || filename !== imagePath.slice('/uploads/'.length)) {
    return;
  }

  await deleteUploadedFile({ path: resolve(uploadsDirectory, filename) });
}

async function deleteStoredImages(imagePaths) {
  await deleteCloudinaryImages(imagePaths);
  await Promise.all(
    [...new Set(imagePaths ?? [])].map((imagePath) =>
      deleteStoredImage(imagePath)
    )
  );
}

function normalizeProductForResponse(product) {
  const returnedProduct =
    typeof product?.toObject === 'function'
      ? product.toObject()
      : { ...product };
  const images = getProductImages(returnedProduct);
  const imageVisibility = getProductImageVisibility(returnedProduct);
  const thumbnail = getProductThumbnail(returnedProduct);

  returnedProduct.images = images;
  returnedProduct.image_visibility = imageVisibility;
  returnedProduct.visible_images = images.filter(
    (_image, index) => imageVisibility[index]
  );
  returnedProduct.thumbnail = thumbnail;
  returnedProduct.product_image = thumbnail;
  delete returnedProduct.__v;

  return returnedProduct;
}

function parseImageList(value, fieldName, { allowEmpty = false } = {}) {
  let images = value;

  if (typeof images === 'string') {
    try {
      images = JSON.parse(images);
    } catch {
      throw new ApiError(400, `${fieldName} must be a valid JSON array.`);
    }
  }

  if (!Array.isArray(images)) {
    throw new ApiError(400, `${fieldName} must be an array.`);
  }

  if (!allowEmpty && images.length < 1) {
    throw new ApiError(400, `${fieldName} must contain at least one image.`);
  }

  if (images.length > MAX_PRODUCT_IMAGES) {
    throw new ApiError(
      400,
      `A product can have at most ${MAX_PRODUCT_IMAGES} images.`
    );
  }

  for (const image of images) {
    if (
      typeof image !== 'string' ||
      image.trim() === '' ||
      !imagePathPattern.test(image.trim())
    ) {
      throw new ApiError(
        400,
        `${fieldName} must contain valid image URLs or /uploads/ paths.`
      );
    }
  }

  return images.map((image) => image.trim());
}

function isBlankLegacyImage(value) {
  return (
    value === null ||
    value === undefined ||
    (typeof value === 'string' && value.trim() === '')
  );
}

function parseVisibilityList(value) {
  let visibility = value;

  if (typeof visibility === 'string') {
    try {
      visibility = JSON.parse(visibility);
    } catch {
      throw new ApiError(
        400,
        'image_visibility must be a valid JSON array.'
      );
    }
  }

  if (
    !Array.isArray(visibility) ||
    visibility.some((visible) => typeof visible !== 'boolean')
  ) {
    throw new ApiError(
      400,
      'image_visibility must be an array of booleans.'
    );
  }

  if (!visibility.some(Boolean)) {
    throw new ApiError(
      400,
      'At least one product image must be visible.'
    );
  }

  return visibility;
}

function resolveThumbnail(
  images,
  visibility,
  thumbnail,
  thumbnailIndex
) {
  const safeVisibility = Array.isArray(visibility)
    ? visibility
    : images.map(() => true);

  const isVisible = (image) => {
    const index = images.indexOf(image);
    return index >= 0 && safeVisibility[index] === true;
  };

  const firstVisibleImage = images.find(
    (_image, index) => safeVisibility[index] === true
  );

  if (
    !isBlankLegacyImage(thumbnail) &&
    thumbnailIndex !== undefined
  ) {
    throw new ApiError(
      400,
      'Use either thumbnail or thumbnail_index, not both.'
    );
  }

  if (thumbnailIndex !== undefined) {
    if (
      !Number.isInteger(thumbnailIndex) ||
      thumbnailIndex < 0
    ) {
      throw new ApiError(
        400,
        'thumbnail_index must identify an image in the images array.'
      );
    }

    if (
      thumbnailIndex < images.length &&
      safeVisibility[thumbnailIndex]
    ) {
      return images[thumbnailIndex];
    }

    return firstVisibleImage;
  }

  if (
    !isBlankLegacyImage(thumbnail) &&
    isVisible(thumbnail)
  ) {
    return thumbnail;
  }

  return firstVisibleImage;
}

function getImageVisibilityForUpdate(
  existingProduct,
  retainedImages,
  uploadedImages,
  requestedVisibility
) {
  if (requestedVisibility) {
    if (
      requestedVisibility.length !==
      retainedImages.length + uploadedImages.length
    ) {
      throw new ApiError(
        400,
        'image_visibility must have one entry for each image.'
      );
    }

    return requestedVisibility;
  }

  const existingImages = getProductImages(existingProduct);
  const existingVisibility = getProductImageVisibility(existingProduct);
  const visibilityByImage = new Map(
    existingImages.map((image, index) => [
      image,
      existingVisibility[index]
    ])
  );

  return [
    ...retainedImages.map(
      (image) => visibilityByImage.get(image) ?? true
    ),
    ...uploadedImages.map(() => true)
  ];
}

function normalizeProductError(error) {
  if (error instanceof ApiError) {
    return error;
  }

  if (error?.code === 11000) {
    return new ApiError(409, 'A product with this id already exists.');
  }

  if (error?.name === 'ValidationError' || error?.name === 'CastError') {
    return new ApiError(400, error.message);
  }

  return error;
}

function getProductInput(
  body,
  {
    replace = false,
    multipart = false,
    allowExistingImages = false
  } = {}
) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Request body must be a JSON object.');
  }

  const bodyFields = Object.keys(body);
  const unsupportedField = bodyFields.find(
    (field) => !productFields.includes(field)
  );

  if (unsupportedField) {
    throw new ApiError(400, `Unsupported product field: ${unsupportedField}.`);
  }

  const missingField = requiredProductFields.find(
    (field) => !Object.hasOwn(body, field)
  );

  if (missingField) {
    throw new ApiError(400, `${missingField} is required.`);
  }

  const product = {};

  for (const field of bodyFields) {
    const value = body[field];

    if (['id', 'price', 'rating', 'thumbnail_index'].includes(field)) {
      if (
        field === 'thumbnail_index' &&
        isBlankLegacyImage(value)
      ) {
        continue;
      }

      const number = multipart ? Number(value) : value;

      if (
        typeof number !== 'number' ||
        !Number.isFinite(number)
      ) {
        throw new ApiError(400, `${field} must be a valid number.`);
      }

      if (field === 'id' && (!Number.isInteger(number) || number < 1)) {
        throw new ApiError(400, 'id must be a positive integer.');
      }

      if (field === 'price' && number <= 0) {
        throw new ApiError(400, 'price must be greater than zero.');
      }

      if (field === 'rating' && (number < 0 || number > 5)) {
        throw new ApiError(400, 'rating must be between 0 and 5.');
      }

      if (
        field === 'thumbnail_index' &&
        (!Number.isInteger(number) || number < 0)
      ) {
        throw new ApiError(
          400,
          'thumbnail_index must be a non-negative integer.'
        );
      }

      product[field] = number;
      continue;
    }

    if (
      field === 'images' ||
      field === 'existing_images' ||
      field === 'image_visibility'
    ) {
      continue;
    }

    if (field === 'thumbnail' || field === 'product_image') {
      if (isBlankLegacyImage(value)) {
        continue;
      }

      if (
        typeof value !== 'string' ||
        !imagePathPattern.test(value.trim())
      ) {
        throw new ApiError(
          400,
          `${field} must be a valid image URL or /uploads/ path.`
        );
      }

      product[field] = value.trim();
      continue;
    }

    if (typeof value !== 'string') {
      throw new ApiError(400, `${field} must be a string.`);
    }

    product[field] = value.trim();
  }

  if (replace) {
    product.description ??= '';
    product.rating ??= 0;
  }

  const hasImages = Object.hasOwn(body, 'images');
  const hasThumbnail =
    Object.hasOwn(body, 'thumbnail') &&
    !isBlankLegacyImage(body.thumbnail);
  const hasProductImage =
    Object.hasOwn(body, 'product_image') &&
    !isBlankLegacyImage(body.product_image);

  if (
    (hasImages && hasProductImage) ||
    (hasThumbnail && hasProductImage)
  ) {
    throw new ApiError(
      400,
      'Use only one legacy image source: thumbnail or product_image.'
    );
  }

  if (
    Object.hasOwn(body, 'existing_images') &&
    (hasImages || hasProductImage)
  ) {
    throw new ApiError(
      400,
      'Use either existing_images or a single image field, not both.'
    );
  }

  if (Object.hasOwn(body, 'images')) {
    product.images = parseImageList(body.images, 'images');
  } else if (hasThumbnail) {
    product.images = [product.thumbnail];
  } else if (hasProductImage) {
    product.images = [product.product_image];
    product.thumbnail = product.product_image;
  }

  if (Object.hasOwn(body, 'existing_images')) {
    if (!allowExistingImages) {
      throw new ApiError(
        400,
        'existing_images is only supported when updating a product.'
      );
    }

    product.existing_images = parseImageList(
      body.existing_images,
      'existing_images',
      { allowEmpty: true }
    );
  }

  if (Object.hasOwn(body, 'image_visibility')) {
    product.image_visibility = parseVisibilityList(
      body.image_visibility
    );
  }

  return product;
}

function validateProductObjectId(id) {
  if (!/^[\da-f]{24}$/i.test(id)) {
    throw new ApiError(400, 'Product id must be a valid MongoDB ObjectId.');
  }
}

function getSingleQueryValue(query, name) {
  const value = query[name];

  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== 'string' || value.trim() === '') {
    throw new ApiError(400, `${name} must be a single, non-empty value.`);
  }

  return value.trim();
}

function parseNumberQuery(query, name, { integer = false, min = 0 } = {}) {
  const value = getSingleQueryValue(query, name);

  if (value === undefined) {
    return undefined;
  }

  const number = Number(value);

  if (
    !Number.isFinite(number) ||
    number < min ||
    (integer && !Number.isInteger(number))
  ) {
    const requirement = integer ? 'a positive integer' : 'a valid non-negative number';
    throw new ApiError(400, `${name} must be ${requirement}.`);
  }

  return number;
}

export async function getProducts(req, res) {
  try {
    const page =
      parseNumberQuery(req.query, 'page', { integer: true, min: 1 }) ?? 1;
    const limit =
      parseNumberQuery(req.query, 'limit', { integer: true, min: 1 }) ?? 10;
    const minPrice = parseNumberQuery(req.query, 'minPrice');
    const maxPrice = parseNumberQuery(req.query, 'maxPrice');
    const rating = parseNumberQuery(req.query, 'rating');
    const category = getSingleQueryValue(req.query, 'category');

    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      throw new ApiError(400, 'minPrice cannot be greater than maxPrice.');
    }

    if (rating !== undefined && rating > 5) {
      throw new ApiError(400, 'rating must be between 0 and 5.');
    }

    const filter = {
      $and: [
        { id: { $type: 'number' } },
        { title: { $type: 'string', $ne: '' } },
        { price: { $type: 'number', $gt: 0 } },
        { category: { $type: 'string', $ne: '' } }
      ],
      $or: [
        { images: { $type: 'array', $ne: [] } },
        { product_image: { $type: 'string', $ne: '' } },
        { thumbnail: { $type: 'string', $ne: '' } }
      ]
    };

    if (category !== undefined) {
      filter.category = category;
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};

      if (minPrice !== undefined) {
        filter.price.$gte = minPrice;
      }

      if (maxPrice !== undefined) {
        filter.price.$lte = maxPrice;
      }
    }

    if (rating !== undefined) {
      filter.rating = rating;
    }

    const skip = (page - 1) * limit;
    const [products, totalProducts] = await Promise.all([
      Product.find(filter).sort({ id: 1 }).skip(skip).limit(limit).lean(),
      Product.countDocuments(filter)
    ]);

    res.status(200).json({
      products: products.map(normalizeProductForResponse),
      totalProducts,
      totalPages: Math.ceil(totalProducts / limit),
      currentPage: page,
      limit
    });
  } catch (error) {
    throw normalizeProductError(error);
  }
}

export async function getProductById(req, res) {
  try {
    validateProductObjectId(req.params.id);
    const product = await Product.findById(req.params.id);

    if (!product) {
      throw new ApiError(404, 'Product not found.');
    }

    res.status(200).json({
      status: 'success',
      data: { product: normalizeProductForResponse(product) }
    });
  } catch (error) {
    throw normalizeProductError(error);
  }
}

export async function createProduct(req, res) {
  let uploadedImages = [];
  let productSaved = false;

  try {
    const productInput = getProductInput(req.body, {
      multipart: req.is('multipart/form-data')
    });
    const bodyImages = productInput.images ?? [];
    const uploadCount = req.productImageFiles?.length ?? 0;

    if (bodyImages.length + uploadCount < 1) {
      throw new ApiError(
        400,
        'At least one product image is required.'
      );
    }

    if (bodyImages.length + uploadCount > MAX_PRODUCT_IMAGES) {
      throw new ApiError(
        400,
        `A product can have at most ${MAX_PRODUCT_IMAGES} images.`
      );
    }

    uploadedImages = await uploadProductImages(req.productImageFiles);
    productInput.images = [...bodyImages, ...uploadedImages];
    const requestedVisibility = productInput.image_visibility;
    productInput.image_visibility =
      requestedVisibility ??
      productInput.images.map(() => true);

    if (
      !Array.isArray(productInput.image_visibility) ||
      productInput.image_visibility.length !==
        productInput.images.length
    ) {
      throw new ApiError(
        400,
        'image_visibility must have one entry for each image.'
      );
    }

    productInput.thumbnail = resolveThumbnail(
      productInput.images,
      productInput.image_visibility,
      productInput.thumbnail,
      productInput.thumbnail_index
    );
    delete productInput.thumbnail_index;

    const product = await Product.create(productInput);
    productSaved = true;

    res.status(201).json({
      status: 'success',
      data: { product: normalizeProductForResponse(product) }
    });
  } catch (error) {
    if (!productSaved) {
      await deleteCloudinaryImages(uploadedImages);
    }
    throw normalizeProductError(error);
  }
}

export async function updateProduct(req, res) {
  let uploadedImages = [];
  let productSaved = false;

  try {
    validateProductObjectId(req.params.id);

    const existingProduct = await Product.findById(req.params.id);

    if (!existingProduct) {
      throw new ApiError(404, 'Product not found.');
    }

    const productInput = getProductInput(req.body, {
      replace: true,
      multipart: req.is('multipart/form-data'),
      allowExistingImages: true
    });
    const existingImages = getProductImages(existingProduct);
    const retainedImages =
      productInput.existing_images ?? productInput.images ?? existingImages;
    const uploadCount = req.productImageFiles?.length ?? 0;

    if (retainedImages.length + uploadCount < 1) {
      throw new ApiError(
        400,
        'A product must have at least one image.'
      );
    }

    if (retainedImages.length + uploadCount > MAX_PRODUCT_IMAGES) {
      throw new ApiError(
        400,
        `A product can have at most ${MAX_PRODUCT_IMAGES} images.`
      );
    }

    uploadedImages = await uploadProductImages(req.productImageFiles);
    productInput.images = [...retainedImages, ...uploadedImages];
    productInput.image_visibility = getImageVisibilityForUpdate(
      existingProduct,
      retainedImages,
      uploadedImages,
      productInput.image_visibility
    );

    productInput.thumbnail = resolveThumbnail(
      productInput.images,
      productInput.image_visibility,
      productInput.thumbnail,
      productInput.thumbnail_index
    );
    delete productInput.thumbnail_index;
    delete productInput.existing_images;

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      productInput,
      { new: true, runValidators: true }
    );

    if (!product) {
      throw new ApiError(404, 'Product not found.');
    }
    productSaved = true;

    await deleteStoredImages(
      existingImages.filter(
        (imagePath) => !productInput.images.includes(imagePath)
      )
    );

    res.status(200).json({
      status: 'success',
      data: { product: normalizeProductForResponse(product) }
    });
  } catch (error) {
    if (!productSaved) {
      await deleteCloudinaryImages(uploadedImages);
    }
    throw normalizeProductError(error);
  }
}

export async function deleteProduct(req, res) {
  try {
    validateProductObjectId(req.params.id);
    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      throw new ApiError(404, 'Product not found.');
    }

    await deleteStoredImages(getProductImages(product));

    res.status(200).json({
      status: 'success',
      data: { product: normalizeProductForResponse(product) }
    });
  } catch (error) {
    throw normalizeProductError(error);
  }
}
