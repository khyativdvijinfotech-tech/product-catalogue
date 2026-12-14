import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { getApiAssetUrl } from "../../api/apiClient";
import { toggleWishlist } from "../../store";
import {
  createProduct,
  deleteProduct,
  fetchProducts,
  updateProduct,
} from "./productSlice";
import {
  getProductImages,
  getProductImageVisibility,
  getProductThumbnail,
} from "./productsApi";

const pageSizes = [5, 10, 20, 50];

function formatPrice(price) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(price);
}

function ProductList({ onAddToCart, onOpenProduct, isAdmin = false }) {
  const dispatch = useDispatch();
  const products = useSelector((state) => state.products.items);
  const status = useSelector((state) => state.products.status);
  const error = useSelector((state) => state.products.error);
  const totalProducts = useSelector((state) => state.products.totalProducts);
  const totalPages = useSelector((state) => state.products.totalPages);
  const currentPage = useSelector((state) => state.products.currentPage);
  const mutationStatus = useSelector(
    (state) => state.products.mutationStatus,
  );
  const mutationError = useSelector((state) => state.products.mutationError);
  const wishlistIds = useSelector((state) => state.wishlist.productIds);
  const [filters, setFilters] = useState({
    category: "",
    minPrice: "",
    maxPrice: "",
  });
  const [filterInputs, setFilterInputs] = useState(filters);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [productForm, setProductForm] = useState(null);
  const [formError, setFormError] = useState("");
  const imagePreviewUrls = productForm?.imagePreviewUrls;

  useEffect(() => {
    return () => {
      imagePreviewUrls?.forEach((previewUrl) =>
        URL.revokeObjectURL(previewUrl),
      );
    };
  }, [imagePreviewUrls]);

  const requestPage =
    totalPages > 0 ? Math.min(page, totalPages) : page;
  const queryParams = useMemo(
    () => ({
      category: filters.category || undefined,
      minPrice:
        filters.minPrice === "" ? undefined : Number(filters.minPrice),
      maxPrice:
        filters.maxPrice === "" ? undefined : Number(filters.maxPrice),
      page: requestPage,
      limit: pageSize,
    }),
    [filters, pageSize, requestPage],
  );

  useEffect(() => {
    dispatch(fetchProducts(queryParams));
  }, [dispatch, queryParams]);

  const visibleProducts = products.filter(
    (product) =>
      typeof product.title === "string" &&
      product.title.toLowerCase().includes(search.trim().toLowerCase()),
  );

  const updateFilterInput = (event) => {
    const { name, value } = event.target;
    setFilterInputs((current) => ({ ...current, [name]: value }));
  };

  const applyFilters = (event) => {
    event.preventDefault();
    const minimum =
      filterInputs.minPrice === "" ? undefined : Number(filterInputs.minPrice);
    const maximum =
      filterInputs.maxPrice === "" ? undefined : Number(filterInputs.maxPrice);

    if (
      (minimum !== undefined && (!Number.isFinite(minimum) || minimum < 0)) ||
      (maximum !== undefined && (!Number.isFinite(maximum) || maximum < 0)) ||
      (minimum !== undefined && maximum !== undefined && minimum > maximum)
    ) {
      setFormError("Enter valid prices; minimum cannot exceed maximum.");
      return;
    }

    setFormError("");
    setFilters(filterInputs);
    setPage(1);
  };

  const openNewProductForm = () => {
    setFormError("");
    setProductForm({
      _id: null,
      id: "",
      title: "",
      description: "",
      price: "",
      rating: "0",
      category: "",
      existingImages: [],
      existingImageVisibility: [],
      imageFiles: [],
      newImageVisibility: [],
      imagePreviewUrls: [],
      featuredImageKey: null,
    });
  };

  const openEditProductForm = (product) => {
    setFormError("");
    setProductForm({
      ...product,
      id: String(product.id),
      price: String(product.price),
      rating: String(product.rating ?? 0),
      existingImages: getProductImages(product),
      existingImageVisibility: getProductImageVisibility(product),
      imageFiles: [],
      newImageVisibility: [],
      imagePreviewUrls: [],
      featuredImageKey: getProductThumbnail(product),
    });
  };

  const updateProductForm = (event) => {
    const { name, value } = event.target;
    const field = event.target.type === "file" ? "imageFiles" : name;

    if (event.target.type === "file") {
      const files = Array.from(event.target.files ?? []);
      const imageCount =
        productForm.existingImages.length +
        productForm.imageFiles.length +
        files.length;

      if (imageCount > 8) {
        setFormError("A product can have at most 8 images.");
        return;
      }

      const previewUrls = files.map((file) => URL.createObjectURL(file));
      setProductForm((current) => {
        const nextFiles = [...current.imageFiles, ...files];
        const featuredImageKey =
          current.featuredImageKey ??
          `new:${current.imageFiles.length}`;
        return {
          ...current,
          imageFiles: nextFiles,
          newImageVisibility: [
            ...current.newImageVisibility,
            ...files.map(() => true),
          ],
          featuredImageKey,
          imagePreviewUrls: [
            ...current.imagePreviewUrls,
            ...previewUrls,
          ],
        };
      });
      setFormError("");
      event.target.value = "";
      return;
    }

    setProductForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const removeExistingImage = (imagePath) => {
    setProductForm((current) => {
      const removedIndex = current.existingImages.indexOf(imagePath);
      const existingImages = current.existingImages.filter(
        (existingImage) => existingImage !== imagePath,
      );
      const existingImageVisibility =
        current.existingImageVisibility.filter(
          (_visible, index) => index !== removedIndex,
        );
      const featuredImageKey =
        current.featuredImageKey === imagePath
          ? existingImages[
              existingImageVisibility.findIndex(Boolean)
            ] ??
            (current.newImageVisibility.findIndex(Boolean) >= 0
              ? `new:${current.newImageVisibility.findIndex(Boolean)}`
              : null)
          : current.featuredImageKey;

      return {
        ...current,
        existingImages,
        existingImageVisibility,
        featuredImageKey,
      };
    });
  };

  const replaceExistingImage = (imagePath, file) => {
    if (!file) return;

    const existingImageCount =
      productForm.existingImages.length - 1 + productForm.imageFiles.length + 1;

    if (existingImageCount > 8) {
      setFormError("A product can have at most 8 images.");
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setProductForm((current) => {
      const replacedIndex = current.existingImages.indexOf(imagePath);
      const existingImages = current.existingImages.filter(
        (existingImage) => existingImage !== imagePath,
      );
      const imageFiles = [...current.imageFiles, file];
      const existingImageVisibility =
        current.existingImageVisibility.filter(
          (_visible, index) => index !== replacedIndex,
        );
      const newImageVisibility = [
        ...current.newImageVisibility,
        current.existingImageVisibility[replacedIndex],
      ];
      let featuredImageKey = current.featuredImageKey;
      if (current.featuredImageKey === imagePath) {
        featuredImageKey = current.existingImageVisibility[replacedIndex]
          ? `new:${current.imageFiles.length}`
          : existingImages[
              existingImageVisibility.findIndex(Boolean)
            ] ??
            (current.newImageVisibility.findIndex(Boolean) >= 0
              ? `new:${current.newImageVisibility.findIndex(Boolean)}`
              : null);
      }
      return {
        ...current,
        existingImages,
        existingImageVisibility,
        imageFiles,
        newImageVisibility,
        featuredImageKey,
        imagePreviewUrls: [
          ...current.imagePreviewUrls,
          previewUrl,
        ],
      };
    });
    setFormError("");
  };

  const removeNewImage = (index) => {
    setProductForm((current) => {
      const imageFiles = current.imageFiles.filter(
        (_file, fileIndex) => fileIndex !== index,
      );
      const newImageVisibility = current.newImageVisibility.filter(
        (_visible, visibilityIndex) => visibilityIndex !== index,
      );
      const imagePreviewUrls = current.imagePreviewUrls.filter(
        (_previewUrl, previewIndex) => previewIndex !== index,
      );
      let featuredImageKey = current.featuredImageKey;

      if (featuredImageKey === `new:${index}`) {
        featuredImageKey =
          current.existingImages[
            current.existingImageVisibility.findIndex(Boolean)
          ] ??
          (newImageVisibility.findIndex(Boolean) >= 0
            ? `new:${newImageVisibility.findIndex(Boolean)}`
            : null);
      } else if (
        typeof featuredImageKey === "string" &&
        featuredImageKey.startsWith("new:")
      ) {
        const featuredIndex = Number(featuredImageKey.slice(4));
        if (featuredIndex > index) {
          featuredImageKey = `new:${featuredIndex - 1}`;
        }
      }

      return {
        ...current,
        imageFiles,
        imagePreviewUrls,
        newImageVisibility,
        featuredImageKey,
      };
    });
    URL.revokeObjectURL(productForm.imagePreviewUrls[index]);
  };

  const setFeaturedImage = (featuredImageKey) => {
    setProductForm((current) => ({
      ...current,
      featuredImageKey,
    }));
  };

  const toggleExistingVisibility = (imagePath) => {
    setProductForm((current) => {
      const index = current.existingImages.indexOf(imagePath);
      const nextVisibility = [...current.existingImageVisibility];
      nextVisibility[index] = !nextVisibility[index];

      if (
        !nextVisibility.some(Boolean) &&
        !current.newImageVisibility.some(Boolean)
      ) {
        setFormError("At least one product image must remain visible.");
        return current;
      }

      let featuredImageKey = current.featuredImageKey;
      if (
        featuredImageKey === imagePath &&
        !nextVisibility[index]
      ) {
        const visibleExistingIndex = nextVisibility.findIndex(Boolean);
        const visibleNewIndex =
          current.newImageVisibility.findIndex(Boolean);
        featuredImageKey =
          visibleExistingIndex >= 0
            ? current.existingImages[visibleExistingIndex]
            : visibleNewIndex >= 0
              ? `new:${visibleNewIndex}`
              : null;
      }

      setFormError("");
      return {
        ...current,
        existingImageVisibility: nextVisibility,
        featuredImageKey,
      };
    });
  };

  const toggleNewVisibility = (index) => {
    setProductForm((current) => {
      const nextVisibility = [...current.newImageVisibility];
      nextVisibility[index] = !nextVisibility[index];

      if (
        !nextVisibility.some(Boolean) &&
        !current.existingImageVisibility.some(Boolean)
      ) {
        setFormError("At least one product image must remain visible.");
        return current;
      }

      let featuredImageKey = current.featuredImageKey;
      if (
        featuredImageKey === `new:${index}` &&
        !nextVisibility[index]
      ) {
        const visibleExistingIndex =
          current.existingImageVisibility.findIndex(Boolean);
        const visibleNewIndex = nextVisibility.findIndex(Boolean);
        featuredImageKey =
          visibleExistingIndex >= 0
            ? current.existingImages[visibleExistingIndex]
            : visibleNewIndex >= 0
              ? `new:${visibleNewIndex}`
              : null;
      }

      setFormError("");
      return {
        ...current,
        newImageVisibility: nextVisibility,
        featuredImageKey,
      };
    });
  };

  const saveProduct = async (event) => {
    event.preventDefault();
    const product = {
      id: Number(productForm.id),
      title: productForm.title.trim(),
      description: productForm.description.trim(),
      price: Number(productForm.price),
      rating: Number(productForm.rating),
      category: productForm.category.trim(),
    };
    const imageCount =
      productForm.existingImages.length + productForm.imageFiles.length;

    if (
      !Number.isInteger(product.id) ||
      product.id < 1 ||
      !product.title ||
      !product.category ||
      imageCount < 1 ||
      imageCount > 8 ||
      !Number.isFinite(product.price) ||
      product.price <= 0 ||
      !Number.isFinite(product.rating) ||
      product.rating < 0 ||
      product.rating > 5
    ) {
      setFormError("Enter a positive ID and price, required text, and a rating from 0 to 5.");
      return;
    }

    setFormError("");

    try {
      const formData = new FormData();

      Object.entries(product).forEach(([field, value]) => {
        formData.append(field, String(value));
      });

      if (productForm._id !== null) {
        formData.append(
          "existing_images",
          JSON.stringify(productForm.existingImages),
        );
      }

      formData.append(
        "image_visibility",
        JSON.stringify([
          ...productForm.existingImageVisibility,
          ...productForm.newImageVisibility,
        ]),
      );

      const thumbnailIndex =
        typeof productForm.featuredImageKey === "string" &&
        productForm.featuredImageKey.startsWith("new:")
          ? productForm.existingImages.length +
            Number(productForm.featuredImageKey.slice(4))
          : productForm.existingImages.indexOf(
              productForm.featuredImageKey,
            );

      if (thumbnailIndex >= 0) {
        formData.append("thumbnail_index", String(thumbnailIndex));
      }

      for (const imageFile of productForm.imageFiles) {
        formData.append("product_images", imageFile);
      }

      if (productForm._id === null) {
        await dispatch(createProduct(formData)).unwrap();
      } else {
        await dispatch(
          updateProduct({ id: productForm._id, product: formData }),
        ).unwrap();
      }

      setProductForm(null);
      dispatch(fetchProducts(queryParams));
    } catch {
      // The rejected thunk exposes the API error through mutationError.
    }
  };

  const removeProduct = async (product) => {
    if (!window.confirm(`Delete "${product.title}" from the catalogue?`)) {
      return;
    }

    try {
      await dispatch(deleteProduct(product._id)).unwrap();
      dispatch(fetchProducts(queryParams));
    } catch {
      // The rejected thunk exposes the API error through mutationError.
    }
  };

  if (status === "loading" || status === "idle") {
    return <p className="products-message">Loading products...</p>;
  }

  if (status === "failed") {
    return (
      <div className="products-message" role="alert">
        <p>Could not load products: {error}</p>
        <button
          type="button"
          onClick={() => dispatch(fetchProducts(queryParams))}
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <>
      {isAdmin && (
        <section
          className="admin-product-tools"
          aria-labelledby="admin-tools-title"
        >
          <div className="admin-product-heading">
            <h2 id="admin-tools-title">Product management</h2>
            <button type="button" onClick={openNewProductForm}>
              Create Product
            </button>
          </div>
          {productForm && (
            <form className="admin-product-form" onSubmit={saveProduct}>
              <h3>{productForm._id === null ? "Create Product" : "Edit Product"}</h3>
              <label>
                Catalogue ID
                <input
                  name="id"
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={productForm.id}
                  onChange={updateProductForm}
                />
              </label>
              <label>
                Product title
                <input
                  name="title"
                  required
                  value={productForm.title}
                  onChange={updateProductForm}
                />
              </label>
              <label>
                Category
                <input
                  name="category"
                  required
                  value={productForm.category}
                  onChange={updateProductForm}
                />
              </label>
              <label>
                Price (USD)
                <input
                  name="price"
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={productForm.price}
                  onChange={updateProductForm}
                />
              </label>
              <label>
                Rating (0–5)
                <input
                  name="rating"
                  type="number"
                  min="0"
                  max="5"
                  step="0.1"
                  value={productForm.rating}
                  onChange={updateProductForm}
                />
              </label>
              <label>
                Product images (up to 8)
                <input
                  name="product_images"
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={updateProductForm}
                />
              </label>
              <div className="product-image-manager">
                <p>{productForm.existingImages.length + productForm.imageFiles.length} / 8 images</p>
                {productForm.existingImages.map((imagePath, index) => (
                  <div
                    className={`managed-image ${
                      productForm.featuredImageKey === imagePath
                        ? "is-featured"
                        : ""
                    }`}
                    key={`${imagePath}-${index}`}
                  >
                    <img
                      src={getApiAssetUrl(imagePath)}
                      alt="Existing product"
                    />
                    <div>
                      <label>
                        <input
                          type="checkbox"
                          checked={
                            productForm.existingImageVisibility[index]
                          }
                          onChange={() =>
                            toggleExistingVisibility(imagePath)
                          }
                        />
                        Visible to customers
                      </label>
                      {productForm.featuredImageKey === imagePath ? (
                        <strong>Featured image</strong>
                      ) : productForm.existingImageVisibility[index] ? (
                        <button
                          type="button"
                          onClick={() => setFeaturedImage(imagePath)}
                        >
                          Set as Thumbnail
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => removeExistingImage(imagePath)}
                      >
                        Remove
                      </button>
                      <label>
                        Replace
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                          onChange={(event) =>
                            replaceExistingImage(
                              imagePath,
                              event.target.files?.[0],
                            )
                          }
                        />
                      </label>
                    </div>
                  </div>
                ))}
                {productForm.imageFiles.map((imageFile, index) => (
                  <div
                    className={`managed-image ${
                      productForm.featuredImageKey === `new:${index}`
                        ? "is-featured"
                        : ""
                    }`}
                    key={`${imageFile.name}-${index}`}
                  >
                    <img
                      src={productForm.imagePreviewUrls[index]}
                      alt={`New product image ${index + 1}`}
                    />
                    <label>
                      <input
                        type="checkbox"
                        checked={productForm.newImageVisibility[index]}
                        onChange={() => toggleNewVisibility(index)}
                      />
                      Visible to customers
                    </label>
                    {productForm.featuredImageKey === `new:${index}` ? (
                      <strong>Featured image</strong>
                    ) : productForm.newImageVisibility[index] ? (
                      <button
                        type="button"
                        onClick={() => setFeaturedImage(`new:${index}`)}
                      >
                        Set as Thumbnail
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => removeNewImage(index)}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
              <label>
                Description
                <textarea
                  name="description"
                  value={productForm.description}
                  onChange={updateProductForm}
                />
              </label>
              {(formError || mutationError) && (
                <p className="login-error" role="alert">
                  {formError || mutationError}
                </p>
              )}
              <div className="product-actions">
                <button type="submit" disabled={mutationStatus === "loading"}>
                  {mutationStatus === "loading" ? "Saving..." : "Save Product"}
                </button>
                <button
                  type="button"
                  className="cancel-product-edit"
                  onClick={() => setProductForm(null)}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
          {mutationError && !productForm && (
            <p className="login-error" role="alert">
              {mutationError}
            </p>
          )}
        </section>
      )}

      <form className="product-filters" onSubmit={applyFilters}>
        <label>
          Category
          <input
            name="category"
            value={filterInputs.category}
            onChange={updateFilterInput}
            placeholder="e.g. smartphones"
          />
        </label>
        <label>
          Min price
          <input
            name="minPrice"
            type="number"
            min="0"
            step="0.01"
            value={filterInputs.minPrice}
            onChange={updateFilterInput}
          />
        </label>
        <label>
          Max price
          <input
            name="maxPrice"
            type="number"
            min="0"
            step="0.01"
            value={filterInputs.maxPrice}
            onChange={updateFilterInput}
          />
        </label>
        <button type="submit">Apply filters</button>
        <button
          type="button"
          onClick={() => {
            const cleared = { category: "", minPrice: "", maxPrice: "" };
            setFilterInputs(cleared);
            setFilters(cleared);
            setPage(1);
            setFormError("");
          }}
        >
          Clear
        </button>
      </form>
      {formError && !productForm && (
        <p className="login-error" role="alert">{formError}</p>
      )}

      <div className="search-filter">
        <input
          type="search"
          aria-label="Search current page"
          placeholder="Search this page..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      {products.length === 0 ? (
        <p className="products-message">No products match these filters.</p>
      ) : (
        <>
          <p className="product-count">
            Showing {visibleProducts.length} of {totalProducts} products
          </p>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleProducts.map((product) => {
              const isInWishlist = wishlistIds.includes(product.id);

              return (
                <article className="product-card" key={product._id}>
                  <img
                    className="product-thumbnail"
                    src={getApiAssetUrl(getProductThumbnail(product))}
                    alt={`${product.title} featured`}
                  />
                  <h2>{product.title}</h2>
                  <p>{formatPrice(product.price)}</p>
                  <p>Category: {product.category}</p>
                  <p>Rating: {product.rating ?? 0}</p>
                  <div className="product-actions">
                    <button
                      type="button"
                      onClick={() => onOpenProduct(product._id)}
                    >
                      Details
                    </button>
                    {!isAdmin && (
                      <>
                        <button
                          type="button"
                          onClick={() => onAddToCart(product.id)}
                        >
                          Add to Cart
                        </button>
                        <button
                          type="button"
                          aria-label={
                            isInWishlist
                              ? `Remove ${product.title} from wishlist`
                              : `Add ${product.title} to wishlist`
                          }
                          aria-pressed={isInWishlist}
                          onClick={() => dispatch(toggleWishlist(product.id))}
                        >
                          {isInWishlist ? "♥" : "♡"}
                        </button>
                      </>
                    )}
                    {isAdmin && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditProductForm(product)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="admin-delete-button"
                          disabled={mutationStatus === "loading"}
                          onClick={() => removeProduct(product)}
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
          <nav className="pagination" aria-label="Product pages">
            <button
              type="button"
              disabled={currentPage <= 1 || status === "loading"}
              onClick={() => setPage(currentPage - 1)}
            >
              Previous
            </button>
            <span>
              Page {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages || status === "loading"}
              onClick={() => setPage(currentPage + 1)}
            >
              Next
            </button>
            <label>
              Products per page
              <select
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(1);
                }}
              >
                {pageSizes.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
          </nav>
          {search && visibleProducts.length === 0 && (
            <p className="products-message">No products match this search on the current page.</p>
          )}
        </>
      )}
    </>
  );
}

export default ProductList;
