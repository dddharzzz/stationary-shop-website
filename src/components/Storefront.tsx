"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  LoaderCircle,
  LogIn,
  LogOut,
  Minus,
  PackageCheck,
  Plus,
  Search,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { buildUpiUri, formatRupees } from "@/lib/format";
import { Receipt, type OrderRecord } from "@/components/Receipt";

type Product = {
  id: number;
  name: string;
  description: string;
  category: string;
  pricePaise: number;
  stock: number;
  imageUrl: string;
};

type CartLine = { product: Product; quantity: number };
type User = { id: number; email: string; role: "ADMIN" | "CUSTOMER" };
type Quote = {
  items: Array<{
    productId: number;
    unitPricePaise: number;
    stock: number;
    quantity: number;
  }>;
  totalPaise: number;
  upiId: string;
};

const categories = ["All items", "Notebooks", "Writing", "Lab Essentials", "Drawing", "Calculators", "Accessories"];
const CART_STORAGE_KEY = "psg-store-cart";
const CART_UPDATED_EVENT = "psg-store-cart-updated";

function subscribeToCart(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CART_UPDATED_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CART_UPDATED_EVENT, onChange);
  };
}

function getCartSnapshot(): string {
  try {
    return localStorage.getItem(CART_STORAGE_KEY) ?? "[]";
  } catch (error) {
    console.error("Saved cart could not be read:", error);
    return "[]";
  }
}

function parseCart(snapshot: string): CartLine[] {
  try {
    const data: unknown = JSON.parse(snapshot);
    if (!Array.isArray(data)) return [];
    return data.filter((line): line is CartLine => {
      if (typeof line !== "object" || line === null || !("product" in line) || !("quantity" in line)) {
        return false;
      }
      const product = line.product;
      return (
        typeof line.quantity === "number" &&
        Number.isInteger(line.quantity) &&
        line.quantity > 0 &&
        typeof product === "object" &&
        product !== null &&
        "id" in product &&
        typeof product.id === "number" &&
        "stock" in product &&
        typeof product.stock === "number"
      );
    });
  } catch (error) {
    console.warn("Saved cart data is invalid:", error);
    return [];
  }
}

function ProductArtwork({ product }: { product: Product }) {
  return (
    <div
      className="product-artwork"
      role="img"
      aria-label={product.name}
      style={{ backgroundImage: `linear-gradient(180deg, transparent 56%, rgba(19,35,29,.28)), url("${product.imageUrl}")` }}
    >
      <span className="category-chip">{product.category}</span>
    </div>
  );
}

export function Storefront() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const cartSnapshot = useSyncExternalStore(subscribeToCart, getCartSnapshot, () => "[]");
  const cart = useMemo(() => parseCart(cartSnapshot), [cartSnapshot]);
  const [user, setUser] = useState<User | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All items");
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [receipt, setReceipt] = useState<OrderRecord | null>(null);

  function setCart(update: (current: CartLine[]) => CartLine[]) {
    try {
      const next = update(parseCart(getCartSnapshot()));
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(CART_UPDATED_EVENT));
    } catch (cartError) {
      setError(cartError instanceof Error ? cartError.message : "The cart could not be updated.");
    }
  }

  useEffect(() => {
    async function load() {
      try {
        const [productResponse, userResponse] = await Promise.all([
          fetch("/api/products"),
          fetch("/api/auth/me"),
        ]);
        if (!productResponse.ok) throw new Error("Products could not be loaded.");
        const productData = await productResponse.json();
        setProducts(productData);
        if (userResponse.ok) {
          const userData = await userResponse.json();
          setUser(userData.user);
        } else {
          setNotice("Some account details could not be loaded. Refresh to try again.");
        }
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "The store could not be loaded.");
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = cart.reduce((sum, line) => sum + line.product.pricePaise * line.quantity, 0);
  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory = category === "All items" || product.category === category;
      const matchesSearch =
        !query ||
        `${product.name} ${product.description} ${product.category}`.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [category, products, search]);

  function addToCart(product: Product) {
    setNotice("");
    const existing = cart.find((line) => line.product.id === product.id);
    if (existing && existing.quantity >= product.stock) {
      setNotice(`Only ${product.stock} ${product.name} available.`);
      return;
    }
    if (product.stock < 1) return;
    setCart((current) => {
      const currentLine = current.find((line) => line.product.id === product.id);
      if (currentLine) {
        return current.map((line) =>
          line.product.id === product.id
            ? { ...line, product, quantity: Math.min(line.quantity + 1, product.stock) }
            : line,
        );
      }
      return [...current, { product, quantity: 1 }];
    });
  }

  function changeQuantity(productId: number, quantity: number) {
    setCart((current) =>
      current
        .map((line) => {
          if (line.product.id !== productId) return line;
          return { ...line, quantity: Math.min(Math.max(1, quantity), line.product.stock) };
        })
        .filter((line) => line.product.stock > 0),
    );
  }

  function removeFromCart(productId: number) {
    setCart((current) => current.filter((line) => line.product.id !== productId));
  }

  async function prepareCheckout() {
    if (!user) {
      router.push("/login?next=%2F");
      return;
    }
    if (cart.length === 0) return;
    setError("");
    setCheckoutBusy(true);
    try {
      const response = await fetch("/api/checkout/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: cart.map(({ product, quantity }) => ({ productId: product.id, quantity })) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not prepare checkout.");

      const quoteItems = data.items as Quote["items"];
      setCart((current) =>
        current.map((line) => {
          const quoted = quoteItems.find((item) => item.productId === line.product.id);
          return quoted
            ? {
                ...line,
                product: {
                  ...line.product,
                  pricePaise: quoted.unitPricePaise,
                  stock: quoted.stock,
                },
              }
            : line;
        }),
      );
      setQuote({ items: quoteItems, totalPaise: data.totalPaise, upiId: data.upiId });
      setCartOpen(false);
      setCheckoutOpen(true);
    } catch (checkoutError) {
      setError(checkoutError instanceof Error ? checkoutError.message : "Could not prepare checkout.");
    } finally {
      setCheckoutBusy(false);
    }
  }

  async function placeOrder() {
    if (!quote || !user) return;
    setError("");
    setCheckoutBusy(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expectedTotalPaise: quote.totalPaise,
          items: quote.items.map(({ productId, quantity }) => ({ productId, quantity })),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Order could not be placed.");

      setReceipt(data as OrderRecord);
      setCart(() => []);
      setQuote(null);
      setCheckoutOpen(false);
      setProducts((current) =>
        current.map((product) => {
          const purchased = quote.items.find((item) => item.productId === product.id);
          return purchased
            ? {
                ...product,
                pricePaise: purchased.unitPricePaise,
                stock: purchased.stock - purchased.quantity,
              }
            : product;
        }),
      );
    } catch (orderError) {
      setError(orderError instanceof Error ? orderError.message : "Order could not be placed.");
    } finally {
      setCheckoutBusy(false);
    }
  }

  async function signOut() {
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Unable to sign out.");
      setUser(null);
      setNotice("You have signed out.");
    } catch (signOutError) {
      setError(signOutError instanceof Error ? signOutError.message : "Unable to sign out.");
    }
  }

  const upiUri = buildUpiUri(quote?.totalPaise ?? 0, quote?.upiId ?? "");

  return (
    <div className="store-shell">
      <div className="announcement">
        <Sparkles size={14} /> Your campus essentials, all in one place <span className="announcement-dot">•</span> Made for PSG iTech
      </div>
      <header className="site-header">
        <Link href="/" className="brand-lockup" aria-label="PSG iTech Stationary Store home">
          <span className="brand-mark">P</span>
          <span><strong>PSG iTech</strong><small>Stationary Store</small></span>
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          <a href="#shop">Shop</a>
          <a href="#why-us">Why us</a>
          {user && user.role === "CUSTOMER" && <Link href="/orders">My orders</Link>}
          {user?.role === "ADMIN" && <Link href="/admin">Admin dashboard</Link>}
        </nav>
        <div className="header-actions">
          {user ? (
            <>
              <span className="user-email">{user.email}</span>
              <button type="button" className="icon-button signout-button" onClick={signOut} aria-label="Sign out"><LogOut size={18} /></button>
            </>
          ) : (
            <Link href="/login" className="login-link"><LogIn size={16} /> Sign in</Link>
          )}
          <button type="button" className="cart-button" onClick={() => setCartOpen(true)} aria-label={`Open cart, ${cartCount} items`}>
            <ShoppingBag size={18} /><span>Cart</span><b>{cartCount}</b>
          </button>
        </div>
      </header>

      <main>
        <section className="hero-section">
          <div className="hero-copy">
            <span className="eyebrow"><span className="eyebrow-spark">✳</span> The campus supply corner</span>
            <h1>Good ideas<br />start with <em>good supplies.</em></h1>
            <p>From lecture notes to lab days, find the everyday essentials that keep your college journey moving.</p>
            <a className="button-primary hero-cta" href="#shop">Explore the store <ArrowRight size={17} /></a>
            <div className="hero-note"><span className="avatar-stack"><i>✎</i><i>⌁</i><i>✦</i></span><span>Picked for your campus life</span><ArrowDownRight size={16} /></div>
          </div>
          <div className="hero-visual">
            <div className="hero-photo">
              <span className="photo-tag"><BookOpen size={15} /> Ideas in progress</span>
              <div className="hero-photo-caption"><span>MAKE ROOM<br />FOR YOUR NEXT<br /><em>BIG IDEA.</em></span><span className="scribble">✳</span></div>
            </div>
            <div className="hero-sticker"><span>STUDY<br />SUPPLY<br />CLUB</span><span>✦</span></div>
            <div className="hero-mini-note"><Sparkles size={16} /><span>Thoughtful finds<br />for every semester</span></div>
          </div>
          <div className="hero-index">01 <span>—</span> 04</div>
        </section>

        <section className="benefit-strip" id="why-us">
          <div><span className="benefit-icon"><PackageCheck size={19} /></span><span><b>Campus-ready picks</b><small>Chosen for college life</small></span></div>
          <div><span className="benefit-icon"><Sparkles size={19} /></span><span><b>Quality that lasts</b><small>Study smarter, every day</small></span></div>
          <div><span className="benefit-icon"><ShoppingBag size={19} /></span><span><b>Easy UPI checkout</b><small>Quick, simple and secure</small></span></div>
          <div><span className="benefit-icon"><Clock3 size={19} /></span><span><b>Ready when you are</b><small>Order anytime, on campus</small></span></div>
        </section>

        <section id="shop" className="catalog-section">
          <div className="catalog-heading">
            <div>
              <span className="eyebrow">The stationery edit</span>
              <h2>Small things.<br className="mobile-break" /> <em>Big semesters.</em></h2>
            </div>
            <p>Useful little things that make every class, project and late-night idea a little easier.</p>
          </div>

          <div className="catalog-controls">
            <div className="category-tabs" role="tablist" aria-label="Product categories">
              {categories.map((option) => (
                <button key={option} type="button" className={category === option ? "category-tab active" : "category-tab"} onClick={() => setCategory(option)}>
                  {option}
                </button>
              ))}
            </div>
            <label className="search-field"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find your next favourite" aria-label="Search products" /><ChevronDown size={14} className="search-chevron" /></label>
          </div>

          {notice && <p className="notice-banner"><Check size={15} />{notice}<button type="button" onClick={() => setNotice("")} aria-label="Dismiss"><X size={15} /></button></p>}
          {error && !checkoutOpen && !receipt && <p role="alert" className="error-banner">{error}<button type="button" onClick={() => setError("")}><X size={15} /></button></p>}
          {loading ? (
            <div className="loading-state"><LoaderCircle className="animate-spin" /> Loading campus favourites…</div>
          ) : filteredProducts.length ? (
            <div className="product-grid">
              {filteredProducts.map((product, index) => {
                const inCart = cart.find((line) => line.product.id === product.id)?.quantity ?? 0;
                return (
                  <article key={product.id} className="product-card">
                    <ProductArtwork product={product} />
                    <div className="product-info">
                      <div className="product-title-row"><h3>{product.name}</h3><span className="product-number">0{index + 1}</span></div>
                      <p className="product-description">{product.description}</p>
                      <div className="product-bottom">
                        <div><strong>{formatRupees(product.pricePaise)}</strong><small className={product.stock < 10 ? "stock-low" : ""}>{product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}</small></div>
                        <button type="button" className="add-button" onClick={() => addToCart(product)} disabled={product.stock < 1} aria-label={`Add ${product.name} to cart`}>
                          {inCart > 0 ? <><Check size={15} /> {inCart} added</> : <><Plus size={16} /> Add</>}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="empty-products"><CircleHelp size={25} /><p>No products match this search.</p><button className="text-button" type="button" onClick={() => { setSearch(""); setCategory("All items"); }}>Clear filters</button></div>
          )}
          <div className="catalog-footnote"><span>Showing {filteredProducts.length} of {products.length} campus essentials</span><span>Carefully stocked for PSG iTech students <ArrowUpRight size={14} /></span></div>
        </section>

        <section className="closing-banner">
          <div><span className="eyebrow">Your next chapter starts here</span><h2>Ready, set, <em>study.</em></h2><p>Gather your essentials. Make space for what’s next.</p></div>
          <a className="button-light" href="#shop">Back to the good stuff <ArrowRight size={16} /></a>
          <span className="closing-star">✳</span>
        </section>
      </main>

      <footer className="site-footer">
        <Link href="/" className="brand-lockup"><span className="brand-mark">P</span><span><strong>PSG iTech</strong><small>Stationary Store</small></span></Link>
        <p>Made for curious minds at PSG iTech.</p>
        <span>© PSG iTech Stationary Store</span>
      </footer>

      {cartOpen && (
        <div className="overlay-layer no-print" onMouseDown={(event) => { if (event.target === event.currentTarget) setCartOpen(false); }}>
          <aside className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title">
            <div className="drawer-heading"><div><span className="eyebrow">Your campus picks</span><h2 id="cart-title">Shopping cart <span>({cartCount})</span></h2></div><button className="icon-button" onClick={() => setCartOpen(false)} aria-label="Close cart"><X /></button></div>
            <div className="cart-lines">
              {!cart.length ? <div className="cart-empty"><ShoppingCart size={34} /><p>Your cart is ready for a good idea.</p><button className="text-button" onClick={() => setCartOpen(false)}>Explore supplies</button></div> : cart.map(({ product, quantity }) => (
                <div className="cart-line" key={product.id}>
                  <div className="cart-thumb" style={{ backgroundImage: `url("${product.imageUrl}")` }} aria-label={product.name} />
                  <div className="cart-line-main"><b>{product.name}</b><small>{formatRupees(product.pricePaise)}</small><div className="quantity-control"><button aria-label={`Decrease ${product.name} quantity`} disabled={quantity <= 1} onClick={() => changeQuantity(product.id, quantity - 1)}><Minus size={13} /></button><span>{quantity}</span><button aria-label={`Increase ${product.name} quantity`} disabled={quantity >= product.stock} onClick={() => changeQuantity(product.id, quantity + 1)}><Plus size={13} /></button></div></div>
                  <div className="cart-line-end"><b>{formatRupees(product.pricePaise * quantity)}</b><button className="remove-button" onClick={() => removeFromCart(product.id)} aria-label={`Remove ${product.name}`}><Trash2 size={15} /></button></div>
                </div>
              ))}
            </div>
            <div className="drawer-checkout">
              <div className="subtotal-row"><span>Subtotal</span><b>{formatRupees(subtotal)}</b></div>
              <p>No extra fees. Final total shown before payment.</p>
              <button type="button" className="button-primary w-full justify-center" disabled={!cart.length || checkoutBusy} onClick={prepareCheckout}>
                {checkoutBusy ? <LoaderCircle className="animate-spin" size={17} /> : <>Proceed to pay <ArrowRight size={17} /></>}
              </button>
              <span className="secure-note"><Sparkles size={13} /> Simple campus checkout</span>
            </div>
          </aside>
        </div>
      )}

      {checkoutOpen && quote && (
        <div className="overlay-layer no-print" onMouseDown={(event) => { if (event.target === event.currentTarget) setCheckoutOpen(false); }}>
          <section className="checkout-modal" role="dialog" aria-modal="true" aria-labelledby="checkout-title">
            <div className="modal-heading"><div><span className="eyebrow">One last step</span><h2 id="checkout-title">Scan &amp; pay</h2></div><button className="icon-button" onClick={() => setCheckoutOpen(false)} aria-label="Close checkout"><X /></button></div>
            <div className="checkout-items">
              {cart.map(({ product, quantity }) => <div key={product.id}><span>{product.name} <i>× {quantity}</i></span><b>{formatRupees(product.pricePaise * quantity)}</b></div>)}
            </div>
            <div className="checkout-total"><span>Total payable</span><strong>{formatRupees(quote.totalPaise)}</strong></div>
            <div className="qr-card"><QRCodeSVG value={upiUri} size={188} level="M" includeMargin bgColor="#ffffff" fgColor="#173d33" /><span className="qr-badge"><Check size={13} /> UPI ready</span></div>
            <p className="upi-id">{quote.upiId}</p>
            <p className="demo-payment-note">Demo checkout: scan the UPI QR in your payment app, then confirm here. This store does not verify payment with a provider.</p>
            {(error || notice) && <p role="alert" className="error-banner">{error || notice}</p>}
            <button type="button" className="button-primary w-full justify-center" disabled={checkoutBusy} onClick={placeOrder}>
              {checkoutBusy ? <LoaderCircle className="animate-spin" size={17} /> : <>Confirm Payment / Place Order <ArrowRight size={17} /></>}
            </button>
            <button type="button" className="text-button w-full mt-3" onClick={() => { setCheckoutOpen(false); setCartOpen(true); }}>Back to cart</button>
          </section>
        </div>
      )}

      {receipt && (
        <div className="overlay-layer receipt-overlay no-print" onMouseDown={(event) => { if (event.target === event.currentTarget) setReceipt(null); }}>
          <section className="receipt-modal" role="dialog" aria-modal="true" aria-label="Printable order receipt">
            <Receipt order={receipt} onClose={() => setReceipt(null)} />
          </section>
        </div>
      )}
    </div>
  );
}
