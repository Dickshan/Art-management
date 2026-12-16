import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useMarketplace } from '../context/MarketplaceContext';

export default function Navbar() {
  const { user, artist, logout } = useAuth();
  const { cart, wishlist } = useMarketplace();
  const [searchTerm, setSearchTerm] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  useEffect(() => {
    setDropdownOpen(false);
  }, [location.pathname]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    if (location.pathname.startsWith('/digital')) {
      navigate(`/digital${q ? `?search=${encodeURIComponent(q)}` : ''}`);
    } else {
      navigate(`/shop${q ? `?search=${encodeURIComponent(q)}` : ''}`);
    }
  };

  const cartCount = cart.items?.reduce((s, i) => s + (i.quantity || 1), 0) || 0;
  const wishCount = wishlist?.length || 0;

  const navItems = [
    { to: '/', label: 'Home', end: true },
    { to: '/shop', label: 'Shop' },
    { to: '/digital', label: 'Digital Art' },
    { to: '/commissions', label: 'Commissions' },
    { to: '/artists', label: 'Artists' },
    { to: '/about', label: 'About' },
    { to: '/contact', label: 'Contact' },
  ];

  return (
    <>
      <nav className={`topnav ${scrolled ? 'scrolled' : ''}`}>
        <div className="nav-inner">
          <div className="brand" onClick={() => navigate('/')}>
            <div className="brand-mark">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M12 2c-1 3-3.5 4.5-7 5 2.7 1.3 4 3 4.5 6C10 10 12.3 8 15.5 7.3 12.8 6.2 12.6 4.5 12 2z" fill="#FAF7F2" />
                <circle cx="17" cy="16" r="2.4" fill="#FAF7F2" />
              </svg>
            </div>
            <div className="brand-name">
              THE ARTZ<span className="dot">.</span>
            </div>
          </div>

          <div className="nav-links">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                {item.label}
              </NavLink>
            ))}
          </div>

          <form className="search-wrap" onSubmit={handleSearchSubmit}>
            <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7" />
              <path d="M21 21l-4.3-4.3" />
            </svg>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search artz, artists, styles, tags…"
              aria-label="Search artwork"
            />
            <span className="search-ai-badge">CURATED</span>
          </form>

          <div className="nav-right">
            <button
              className="nav-icon-btn"
              onClick={() => navigate(user ? '/dashboard?tab=wishlist' : '/shop')}
              title="Wishlist"
              aria-label="Wishlist"
            >
              <svg viewBox="0 0 24 24" fill={wishCount > 0 ? '#E0483A' : 'none'} stroke={wishCount > 0 ? '#E0483A' : 'currentColor'} strokeWidth="2">
                <path d="M12 21s-7.5-4.9-10-9.6C.4 7.8 2.3 4 6 4c2.1 0 3.6 1.1 4.8 2.7C12 5.1 13.5 4 15.6 4c3.7 0 5.6 3.8 4 7.4C19.5 16.1 12 21 12 21z" />
              </svg>
              {wishCount > 0 && <span className="badge">{wishCount}</span>}
            </button>

            <button
              className="nav-icon-btn"
              onClick={() => navigate('/cart')}
              title="Shopping Cart"
              aria-label="Shopping Cart"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 6h15l-1.5 9h-12z" />
                <circle cx="9" cy="20" r="1.5" />
                <circle cx="18" cy="20" r="1.5" />
                <path d="M6 6L5 3H2" />
              </svg>
              {cartCount > 0 && <span className="badge">{cartCount}</span>}
            </button>

            {user ? (
              <div className="nav-avatar-wrap" ref={dropdownRef}>
                <img
                  className="nav-avatar"
                  src={user.avatarUrl || `https://picsum.photos/seed/${user.username}/100/100`}
                  alt={user.displayName}
                  onClick={() => setDropdownOpen((o) => !o)}
                />
                {dropdownOpen && (
                  <div className="profile-dropdown">
                    <div className="profile-dropdown-user">
                      <div className="name">{user.displayName}</div>
                      <div className="handle">@{user.username} · {user.role}</div>
                    </div>
                    <Link className="dropdown-item" to="/dashboard">
                      Customer Dashboard
                    </Link>
                    {(user.role === 'artist' || artist) && (
                      <Link className="dropdown-item" to={`/artists/${artist?.username || user.username}`}>
                        Artist Studio Profile
                      </Link>
                    )}
                    {user.role === 'admin' && (
                      <Link className="dropdown-item" to="/admin">
                        Admin Dashboard
                      </Link>
                    )}
                    <button
                      className="dropdown-item danger"
                      onClick={() => {
                        logout();
                        navigate('/');
                      }}
                    >
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="upload-btn">
                Sign in
              </Link>
            )}
          </div>
        </div>

        <div className="mobile-nav-strip">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `filter-chip ${isActive ? 'active' : ''}`}
              style={{ padding: '5px 12px', fontSize: '12px' }}
            >
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Mobile bottom tab bar matching feed.html */}
      <nav className="bottom-tabs" aria-label="Mobile Navigation">
        <Link to="/" className={`tab-item ${location.pathname === '/' ? 'active' : ''}`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
          </svg>
          Home
        </Link>
        <Link to="/shop" className={`tab-item ${location.pathname === '/shop' ? 'active' : ''}`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
          </svg>
          Shop
        </Link>
        <Link to="/digital" className={`tab-item ${location.pathname === '/digital' ? 'active' : ''}`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 19l7-7 3 3-7 7-3-3z" />
            <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
          </svg>
          Digital
        </Link>
        <Link to="/cart" className={`tab-item ${location.pathname === '/cart' ? 'active' : ''}`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M6 6h15l-1.5 9h-12z" />
            <circle cx="9" cy="20" r="1.5" />
            <circle cx="18" cy="20" r="1.5" />
          </svg>
          Cart {cartCount > 0 ? `(${cartCount})` : ''}
        </Link>
        <Link to={user ? '/dashboard' : '/login'} className={`tab-item ${location.pathname === '/dashboard' ? 'active' : ''}`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 20a8 8 0 0116 0" />
          </svg>
          {user ? 'Account' : 'Sign in'}
        </Link>
      </nav>
    </>
  );
}
