import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useTheme } from "./ThemeContext";
import { getApiAssetUrl } from "./api/apiClient";
import ThemeToggle from "./ThemeToggle";
import LoginPage from "./features/auth/LoginPage";
import RegisterPage from "./features/auth/RegisterPage";
import ProtectedRoute from "./features/auth/ProtectedRoute";
import CreateAdminPage from "./features/admin/CreateAdminPage";
import AdminOrders from "./features/orders/AdminOrders";
import AdminPaymentHistory from "./features/orders/AdminPaymentHistory";
import CheckoutCancelPage from "./features/orders/CheckoutCancelPage";
import CheckoutSuccessPage from "./features/orders/CheckoutSuccessPage";
import MyOrders from "./features/orders/MyOrders";
import { createCheckoutSessionRequest } from "./features/orders/ordersApi";
import ProductDetails from "./features/products/ProductDetails";
import ProductList from "./features/products/ProductList";
import { getProductThumbnail } from "./features/products/productsApi";
import {
  fetchProducts,
  fetchUsdToInrRate,
} from "./features/products/productSlice";
import {
  clearWishlist,
} from "./store";
import { logout } from "./features/auth/authSlice";
import { formatPrice } from "./utils/formatPrice";
import "./App.css";

const cartStorageKey = "product-catalogue-api-cart";

function isHashRoute(hash, route) {
  return hash === route || hash.startsWith(`${route}?`);
}

function loadCart() {
  try {
    const savedCart = localStorage.getItem(cartStorageKey);
    if (!savedCart) return [];

    const parsedCart = JSON.parse(savedCart);
    if (!Array.isArray(parsedCart)) {
      throw new Error("Saved cart data must be an array.");
    }

    return parsedCart.filter(
      (item) =>
        item &&
        Number.isInteger(item.id) &&
        Number.isInteger(item.quantity) &&
        item.quantity > 0,
    );
  } catch (error) {
    console.error("Unable to load the saved cart from local storage.", error);
    return [];
  }
}

function getProductIdFromHash(hash) {
  const match = hash.match(/^#product\/(.+)$/);
  if (!match) return null;

  try {
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}

function App() {
  const { theme } = useTheme();
  const dispatch = useDispatch();
  const isAuthenticated = useSelector(
    (state) => state.auth.isAuthenticated,
  );
  const user = useSelector((state) => state.auth.user);
  const isAdmin = user?.role === "admin";
  const cachedProducts = useSelector((state) => state.products.byMongoId);
  const products = useMemo(
    () => Object.values(cachedProducts),
    [cachedProducts],
  );
  const productsStatus = useSelector((state) => state.products.status);
  const productsError = useSelector((state) => state.products.error);
  const exchangeRate = useSelector((state) => state.products.exchangeRate);
  const exchangeRateStatus = useSelector(
    (state) => state.products.exchangeRateStatus,
  );
  const exchangeRateError = useSelector(
    (state) => state.products.exchangeRateError,
  );
  const wishlistIds = useSelector((state) => state.wishlist.productIds);
  const [cart, setCart] = useState(loadCart);
  const [isCartPage, setIsCartPage] = useState(() => window.location.hash === "#cart");
  const [isWishlistPage, setIsWishlistPage] = useState(
    () => window.location.hash === "#wishlist",
  );
  const [isAdminPage, setIsAdminPage] = useState(
    () => window.location.hash === "#admin",
  );
  const [isCreateAdminPage, setIsCreateAdminPage] = useState(
    () => window.location.hash === "#create-admin",
  );
  const [isMyOrdersPage, setIsMyOrdersPage] = useState(
    () => window.location.hash === "#my-orders",
  );
  const [isLoginPage, setIsLoginPage] = useState(
    () => window.location.hash === "#login",
  );
  const [isRegisterPage, setIsRegisterPage] = useState(
    () => window.location.hash === "#register",
  );
  const [isCheckoutSuccessPage, setIsCheckoutSuccessPage] = useState(() =>
    isHashRoute(window.location.hash, "#checkout-success"),
  );
  const [isCheckoutCancelPage, setIsCheckoutCancelPage] = useState(() =>
    isHashRoute(window.location.hash, "#checkout-cancel"),
  );
  const [productDetailId, setProductDetailId] = useState(() =>
    getProductIdFromHash(window.location.hash),
  );
  const [checkoutStatus, setCheckoutStatus] = useState("idle");
  const [checkoutError, setCheckoutError] = useState("");
  const productsById = new Map(products.map((product) => [product.id, product]));

  useEffect(() => {
    dispatch(fetchProducts({ page: 1, limit: 10 }));
    dispatch(fetchUsdToInrRate());
  }, [dispatch]);

  useEffect(() => {
    const syncPageWithHash = () => {
      setIsCartPage(window.location.hash === "#cart");
      setIsWishlistPage(window.location.hash === "#wishlist");
      setIsAdminPage(window.location.hash === "#admin");
      setIsCreateAdminPage(window.location.hash === "#create-admin");
      setIsMyOrdersPage(window.location.hash === "#my-orders");
      setIsLoginPage(window.location.hash === "#login");
      setIsRegisterPage(window.location.hash === "#register");
      setIsCheckoutSuccessPage(
        isHashRoute(window.location.hash, "#checkout-success"),
      );
      setIsCheckoutCancelPage(
        isHashRoute(window.location.hash, "#checkout-cancel"),
      );
      setProductDetailId(getProductIdFromHash(window.location.hash));
    };
    window.addEventListener("hashchange", syncPageWithHash);

    return () => window.removeEventListener("hashchange", syncPageWithHash);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(cartStorageKey, JSON.stringify(cart));
    } catch (error) {
      console.error("Unable to save the cart to local storage.", error);
    }
  }, [cart]);

  useEffect(() => {
    if (
      isAdmin &&
      (isCartPage || isWishlistPage || isMyOrdersPage)
    ) {
      window.location.hash = "#admin";
    }
  }, [isAdmin, isCartPage, isWishlistPage, isMyOrdersPage]);

  const openCart = () => {
    window.location.hash = "#cart";
  };

  const openWishlist = () => {
    window.location.hash = "#wishlist";
  };

  const openLogin = () => {
    window.location.hash = "#login";
  };

  const openRegister = () => {
    window.location.hash = "#register";
  };

  const openAdmin = () => {
    window.location.hash = "#admin";
  };

  const openCreateAdmin = () => {
    window.location.hash = "#create-admin";
  };

  const openMyOrders = () => {
    window.location.hash = "#my-orders";
  };

  const openProductDetails = (productId) => {
    window.location.hash = `#product/${encodeURIComponent(productId)}`;
  };

  const openCatalogue = () => {
    window.location.hash = "";
  };

  const addToCart = (productId) => {
    setCart((currentCart) => {
      const existingItem = currentCart.find((item) => item.id === productId);

      if (existingItem) {
        return currentCart.map((item) =>
          item.id === productId ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }

      return [...currentCart, { id: productId, quantity: 1 }];
    });
  };

  const updateQuantity = (productId, change) => {
    setCart((currentCart) =>
      currentCart
        .map((item) =>
          item.id === productId ? { ...item, quantity: item.quantity + change } : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const removeFromCart = (productId) => {
    setCart((currentCart) => currentCart.filter((item) => item.id !== productId));
  };

  const checkout = async () => {
    setCheckoutStatus("loading");
    setCheckoutError("");

    const products = visibleCart.map((item) => {
      const product = productsById.get(item.id);
      return {
        productId: product._id,
        quantity: item.quantity,
      };
    });

    try {
      const response = await createCheckoutSessionRequest(products);
      const sessionUrl = response?.data?.sessionUrl;

      if (typeof sessionUrl !== "string" || sessionUrl === "") {
        throw new Error("Stripe did not return a Checkout Session URL.");
      }

      window.location.assign(sessionUrl);
    } catch (error) {
      setCheckoutError(
        error?.response?.data?.message ||
          error?.message ||
          "Unable to start Stripe Checkout.",
      );
      setCheckoutStatus("failed");
    }
  };

  const visibleCart =
    productsStatus === "succeeded"
      ? cart.filter((item) => productsById.has(item.id))
      : cart;
  const cartItemCount = visibleCart.reduce(
    (total, item) => total + item.quantity,
    0,
  );
  const cartTotal = visibleCart.reduce((total, item) => {
    const product = productsById.get(item.id);
    return total + (product ? product.price * item.quantity : 0);
  }, 0);

  const wishlistProducts = wishlistIds
    .map((id) => productsById.get(id))
    .filter((product) => product !== undefined);
  const catalogueIsLoading =
    productsStatus === "loading" ||
    productsStatus === "idle" ||
    exchangeRateStatus === "loading" ||
    exchangeRateStatus === "idle";
  const catalogueError = [productsError, exchangeRateError]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={`container ${theme}-theme`}>
      <header className="mb-8 grid grid-cols-1 items-center gap-3 md:grid-cols-[1fr_auto_1fr]">
        <h1 className="m-0 text-2xl font-bold md:col-start-2 md:row-start-1 md:text-3xl">
          {isRegisterPage
            ? "Create Account"
            : isCheckoutSuccessPage
              ? "Payment Successful"
            : isCheckoutCancelPage
              ? "Checkout Cancelled"
            : isCreateAdminPage
              ? "Create Admin"
            : isMyOrdersPage
              ? "My Orders"
            : isLoginPage
            ? "Sign In"
            : isAdminPage
              ? "Admin Dashboard"
              : productDetailId
                ? "Product Details"
            : isCartPage
              ? "Your Cart"
              : isWishlistPage
                ? "Your Wishlist"
                : "Product Catalogue"}
        </h1>
        <div className="flex flex-wrap items-center justify-center gap-2 md:col-start-3 md:row-start-1 md:justify-end">
          <ThemeToggle />
          {isAuthenticated ? (
            <>
              {user && (
                <span className="authenticated-user">
                  {user.name || user.email} ({user.role})
                </span>
              )}
              <button
                type="button"
                className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                onClick={() => dispatch(logout())}
              >
                Sign out
              </button>
            </>
          ) : (
            !isLoginPage && !isRegisterPage && (
              <button
                type="button"
                className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                onClick={openLogin}
              >
                Sign in
              </button>
            )
          )}
          {!isAuthenticated && isLoginPage && (
            <button
              type="button"
              className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              onClick={openRegister}
            >
              Create account
            </button>
          )}
          {!isAuthenticated && isRegisterPage && (
            <button
              type="button"
              className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              onClick={openLogin}
            >
              Sign in
            </button>
          )}
          {isAuthenticated && isAdmin && !isAdminPage && (
            <button
              type="button"
              className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              onClick={openAdmin}
            >
              Admin Dashboard
            </button>
          )}
          {isAuthenticated && isAdmin && isAdminPage && (
            <button
              type="button"
              className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              onClick={openCreateAdmin}
            >
              Create Admin
            </button>
          )}
          {!isAdmin &&
            isAuthenticated &&
            !isMyOrdersPage && (
            <button
              type="button"
              className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              onClick={openMyOrders}
            >
              My Orders
            </button>
          )}
          {!isAdmin &&
            !isCartPage &&
            !isLoginPage &&
            !isRegisterPage &&
            !isCheckoutSuccessPage &&
            !isCheckoutCancelPage &&
            !isMyOrdersPage && (
            <button
              type="button"
              className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              onClick={openCart}
            >
              Cart ({cartItemCount})
            </button>
          )}
          {!isAdmin &&
            !isWishlistPage &&
            !isLoginPage &&
            !isRegisterPage &&
            !isMyOrdersPage && (
            <button
              type="button"
              className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              onClick={openWishlist}
            >
              Wishlist ({wishlistIds.length})
            </button>
          )}
          {!isAdmin &&
            (isCartPage ||
            isWishlistPage ||
            isAdminPage ||
            isLoginPage ||
            isRegisterPage ||
            isCheckoutSuccessPage ||
            isCheckoutCancelPage ||
            isMyOrdersPage ||
            productDetailId) && (
            <button
              type="button"
              className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              onClick={openCatalogue}
            >
              Continue Shopping
            </button>
          )}
        </div>
      </header>
      {isAdmin && (isCartPage || isWishlistPage || isMyOrdersPage) ? null :
      isCreateAdminPage ? (
        <ProtectedRoute requiredRole="admin">
          <CreateAdminPage />
        </ProtectedRoute>
      ) : isRegisterPage ? (
        <RegisterPage onOpenLogin={openLogin} />
      ) : isLoginPage ? (
        <LoginPage
          onLoginSuccess={openCatalogue}
          onOpenRegister={openRegister}
        />
      ) : isAdminPage ? (
        <ProtectedRoute requiredRole="admin">
          <section className="admin-dashboard">
            <p>Manage catalogue products stored by the backend.</p>
            <AdminPaymentHistory />
            <AdminOrders />
            <ProductList
              onAddToCart={addToCart}
              onOpenProduct={openProductDetails}
              isAdmin
            />
          </section>
        </ProtectedRoute>
      ) : isMyOrdersPage ? (
        <ProtectedRoute requiredRole="user">
          <MyOrders />
        </ProtectedRoute>
      ) : isCheckoutSuccessPage ? (
        <CheckoutSuccessPage onContinueShopping={openCatalogue} />
      ) : isCheckoutCancelPage ? (
        <CheckoutCancelPage onContinueShopping={openCatalogue} />
      ) : productDetailId ? (
        <ProductDetails
          productId={productDetailId}
          onBack={openCatalogue}
          onAddToCart={addToCart}
          isAdmin={isAdmin}
        />
      ) : isWishlistPage ? (
        <ProtectedRoute>
          <section className="wishlist" aria-labelledby="wishlist-title">
            <div className="cart-heading">
              <h2 id="wishlist-title">
                {wishlistIds.length} {wishlistIds.length === 1 ? "item" : "items"}
              </h2>
              {wishlistIds.length > 0 && (
                <button
                  type="button"
                  className="clear-cart"
                  onClick={() => dispatch(clearWishlist())}
                >
                  Clear Wishlist
                </button>
              )}
            </div>
            {wishlistIds.length === 0 ? (
              <p>Your wishlist is empty.</p>
            ) : productsStatus !== "succeeded" ||
              exchangeRateStatus !== "succeeded" ? (
              <p role="alert">
                {catalogueIsLoading
                  ? "Loading wishlist products..."
                  : `Could not load wishlist products: ${catalogueError}`}
              </p>
            ) : wishlistProducts.length === 0 ? (
              <p>These products are no longer available.</p>
            ) : (
              <ul className="wishlist-items">
                {wishlistProducts.map((product) => (
                  <li className="wishlist-item" key={product.id}>
                    <img
                      src={getApiAssetUrl(
                        getProductThumbnail(product),
                      )}
                      alt=""
                    />
                    <div className="cart-product-info">
                      <h3>{product.title}</h3>
                      <p>{product.category}</p>
                      <p>{formatPrice(product.price, exchangeRate)}</p>
                    </div>
                    <button
                      type="button"
                      className="wishlist-action"
                      onClick={() => addToCart(product.id)}
                    >
                      Add to Cart
                    </button>
                    <button
                      type="button"
                      className="remove-cart-item"
                      onClick={() => dispatch(removeFromWishlist(product.id))}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </ProtectedRoute>
      ) : isCartPage ? (
        <ProtectedRoute>
          <section className="cart" aria-labelledby="cart-title">
            <div className="cart-heading">
              <h2 id="cart-title">
                {cartItemCount} {cartItemCount === 1 ? "item" : "items"}
              </h2>
              {visibleCart.length > 0 && (
                <button
                  type="button"
                  className="clear-cart"
                  onClick={() => setCart([])}
                >
                  Clear Cart
                </button>
              )}
            </div>
            {visibleCart.length === 0 ? (
              <p>Your cart is empty.</p>
            ) : productsStatus !== "succeeded" ||
              exchangeRateStatus !== "succeeded" ? (
              <p role="alert">
                {catalogueIsLoading
                  ? "Loading cart products..."
                  : `Could not load cart products: ${catalogueError}`}
              </p>
            ) : (
              <>
                <ul className="cart-items">
                  {visibleCart.map((item) => {
                    const product = productsById.get(item.id);
                    if (!product) return null;

                    return (
                      <li className="cart-item" key={product.id}>
                        <img
                          src={getApiAssetUrl(
                            getProductThumbnail(product),
                          )}
                          alt=""
                        />
                        <div className="cart-product-info">
                          <h3>{product.title}</h3>
                          <p>{formatPrice(product.price, exchangeRate)} each</p>
                        </div>
                        <div className="cart-quantity">
                          <button
                            type="button"
                            aria-label={`Decrease quantity of ${product.title}`}
                            onClick={() => updateQuantity(product.id, -1)}
                          >
                            −
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            type="button"
                            aria-label={`Increase quantity of ${product.title}`}
                            onClick={() => updateQuantity(product.id, 1)}
                          >
                            +
                          </button>
                        </div>
                        <p className="cart-line-total">
                          {formatPrice(
                            product.price * item.quantity,
                            exchangeRate,
                          )}
                        </p>
                        <button
                          type="button"
                          className="remove-cart-item"
                          onClick={() => removeFromCart(product.id)}
                        >
                          Remove
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <p className="cart-total">
                  Total: {formatPrice(cartTotal, exchangeRate)}
                </p>
                {checkoutError && (
                  <p className="login-error" role="alert">
                    {checkoutError}
                  </p>
                )}
                <button
                  type="button"
                  disabled={checkoutStatus === "loading"}
                  onClick={checkout}
                >
                  {checkoutStatus === "loading"
                    ? "Redirecting..."
                    : "Proceed to Checkout"}
                </button>
              </>
            )}
          </section>
        </ProtectedRoute>
      ) : (
        <ProductList
          onAddToCart={addToCart}
          onOpenProduct={openProductDetails}
          isAdmin={user?.role === "admin"}
        />
      )}
    </div>
  );
}

export default App;
