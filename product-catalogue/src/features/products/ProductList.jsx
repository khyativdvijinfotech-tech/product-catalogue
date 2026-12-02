import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toggleWishlist } from "../../store";
import {
  addProduct,
  deleteProduct,
  fetchProducts,
  fetchUsdToInrRate,
  updateProduct,
} from "./productSlice";
import { formatPrice } from "../../utils/formatPrice";

const priceRanges = [
  { value: "all", label: "All Prices", min: 0, max: Infinity },
  { value: "under-5000", label: "Under ₹5,000", min: 0, max: 4999.99 },
  { value: "5000-20000", label: "₹5,000–₹20,000", min: 5000, max: 20000 },
  { value: "over-20000", label: "Above ₹20,000", min: 20000.01, max: Infinity },
];

function ProductList({ onAddToCart, isAdmin = false }) {
  const dispatch = useDispatch();
  const products = useSelector((state) => state.products.items);
  const status = useSelector((state) => state.products.status);
  const error = useSelector((state) => state.products.error);
  const exchangeRate = useSelector((state) => state.products.exchangeRate);
  const exchangeRateDate = useSelector((state) => state.products.exchangeRateDate);
  const exchangeRateStatus = useSelector(
    (state) => state.products.exchangeRateStatus,
  );
  const exchangeRateError = useSelector(
    (state) => state.products.exchangeRateError,
  );
  const wishlistIds = useSelector((state) => state.wishlist.productIds);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [priceRange, setPriceRange] = useState("all");
  const [productForm, setProductForm] = useState(null);
  const [formError, setFormError] = useState("");

  const openNewProductForm = () => {
    setFormError("");
    setProductForm({
      id: null,
      title: "",
      description: "",
      category: "",
      price: "",
      thumbnail: "",
    });
  };

  const openEditProductForm = (product) => {
    setFormError("");
    setProductForm({ ...product, price: String(product.price) });
  };

  const updateFormField = (event) => {
    const { name, value } = event.target;
    setProductForm((currentForm) => ({ ...currentForm, [name]: value }));
  };

  const saveProduct = (event) => {
    event.preventDefault();
    const product = {
      title: productForm.title.trim(),
      description: productForm.description.trim(),
      category: productForm.category.trim(),
      price: Number(productForm.price),
      thumbnail: productForm.thumbnail.trim(),
    };

    if (
      !product.title ||
      !product.category ||
      !product.thumbnail ||
      !Number.isFinite(product.price) ||
      product.price <= 0
    ) {
      setFormError("Enter a title, category, image URL, and price above zero.");
      return;
    }

    if (productForm.id === null) {
      dispatch(addProduct(product));
    } else {
      dispatch(updateProduct({ ...product, id: productForm.id }));
    }
    setProductForm(null);
  };

  const removeProduct = (product) => {
    if (window.confirm(`Delete "${product.title}" from the catalogue?`)) {
      dispatch(deleteProduct(product.id));
    }
  };

  const selectedPriceRange = priceRanges.find(
    (range) => range.value === priceRange,
  );
  const categories = [...new Set(products.map((product) => product.category))];
  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.title
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesCategory =
      category === "all" || product.category === category;
    const priceInInr = product.price * exchangeRate;
    const matchesPrice =
      priceInInr >= selectedPriceRange.min &&
      priceInInr <= selectedPriceRange.max;

    return matchesSearch && matchesCategory && matchesPrice;
  });

  if (status === "loading" || status === "idle") {
    return <p className="products-message">Loading products...</p>;
  }

  if (status === "failed") {
    return (
      <div className="products-message" role="alert">
        <p>Could not load products: {error}</p>
        <button type="button" onClick={() => dispatch(fetchProducts())}>
          Try Again
        </button>
      </div>
    );
  }

  if (exchangeRateStatus === "loading" || exchangeRateStatus === "idle") {
    return <p className="products-message">Loading the latest exchange rate...</p>;
  }

  if (exchangeRateStatus === "failed") {
    return (
      <div className="products-message" role="alert">
        <p>Could not load the USD to INR exchange rate: {exchangeRateError}</p>
        <button type="button" onClick={() => dispatch(fetchUsdToInrRate())}>
          Retry Exchange Rate
        </button>
      </div>
    );
  }

  return (
    <>
      {isAdmin && (
        <section className="admin-product-tools" aria-labelledby="admin-tools-title">
          <div className="admin-product-heading">
            <h2 id="admin-tools-title">Product management</h2>
            <button type="button" onClick={openNewProductForm}>
              Add Product
            </button>
          </div>
          {productForm && (
            <form className="admin-product-form" onSubmit={saveProduct}>
              <h3>{productForm.id === null ? "Add Product" : "Edit Product"}</h3>
              <label>
                Product name
                <input
                  name="title"
                  required
                  value={productForm.title}
                  onChange={updateFormField}
                />
              </label>
              <label>
                Category
                <input
                  name="category"
                  required
                  value={productForm.category}
                  onChange={updateFormField}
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
                  onChange={updateFormField}
                />
              </label>
              <label>
                Image URL
                <input
                  name="thumbnail"
                  type="url"
                  required
                  value={productForm.thumbnail}
                  onChange={updateFormField}
                />
              </label>
              <label>
                Description
                <textarea
                  name="description"
                  value={productForm.description}
                  onChange={updateFormField}
                />
              </label>
              {formError && <p className="login-error" role="alert">{formError}</p>}
              <div className="product-actions">
                <button type="submit">Save Product</button>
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
        </section>
      )}
      <p className="exchange-rate">
        Exchange rate: $1 = ₹{exchangeRate.toFixed(2)} (rate date: {exchangeRateDate})
      </p>
      <div className="search-filter">
        <input
          type="text"
          placeholder="Search products..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <select
          aria-label="Filter by category"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        >
          <option value="all">All Categories</option>
          {categories.map((productCategory) => (
            <option key={productCategory} value={productCategory}>
              {productCategory}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by price range"
          value={priceRange}
          onChange={(event) => setPriceRange(event.target.value)}
        >
          {priceRanges.map((range) => (
            <option key={range.value} value={range.value}>
              {range.label}
            </option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filteredProducts.length === 0 ? (
          <p>No products found.</p>
        ) : (
          filteredProducts.map((product) => {
            const isInWishlist = wishlistIds.includes(product.id);

            return (
              <div
                className="product-card group rounded-xl border border-[var(--border-color)] bg-[var(--surface-background)] p-4 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg"
                key={product.id}
              >
                <img
                  className="h-40 w-full rounded-lg object-contain transition-transform duration-200 group-hover:scale-105"
                  src={product.thumbnail}
                  alt={product.title}
                />
                <h2 className="mt-4 text-xl font-semibold">{product.title}</h2>
                <p className="mt-2 text-sm text-[var(--muted-color)]">{product.description}</p>
                <p className="mt-2 text-sm text-[var(--muted-color)]">Category: {product.category}</p>
                <p className="mt-2 font-semibold">Price: {formatPrice(product.price, exchangeRate)}</p>
                <p className="mt-2 text-sm text-[var(--muted-color)]">Rating: {product.rating}</p>
                <div className="product-actions">
                  <button
                    className="rounded-md border px-3 py-2 transition-colors hover:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                    type="button"
                    onClick={() => onAddToCart(product.id)}
                  >
                    Add to Cart
                  </button>
                  <button
                    className={`wishlist-button rounded-md border px-3 py-2 transition-colors hover:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 ${isInWishlist ? "active" : ""}`}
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
                  {isAdmin && (
                    <>
                      <button
                        className="admin-edit-button rounded-md border px-3 py-2 transition-colors hover:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                        type="button"
                        onClick={() => openEditProductForm(product)}
                      >
                        Edit
                      </button>
                      <button
                        className="admin-delete-button rounded-md border px-3 py-2 transition-colors hover:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                        type="button"
                        onClick={() => removeProduct(product)}
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </>
  );
}

export default ProductList;
