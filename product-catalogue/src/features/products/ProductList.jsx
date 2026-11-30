import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toggleWishlist } from "../../store";
import { fetchProducts, fetchUsdToInrRate } from "./productSlice";
import { formatPrice } from "../../utils/formatPrice";

const priceRanges = [
  { value: "all", label: "All Prices", min: 0, max: Infinity },
  { value: "under-5000", label: "Under ₹5,000", min: 0, max: 4999.99 },
  { value: "5000-20000", label: "₹5,000–₹20,000", min: 5000, max: 20000 },
  { value: "over-20000", label: "Above ₹20,000", min: 20000.01, max: Infinity },
];

function ProductList({ onAddToCart }) {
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
      <div className="product-list">
        {filteredProducts.length === 0 ? (
          <p>No products found.</p>
        ) : (
          filteredProducts.map((product) => {
            const isInWishlist = wishlistIds.includes(product.id);

            return (
              <div className="product-card" key={product.id}>
                <img src={product.thumbnail} alt={product.title} />
                <h2>{product.title}</h2>
                <p>{product.description}</p>
                <p>Category: {product.category}</p>
                <p>Price: {formatPrice(product.price, exchangeRate)}</p>
                <p>Rating: {product.rating}</p>
                <div className="product-actions">
                  <button type="button" onClick={() => onAddToCart(product.id)}>
                    Add to Cart
                  </button>
                  <button
                    type="button"
                    className={`wishlist-button ${isInWishlist ? "active" : ""}`}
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
