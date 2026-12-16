import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { apiFetch } from '../api/client';
import { useAuth } from './AuthContext';

const MarketplaceContext = createContext(null);
const GUEST_CART_KEY = 'theartz_guest_cart';
const GUEST_WISH_KEY = 'theartz_guest_wishlist';

export function MarketplaceProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState({ items: [], subtotal: 0, shippingCharge: 0, discountAmount: 0, couponCode: '', totalAmount: 0 });
  const [wishlist, setWishlist] = useState([]);
  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);

  const showToast = useCallback((msg) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2600);
  }, []);

  const recomputeGuestCart = (items, couponCode = '', discountInfo = null) => {
    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const hasPhysical = items.some((i) => i.itemType === 'artwork');
    let shippingCharge = hasPhysical && subtotal > 0 && subtotal < 10000 ? 250 : 0;
    let discountAmount = 0;
    if (discountInfo) {
      if (discountInfo.type === 'percent') discountAmount = Math.round((subtotal * discountInfo.value) / 100);
      if (discountInfo.type === 'freeship') shippingCharge = 0;
    }
    return {
      items,
      subtotal,
      shippingCharge,
      discountAmount,
      couponCode,
      totalAmount: Math.max(0, subtotal + shippingCharge - discountAmount),
    };
  };

  const loadCartAndWishlist = useCallback(async () => {
    if (user) {
      try {
        // Sync any guest cart items on login
        const guestRaw = localStorage.getItem(GUEST_CART_KEY);
        if (guestRaw) {
          const guestItems = JSON.parse(guestRaw);
          for (const g of guestItems) {
            await apiFetch('/cart/add', {
              method: 'POST',
              body: { itemType: g.itemType, productId: g.productId, quantity: g.quantity },
            }).catch(() => {});
          }
          localStorage.removeItem(GUEST_CART_KEY);
        }

        const [c, w] = await Promise.all([apiFetch('/cart'), apiFetch('/wishlist')]);
        setCart(c);
        setWishlist(w.items || []);
      } catch (err) {
        console.error(err);
      }
    } else {
      try {
        const gCart = JSON.parse(localStorage.getItem(GUEST_CART_KEY) || '[]');
        setCart(recomputeGuestCart(gCart));
        const gWish = JSON.parse(localStorage.getItem(GUEST_WISH_KEY) || '[]');
        setWishlist(gWish);
      } catch {
        setCart(recomputeGuestCart([]));
        setWishlist([]);
      }
    }
  }, [user]);

  useEffect(() => {
    loadCartAndWishlist();
  }, [loadCartAndWishlist]);

  const addToCart = async (itemType, product, quantity = 1) => {
    if (user) {
      const updated = await apiFetch('/cart/add', {
        method: 'POST',
        body: { itemType, productId: product._id, quantity },
      });
      setCart(updated);
      showToast(`Added "${product.title}" to cart`);
      return updated;
    }

    const gCart = JSON.parse(localStorage.getItem(GUEST_CART_KEY) || '[]');
    const existing = gCart.find((i) => i.itemType === itemType && i.productId === product._id);
    if (existing) {
      existing.quantity = itemType === 'digital' ? 1 : existing.quantity + quantity;
    } else {
      gCart.push({
        _id: `${itemType}-${product._id}`,
        itemType,
        productId: product._id,
        title: product.title,
        price: product.price,
        quantity: itemType === 'digital' ? 1 : quantity,
        imageUrl: itemType === 'artwork' ? product.imageUrl : product.previewUrl,
        category: product.category,
        artistName: product.artist?.displayName || 'THE ARTZ Artist',
        resolution: product.resolution || '',
        fileFormats: product.fileFormats || [],
      });
    }
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(gCart));
    const next = recomputeGuestCart(gCart);
    setCart(next);
    showToast(`Added "${product.title}" to cart`);
    return next;
  };

  const updateCartQty = async (itemId, quantity) => {
    if (user) {
      const updated = await apiFetch(`/cart/item/${itemId}`, { method: 'PUT', body: { quantity } });
      setCart(updated);
      return;
    }
    let gCart = JSON.parse(localStorage.getItem(GUEST_CART_KEY) || '[]');
    if (quantity <= 0) gCart = gCart.filter((i) => i._id !== itemId);
    else gCart = gCart.map((i) => (i._id === itemId ? { ...i, quantity: i.itemType === 'digital' ? 1 : quantity } : i));
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(gCart));
    setCart(recomputeGuestCart(gCart));
  };

  const removeFromCart = async (itemId) => {
    if (user) {
      const updated = await apiFetch(`/cart/item/${itemId}`, { method: 'DELETE' });
      setCart(updated);
      showToast('Item removed from cart');
      return;
    }
    const gCart = JSON.parse(localStorage.getItem(GUEST_CART_KEY) || '[]').filter((i) => i._id !== itemId);
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(gCart));
    setCart(recomputeGuestCart(gCart));
    showToast('Item removed from cart');
  };

  const applyCoupon = async (code) => {
    if (user) {
      const updated = await apiFetch('/cart/coupon', { method: 'POST', body: { code } });
      setCart(updated);
      showToast(code ? `Coupon ${code.toUpperCase()} applied` : 'Coupon removed');
      return updated;
    }
    if (!code) {
      setCart(recomputeGuestCart(cart.items, ''));
      return;
    }
    const info = await apiFetch('/orders/validate-coupon', { method: 'POST', body: { code } });
    const next = recomputeGuestCart(cart.items, info.code, info);
    setCart(next);
    showToast(`Coupon ${info.code} applied`);
    return next;
  };

  const toggleWishlist = async (itemType, product) => {
    if (user) {
      const res = await apiFetch('/wishlist/toggle', {
        method: 'POST',
        body: { itemType, productId: product._id },
      });
      setWishlist(res.items || []);
      showToast(res.saved ? `Saved "${product.title}" to wishlist` : 'Removed from wishlist');
      return res.saved;
    }
    const gWish = JSON.parse(localStorage.getItem(GUEST_WISH_KEY) || '[]');
    const idx = gWish.findIndex((i) => i.itemType === itemType && i.productId === product._id);
    let saved = false;
    if (idx >= 0) {
      gWish.splice(idx, 1);
    } else {
      gWish.push({
        _id: `${itemType}-${product._id}`,
        itemType,
        productId: product._id,
        title: product.title,
        price: product.price,
        category: product.category,
        imageUrl: itemType === 'artwork' ? product.imageUrl : product.previewUrl,
        artist: product.artist,
      });
      saved = true;
    }
    localStorage.setItem(GUEST_WISH_KEY, JSON.stringify(gWish));
    setWishlist(gWish);
    showToast(saved ? `Saved "${product.title}" to wishlist` : 'Removed from wishlist');
    return saved;
  };

  const isWishlisted = (productId) => wishlist.some((w) => w.productId === productId);

  return (
    <MarketplaceContext.Provider
      value={{
        cart,
        wishlist,
        toast,
        showToast,
        loadCartAndWishlist,
        addToCart,
        updateCartQty,
        removeFromCart,
        applyCoupon,
        toggleWishlist,
        isWishlisted,
      }}
    >
      {children}
    </MarketplaceContext.Provider>
  );
}

export function useMarketplace() {
  return useContext(MarketplaceContext);
}
