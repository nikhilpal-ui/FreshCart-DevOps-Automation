import React, { useEffect, useMemo, useState } from 'react';

const API = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '').replace(/\/api$/, '');
// Display-only approximate exchange rate; all orders remain priced in INR.
const INR_PER_USD = 90;
const formatMoney = (amount, currency) => new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
  style: 'currency', currency, maximumFractionDigits: 2
}).format(currency === 'INR' ? Number(amount) : Number(amount) / INR_PER_USD);

export default function App() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState({});
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [message, setMessage] = useState('');
  const [emailStatus, setEmailStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [theme, setTheme] = useState(() => localStorage.getItem('freshcart-theme') || 'light');
  const [currency, setCurrency] = useState(() => localStorage.getItem('freshcart-currency') || 'INR');
  const money = n => formatMoney(n, currency);
  useEffect(() => { localStorage.setItem('freshcart-theme', theme); }, [theme]);
  useEffect(() => { localStorage.setItem('freshcart-currency', currency); }, [currency]);

  useEffect(() => {
    fetch(`${API}/api/products`).then(r => {
      if (!r.ok) throw new Error('Could not load products');
      return r.json();
    }).then(setProducts).catch(() => setMessage('Unable to load products. Check that the API and database are running.'));
  }, []);

  const categories = useMemo(() => ['All', ...new Set(products.map(p => p.category))], [products]);
  const visibleProducts = useMemo(() => products.filter(p =>
    (category === 'All' || p.category === category) &&
    p.name.toLowerCase().includes(search.toLowerCase())
  ), [products, category, search]);
  const cartLines = useMemo(() => products.filter(p => cart[p.id]).map(p => ({...p, quantity: cart[p.id]})), [products, cart]);
  const total = cartLines.reduce((sum, p) => sum + Number(p.price) * p.quantity, 0);

  const changeQty = (id, delta) => setCart(old => {
    const next = {...old};
    const qty = (next[id] || 0) + delta;
    if (qty <= 0) delete next[id]; else next[id] = Math.min(qty, 50);
    return next;
  });

  async function placeOrder(e) {
    e.preventDefault();
    if (!cartLines.length) return setMessage('Add at least one product to your cart.');
    setBusy(true); setMessage(''); setEmailStatus('');
    try {
      const response = await fetch(`${API}/api/orders`, {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({customerName, customerEmail, items: cartLines.map(p => ({productId:p.id, quantity:p.quantity}))})
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Order failed');
      setMessage(`Order #${data.id} placed successfully! Total: ${formatMoney(data.total, 'INR')}. Payment is simulated for this demo.`);
      setEmailStatus(data.emailNotification?.sent
        ? `Confirmation email sent to ${customerEmail}.`
        : `Order saved. Email not sent: ${data.emailNotification?.reason || 'SMTP is not configured yet'}.`);
      setCart({});
      const refreshed = await fetch(`${API}/api/products`).then(r => r.json());
      setProducts(refreshed);
    } catch (err) { setMessage(err.message); }
    finally { setBusy(false); }
  }

  return <div className={`page theme-${theme}`}>
    <header>
      <a href="#top" className="brand">🥬 FreshCart<span className="brand-dot">.</span></a>
      <div className="tagline">Fresh groceries, delivered simply</div>
      <nav className="header-actions" aria-label="Store settings">
        <label className="sr-only" htmlFor="currency-select">Display currency</label>
        <select id="currency-select" className="setting-select" aria-label="Display currency" value={currency} onChange={e=>setCurrency(e.target.value)}>
          <option value="INR">₹ INR</option><option value="USD">$ USD</option>
        </select>
        <button type="button" className="theme-toggle" onClick={()=>setTheme(t=>t==='light'?'dark':'light')} aria-label={`Switch to ${theme==='light'?'dark':'light'} mode`}>
          {theme==='light'?'🌙 Dark':'☀️ Light'}
        </button>
        <a className="cart-shortcut" href="#cart">🛒 Cart <span className="cart-count">{cartLines.reduce((n,p)=>n+p.quantity,0)}</span></a>
      </nav>
    </header>
    <section id="top" className="hero"><div><p className="eyebrow">✦ FRESHNESS AT YOUR DOORSTEP</p><h1>Fresh picks.<br/><span>Happy living.</span></h1><p>Farm-fresh favourites, pantry essentials, and everyday goodness—all in one basket.</p><div className="hero-points"><span>✓ Fresh essentials</span><span>✓ Easy ordering</span><span>✓ Great value</span></div><a className="cta" href="#products">Shop groceries ↓</a></div><div className="hero-art" aria-hidden="true"><div>🥑 🍅 🥕</div><div>🍋 🥦 🍎</div><small>Fresh every day ✨</small></div></section>
    <main>
      <section id="products">
        <div className="section-head"><div><p className="eyebrow">FRESH PICKS</p><h2>Shop by category</h2></div><span>{visibleProducts.length} of {products.length} products</span></div>
        <div className="catalogue-tools">
          <input aria-label="Search products" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search fruits, vegetables, juice..."/>
          <div className="category-list">{categories.map(c=><button key={c} className={category===c?'category active':'category'} onClick={()=>setCategory(c)}>{c}</button>)}</div>
        </div>
        <div className="grid">{visibleProducts.map(p => <article className="product" key={p.id}>
          <img
             src={p.image_url || 'https://placehold.co/400x300?text=FreshCart'}
             alt={p.name}
             loading="lazy"
             onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = 'https://placehold.co/400x300?text=Image+Unavailable';
           }}
        />
          <div className="product-info"><div className="product-meta"><span className="product-category">{p.category}</span><small>{p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}</small></div><h3>{p.name}</h3><p>{money(p.price)} <small>/ {p.unit}</small></p>
          <button disabled={p.stock <= 0} onClick={() => changeQty(p.id,1)}>＋ Add to cart</button></div>
        </article>)}</div>
        {!visibleProducts.length && <p className="muted">No products found. Try another search or category.</p>}
      </section>
      <section id="cart" className="checkout"><div><p className="eyebrow">YOUR BASKET</p><h2>Shopping cart</h2>
        {cartLines.length ? cartLines.map(p => <div className="cart-line" key={p.id}><span>{p.name}</span><div><button className="qty" onClick={()=>changeQty(p.id,-1)}>−</button> {p.quantity} <button className="qty" onClick={()=>changeQty(p.id,1)}>+</button></div><b>{money(p.price*p.quantity)}</b></div>) : <p className="muted">Your cart is empty. Add something fresh!</p>}
        <div className="total"><span>Order total</span><strong>{money(total)}</strong></div>{currency === 'USD' && <p className="currency-note">Approximate USD display (₹90 = $1). Checkout and order emails use INR.</p>}
      </div><form onSubmit={placeOrder}><h2>Checkout</h2><label>Your name<input required value={customerName} onChange={e=>setCustomerName(e.target.value)} placeholder="Aarav Sharma"/></label><label>Email address<input required type="email" value={customerEmail} onChange={e=>setCustomerEmail(e.target.value)} placeholder="you@example.com"/></label><button className="place" disabled={busy || !cartLines.length}>{busy?'Placing order…':'Place order'}</button>{message && <p className="message" role="status">{message}</p>}{emailStatus && <p className="email-status" role="status">{emailStatus}</p>}<small className="muted">🔒 Demo checkout only. No real payment is collected. Orders are recorded in INR.</small></form></section>
    </main>
    <footer>© 2026 FreshCart · Built as an academic DevOps automation project</footer>
  </div>;
}
