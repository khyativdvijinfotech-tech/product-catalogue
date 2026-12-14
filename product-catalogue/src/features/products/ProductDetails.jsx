import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { getApiAssetUrl } from "../../api/apiClient";
import { fetchProductById } from "./productSlice";
import {
  getProductThumbnail,
  getVisibleProductImages,
} from "./productsApi";

function formatPrice(price) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(price);
}

function ProductDetails({ productId, onBack, onAddToCart, isAdmin = false }) {
  const dispatch = useDispatch();
  const detail = useSelector((state) => state.products.details[productId]);

  useEffect(() => {
    if (productId) {
      dispatch(fetchProductById(productId));
    }
  }, [dispatch, productId]);

  if (!detail || detail.status === "loading") {
    return <p className="products-message">Loading product details...</p>;
  }

  if (detail.status === "failed") {
    return (
      <div className="products-message" role="alert">
        <p>Could not load product: {detail.error}</p>
        <button type="button" onClick={() => dispatch(fetchProductById(productId))}>
          Try Again
        </button>
        <button type="button" onClick={onBack}>
          Back to products
        </button>
      </div>
    );
  }

  const product = detail.product;
  const images = getVisibleProductImages(product);
  const thumbnail = getProductThumbnail(product);

  if (!product) {
    return <p className="products-message">Product not found.</p>;
  }

  return (
    <article className="product-detail">
      <button type="button" onClick={onBack}>
        Back to products
      </button>
      <div className="product-detail-images">
        <img
          className="product-primary-image"
          src={getApiAssetUrl(thumbnail)}
          alt={`${product.title} featured`}
        />
        <div className="product-image-gallery">
        {images.map((image, index) => (
          <img
            key={`${image}-${index}`}
            src={getApiAssetUrl(image)}
            alt={`${product.title} image ${index + 1}`}
          />
        ))}
        </div>
      </div>
      <div>
        <h2>{product.title}</h2>
        <p>{product.description || "No description available."}</p>
        <dl>
          <div>
            <dt>Price</dt>
            <dd>{formatPrice(product.price)}</dd>
          </div>
          <div>
            <dt>Category</dt>
            <dd>{product.category}</dd>
          </div>
          <div>
            <dt>Rating</dt>
            <dd>{product.rating ?? 0} / 5</dd>
          </div>
          <div>
            <dt>Catalogue ID</dt>
            <dd>{product.id}</dd>
          </div>
          <div>
            <dt>Product record ID</dt>
            <dd>{product._id}</dd>
          </div>
        </dl>
        {!isAdmin && (
          <button type="button" onClick={() => onAddToCart(product.id)}>
            Add to Cart
          </button>
        )}
      </div>
    </article>
  );
}

export default ProductDetails;
