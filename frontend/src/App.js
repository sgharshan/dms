import React, { createContext, useContext, useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { 
  Menu, X, Phone, Mail, MapPin, Heart, User, LogOut, 
  Search, BedDouble, Bath, Square, ChevronRight, Star,
  Building2, Home as HomeIcon, Castle, Award, Users, Clock,
  MessageCircle, ArrowRight, Facebook, Instagram, Linkedin, Twitter
} from 'lucide-react';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Auth Context
const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('dms_token');
    if (token) {
      axios.get(`${API}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(res => setUser(res.data))
        .catch(() => localStorage.removeItem('dms_token'))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    const res = await axios.post(`${API}/auth/login`, { email, password });
    localStorage.setItem('dms_token', res.data.token);
    setUser(res.data.user);
    return res.data;
  };

  const register = async (name, email, password, phone) => {
    const res = await axios.post(`${API}/auth/register`, { name, email, password, phone });
    localStorage.setItem('dms_token', res.data.token);
    setUser(res.data.user);
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('dms_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

// API Helper
const api = {
  get: (url) => axios.get(`${API}${url}`, {
    headers: { Authorization: `Bearer ${localStorage.getItem('dms_token')}` }
  }),
  post: (url, data) => axios.post(`${API}${url}`, data, {
    headers: { Authorization: `Bearer ${localStorage.getItem('dms_token')}` }
  }),
  put: (url, data) => axios.put(`${API}${url}`, data, {
    headers: { Authorization: `Bearer ${localStorage.getItem('dms_token')}` }
  }),
  delete: (url) => axios.delete(`${API}${url}`, {
    headers: { Authorization: `Bearer ${localStorage.getItem('dms_token')}` }
  })
};

// Navbar Component
const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const isHome = location.pathname === '/';

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/properties', label: 'Properties' },
    { to: '/about', label: 'About' },
    { to: '/contact', label: 'Contact' }
  ];

  return (
    <nav 
      data-testid="navbar"
      className={`fixed top-0 w-full z-50 transition-all duration-300 ${
        scrolled || !isHome 
          ? 'bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-sm' 
          : 'bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <Link to="/" className="flex items-center gap-3" data-testid="logo-link">
            <div className={`font-heading text-2xl font-bold ${scrolled || !isHome ? 'text-navy-900' : 'text-white'}`}>
              DMS <span className="text-gold-500">Real Estate</span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-8">
            {navLinks.map(link => (
              <Link
                key={link.to}
                to={link.to}
                data-testid={`nav-${link.label.toLowerCase()}`}
                className={`text-sm uppercase tracking-widest font-medium transition-colors hover:text-gold-500 ${
                  scrolled || !isHome ? 'text-navy-900' : 'text-white'
                } ${location.pathname === link.to ? 'text-gold-500' : ''}`}
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-4">
            {user ? (
              <div className="flex items-center gap-4">
                <Link 
                  to="/favorites" 
                  data-testid="nav-favorites"
                  className={`flex items-center gap-2 text-sm ${scrolled || !isHome ? 'text-navy-900' : 'text-white'}`}
                >
                  <Heart className="w-4 h-4" />
                </Link>
                {user.role === 'admin' && (
                  <Link 
                    to="/admin" 
                    data-testid="nav-admin"
                    className={`text-sm uppercase tracking-widest font-medium ${scrolled || !isHome ? 'text-navy-900' : 'text-white'}`}
                  >
                    Admin
                  </Link>
                )}
                <button
                  onClick={logout}
                  data-testid="logout-btn"
                  className={`flex items-center gap-2 text-sm ${scrolled || !isHome ? 'text-navy-900' : 'text-white'}`}
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link 
                to="/login" 
                data-testid="nav-login"
                className={`btn-outline ${scrolled || !isHome ? '' : 'border-white text-white hover:bg-white hover:text-navy-900'}`}
              >
                Sign In
              </Link>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            data-testid="mobile-menu-btn"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className={`md:hidden ${scrolled || !isHome ? 'text-navy-900' : 'text-white'}`}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-t">
          <div className="px-4 py-6 space-y-4">
            {navLinks.map(link => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileMenuOpen(false)}
                className="block text-navy-900 text-lg font-medium"
              >
                {link.label}
              </Link>
            ))}
            {user ? (
              <>
                <Link to="/favorites" onClick={() => setMobileMenuOpen(false)} className="block text-navy-900">
                  Favorites
                </Link>
                {user.role === 'admin' && (
                  <Link to="/admin" onClick={() => setMobileMenuOpen(false)} className="block text-navy-900">
                    Admin
                  </Link>
                )}
                <button onClick={() => { logout(); setMobileMenuOpen(false); }} className="text-navy-900">
                  Logout
                </button>
              </>
            ) : (
              <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="block text-navy-900">
                Sign In
              </Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

// Footer Component
const Footer = () => (
  <footer className="bg-navy-900 text-white" data-testid="footer">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
        <div className="col-span-1 md:col-span-2">
          <h3 className="font-heading text-3xl font-bold mb-4">
            DMS <span className="text-gold-500">Real Estate</span>
          </h3>
          <p className="text-gray-400 mb-6 max-w-md">
            Dubai's trusted partner for luxury, off-plan & investment properties. 
            Buy, sell, rent & invest with confidence.
          </p>
          <div className="flex gap-4">
            {[Facebook, Instagram, Linkedin, Twitter].map((Icon, i) => (
              <a key={i} href="#" className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-gold-500 transition-colors">
                <Icon className="w-5 h-5" />
              </a>
            ))}
          </div>
        </div>
        
        <div>
          <h4 className="font-heading text-lg font-semibold mb-4">Quick Links</h4>
          <div className="space-y-3">
            {['Properties', 'About Us', 'Contact', 'Privacy Policy'].map(link => (
              <Link key={link} to={`/${link.toLowerCase().replace(' ', '-')}`} className="block text-gray-400 hover:text-gold-500 transition-colors">
                {link}
              </Link>
            ))}
          </div>
        </div>

        <div>
          <h4 className="font-heading text-lg font-semibold mb-4">Contact Us</h4>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-gold-500 flex-shrink-0 mt-1" />
              <span className="text-gray-400">Dubai, UAE</span>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="w-5 h-5 text-gold-500" />
              <span className="text-gray-400">+(44) 784 687 8851</span>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-gold-500" />
              <span className="text-gray-400">info@dmsrealestatellc.com</span>
            </div>
          </div>
        </div>
      </div>
      
      <div className="border-t border-white/10 mt-12 pt-8 text-center text-gray-500 text-sm">
        © {new Date().getFullYear()} DMS Real Estates L.L.C. All rights reserved.
      </div>
    </div>
  </footer>
);

// WhatsApp Button
const WhatsAppButton = () => (
  <a
    href="https://wa.me/447846878851"
    target="_blank"
    rel="noopener noreferrer"
    className="whatsapp-btn"
    data-testid="whatsapp-btn"
    aria-label="Contact us on WhatsApp"
  >
    <MessageCircle className="w-7 h-7 text-white" fill="white" />
  </a>
);

// Property Card Component
const PropertyCard = ({ property, onFavorite, isFavorite }) => {
  const formatPrice = (price, status) => {
    if (status === 'for_rent') {
      return `AED ${price.toLocaleString()} / mo`;
    }
    return `AED ${price.toLocaleString()}`;
  };

  return (
    <Link 
      to={`/property/${property.id}`} 
      className="property-card block bg-white border border-gray-100"
      data-testid={`property-card-${property.id}`}
    >
      <div className="image-container relative h-64">
        <img 
          src={property.images?.[0] || 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800'} 
          alt={property.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute top-4 left-4">
          <span className={`px-4 py-1.5 text-xs uppercase tracking-wider font-bold ${
            property.status === 'for_sale' ? 'bg-gold-500 text-white' : 'bg-navy-900 text-white'
          }`}>
            {property.status === 'for_sale' ? 'For Sale' : 'For Rent'}
          </span>
        </div>
        {onFavorite && (
          <button
            onClick={(e) => { e.preventDefault(); onFavorite(property.id); }}
            className="absolute top-4 right-4 w-10 h-10 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-white transition-colors"
            data-testid={`favorite-btn-${property.id}`}
          >
            <Heart className={`w-5 h-5 ${isFavorite ? 'fill-red-500 text-red-500' : 'text-gray-600'}`} />
          </button>
        )}
      </div>
      <div className="p-6">
        <div className="text-gold-600 font-bold text-xl mb-2">
          {formatPrice(property.price, property.status)}
        </div>
        <h3 className="font-heading text-xl font-semibold text-navy-900 mb-2 line-clamp-1">
          {property.title}
        </h3>
        <div className="flex items-center text-gray-500 text-sm mb-4">
          <MapPin className="w-4 h-4 mr-1" />
          {property.location}
        </div>
        <div className="flex items-center gap-4 text-sm text-gray-600 pt-4 border-t border-gray-100">
          <div className="flex items-center gap-1">
            <BedDouble className="w-4 h-4 text-gold-500" />
            <span>{property.bedrooms} Beds</span>
          </div>
          <div className="flex items-center gap-1">
            <Bath className="w-4 h-4 text-gold-500" />
            <span>{property.bathrooms} Baths</span>
          </div>
          <div className="flex items-center gap-1">
            <Square className="w-4 h-4 text-gold-500" />
            <span>{property.area} sqft</span>
          </div>
        </div>
      </div>
    </Link>
  );
};

// Home Page
const HomePage = () => {
  const [featuredProperties, setFeaturedProperties] = useState([]);
  const [stats, setStats] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/properties/featured').then(res => setFeaturedProperties(res.data.properties));
    api.get('/stats').then(res => setStats(res.data));
    api.post('/seed').catch(() => {});
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/properties?search=${encodeURIComponent(searchQuery)}`);
  };

  return (
    <div data-testid="home-page">
      {/* Hero Section */}
      <section className="relative h-screen min-h-[700px]">
        <div className="absolute inset-0">
          <img 
            src="https://images.unsplash.com/photo-1590702601136-d0c943b2de1d?w=1920" 
            alt="Dubai Skyline"
            className="w-full h-full object-cover"
          />
          <div className="hero-overlay absolute inset-0" />
        </div>
        
        <div className="relative h-full flex items-center justify-center">
          <div className="max-w-4xl mx-auto px-4 text-center">
            <h1 className="font-heading text-5xl md:text-7xl font-bold text-white mb-6 animate-fade-in-up">
              Dubai's Trusted<br />
              <span className="text-gold-400">Real Estate</span> Experts
            </h1>
            <p className="text-xl text-white/80 mb-10 max-w-2xl mx-auto animate-fade-in-up animation-delay-200">
              Luxury, off-plan & investment properties. Buy, sell, rent & invest with confidence.
            </p>
            
            {/* Search Bar */}
            <form onSubmit={handleSearch} className="glass max-w-2xl mx-auto p-2 animate-fade-in-up animation-delay-300">
              <div className="flex items-center">
                <div className="flex-1 flex items-center px-4">
                  <Search className="w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by location, property type..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full px-4 py-3 bg-transparent border-none focus:outline-none text-navy-900"
                    data-testid="hero-search-input"
                  />
                </div>
                <button type="submit" className="btn-gold" data-testid="hero-search-btn">
                  Search
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 animate-bounce">
          <div className="w-6 h-10 border-2 border-white/50 rounded-full flex justify-center">
            <div className="w-1 h-3 bg-white/50 rounded-full mt-2" />
          </div>
        </div>
      </section>

      {/* Featured Properties */}
      <section className="section-padding bg-white" data-testid="featured-properties">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between mb-12">
            <div>
              <span className="text-gold-500 text-sm uppercase tracking-widest font-semibold">Featured Listings</span>
              <h2 className="font-heading text-4xl md:text-5xl font-bold text-navy-900 mt-2">
                Handpicked Properties
              </h2>
            </div>
            <Link to="/properties" className="btn-outline mt-6 md:mt-0 inline-flex items-center gap-2" data-testid="view-all-properties">
              View All <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {featuredProperties.map((property, index) => (
              <div key={property.id} className="animate-fade-in-up" style={{ animationDelay: `${index * 100}ms` }}>
                <PropertyCard property={property} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="section-padding bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="text-gold-500 text-sm uppercase tracking-widest font-semibold">Why DMS</span>
            <h2 className="font-heading text-4xl md:text-5xl font-bold text-navy-900 mt-2">
              The DMS Difference
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: Award, title: 'Premium Service', desc: 'Exclusive access to Dubai\'s finest properties with personalized consultation.' },
              { icon: Users, title: 'Trusted Experts', desc: 'Our team brings decades of experience in Dubai\'s luxury real estate market.' },
              { icon: Star, title: 'Best Value', desc: 'Competitive pricing and exceptional investment opportunities.' }
            ].map((item, i) => (
              <div key={i} className="bg-white p-10 border border-gray-100 hover:border-gold-500/30 transition-colors group">
                <div className="w-14 h-14 bg-gold-50 rounded-none flex items-center justify-center mb-6 group-hover:bg-gold-100 transition-colors">
                  <item.icon className="w-7 h-7 text-gold-600" />
                </div>
                <h3 className="font-heading text-2xl font-semibold text-navy-900 mb-3">{item.title}</h3>
                <p className="text-gray-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 bg-navy-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {[
              { value: '15+', label: 'Years Experience' },
              { value: '500+', label: 'Properties Sold' },
              { value: '1000+', label: 'Happy Clients' },
              { value: '20', label: 'Awards Won' }
            ].map((stat, i) => (
              <div key={i}>
                <div className="font-heading text-5xl md:text-6xl font-bold text-gold-400 mb-2">{stat.value}</div>
                <div className="text-white/70 uppercase tracking-wider text-sm">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="section-padding bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden">
            <img 
              src="https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=1200" 
              alt="Luxury Property"
              className="w-full h-[500px] object-cover"
            />
            <div className="absolute inset-0 bg-navy-900/70 flex items-center">
              <div className="px-8 md:px-16 max-w-2xl">
                <h2 className="font-heading text-4xl md:text-5xl font-bold text-white mb-6">
                  Ready to Find Your<br />Dream Property?
                </h2>
                <p className="text-white/80 mb-8 text-lg">
                  Let our experts guide you through Dubai's premium real estate market.
                </p>
                <Link to="/contact" className="btn-gold inline-flex items-center gap-2" data-testid="cta-contact">
                  Get in Touch <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

// Properties Page
const PropertiesPage = () => {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    property_type: 'all',
    status: 'all',
    min_price: '',
    max_price: '',
    bedrooms: ''
  });
  const location = useLocation();
  const { user } = useAuth();
  const [favorites, setFavorites] = useState([]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const search = params.get('search') || '';
    fetchProperties(search);
    if (user) {
      api.get('/favorites').then(res => {
        setFavorites(res.data.properties.map(p => p.id));
      }).catch(() => {});
    }
  }, [location.search, user]);

  const fetchProperties = async (search = '') => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (filters.property_type !== 'all') params.append('property_type', filters.property_type);
      if (filters.status !== 'all') params.append('status', filters.status);
      if (filters.min_price) params.append('min_price', filters.min_price);
      if (filters.max_price) params.append('max_price', filters.max_price);
      if (filters.bedrooms) params.append('bedrooms', filters.bedrooms);
      
      const res = await api.get(`/properties?${params.toString()}`);
      setProperties(res.data.properties);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFilter = () => fetchProperties();

  const toggleFavorite = async (propertyId) => {
    if (!user) {
      toast.error('Please login to save favorites');
      return;
    }
    try {
      if (favorites.includes(propertyId)) {
        await api.delete(`/favorites/${propertyId}`);
        setFavorites(favorites.filter(id => id !== propertyId));
        toast.success('Removed from favorites');
      } else {
        await api.post(`/favorites/${propertyId}`);
        setFavorites([...favorites, propertyId]);
        toast.success('Added to favorites');
      }
    } catch (err) {
      toast.error('Failed to update favorites');
    }
  };

  return (
    <div className="pt-20" data-testid="properties-page">
      {/* Header */}
      <div className="bg-navy-900 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="font-heading text-4xl md:text-5xl font-bold text-white">Our Properties</h1>
          <p className="text-white/70 mt-4 text-lg">Explore our exclusive collection of properties</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Filters */}
        <div className="bg-white p-6 border border-gray-100 mb-10" data-testid="property-filters">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <select
              value={filters.property_type}
              onChange={(e) => setFilters({...filters, property_type: e.target.value})}
              className="input-premium border border-gray-200 px-4 py-3"
              data-testid="filter-type"
            >
              <option value="all">All Types</option>
              <option value="apartment">Apartment</option>
              <option value="villa">Villa</option>
              <option value="penthouse">Penthouse</option>
              <option value="house">House</option>
            </select>
            <select
              value={filters.status}
              onChange={(e) => setFilters({...filters, status: e.target.value})}
              className="input-premium border border-gray-200 px-4 py-3"
              data-testid="filter-status"
            >
              <option value="all">Any Status</option>
              <option value="for_sale">For Sale</option>
              <option value="for_rent">For Rent</option>
            </select>
            <input
              type="number"
              placeholder="Min Price"
              value={filters.min_price}
              onChange={(e) => setFilters({...filters, min_price: e.target.value})}
              className="input-premium border border-gray-200 px-4 py-3"
              data-testid="filter-min-price"
            />
            <input
              type="number"
              placeholder="Max Price"
              value={filters.max_price}
              onChange={(e) => setFilters({...filters, max_price: e.target.value})}
              className="input-premium border border-gray-200 px-4 py-3"
              data-testid="filter-max-price"
            />
            <button onClick={handleFilter} className="btn-primary" data-testid="filter-btn">
              Apply Filters
            </button>
          </div>
        </div>

        {/* Results */}
        {loading ? (
          <div className="text-center py-20">
            <div className="w-12 h-12 border-4 border-gold-500 border-t-transparent rounded-full animate-spin mx-auto" />
          </div>
        ) : properties.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-gray-500 text-lg">No properties found matching your criteria.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {properties.map(property => (
              <PropertyCard 
                key={property.id} 
                property={property} 
                onFavorite={toggleFavorite}
                isFavorite={favorites.includes(property.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// Property Detail Page
const PropertyDetailPage = () => {
  const { id } = require('react-router-dom').useParams();
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [inquiry, setInquiry] = useState({ name: '', email: '', phone: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    api.get(`/properties/${id}`)
      .then(res => setProperty(res.data))
      .catch(() => toast.error('Property not found'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleInquiry = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/inquiries', {
        ...inquiry,
        subject: `Inquiry about ${property.title}`,
        property_id: property.id
      });
      toast.success('Inquiry sent successfully! We\'ll contact you soon.');
      setInquiry({ name: '', email: '', phone: '', message: '' });
    } catch (err) {
      toast.error('Failed to send inquiry');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="pt-20 min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-gold-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!property) {
    return (
      <div className="pt-20 min-h-screen flex items-center justify-center">
        <p className="text-gray-500 text-lg">Property not found</p>
      </div>
    );
  }

  return (
    <div className="pt-20" data-testid="property-detail-page">
      {/* Image Gallery */}
      <div className="relative h-[60vh] bg-gray-100">
        <img
          src={property.images?.[activeImage] || 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=1200'}
          alt={property.title}
          className="w-full h-full object-cover"
        />
        {property.images?.length > 1 && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2">
            {property.images.map((img, i) => (
              <button
                key={i}
                onClick={() => setActiveImage(i)}
                className={`w-16 h-12 overflow-hidden border-2 ${i === activeImage ? 'border-gold-500' : 'border-white'}`}
              >
                <img src={img} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Property Info */}
          <div className="lg:col-span-2">
            <div className="flex items-start justify-between mb-6">
              <div>
                <span className={`inline-block px-4 py-1.5 text-xs uppercase tracking-wider font-bold mb-4 ${
                  property.status === 'for_sale' ? 'bg-gold-500 text-white' : 'bg-navy-900 text-white'
                }`}>
                  {property.status === 'for_sale' ? 'For Sale' : 'For Rent'}
                </span>
                <h1 className="font-heading text-4xl font-bold text-navy-900">{property.title}</h1>
                <div className="flex items-center text-gray-500 mt-2">
                  <MapPin className="w-5 h-5 mr-2" />
                  {property.address}
                </div>
              </div>
              <div className="text-right">
                <div className="text-gold-600 font-bold text-3xl">
                  AED {property.price.toLocaleString()}
                  {property.status === 'for_rent' && <span className="text-lg font-normal"> / mo</span>}
                </div>
              </div>
            </div>

            {/* Property Stats */}
            <div className="grid grid-cols-4 gap-4 py-6 border-y border-gray-100 mb-8">
              {[
                { icon: BedDouble, label: 'Bedrooms', value: property.bedrooms },
                { icon: Bath, label: 'Bathrooms', value: property.bathrooms },
                { icon: Square, label: 'Area', value: `${property.area} sqft` },
                { icon: Building2, label: 'Type', value: property.property_type }
              ].map((item, i) => (
                <div key={i} className="text-center">
                  <item.icon className="w-6 h-6 text-gold-500 mx-auto mb-2" />
                  <div className="font-semibold text-navy-900">{item.value}</div>
                  <div className="text-sm text-gray-500">{item.label}</div>
                </div>
              ))}
            </div>

            {/* Description */}
            <div className="mb-8">
              <h2 className="font-heading text-2xl font-semibold text-navy-900 mb-4">Description</h2>
              <p className="text-gray-600 leading-relaxed whitespace-pre-line">{property.description}</p>
            </div>

            {/* Amenities */}
            {property.amenities?.length > 0 && (
              <div className="mb-8">
                <h2 className="font-heading text-2xl font-semibold text-navy-900 mb-4">Amenities</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {property.amenities.map((amenity, i) => (
                    <div key={i} className="flex items-center gap-2 text-gray-600">
                      <div className="w-2 h-2 bg-gold-500 rounded-full" />
                      {amenity}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Map */}
            {property.latitude && property.longitude && (
              <div className="mb-8">
                <h2 className="font-heading text-2xl font-semibold text-navy-900 mb-4">Location</h2>
                <div className="h-80 bg-gray-100 relative overflow-hidden">
                  <iframe
                    title="Property Location"
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    loading="lazy"
                    src={`https://www.google.com/maps/embed/v1/place?key=AIzaSyBFw0Qbyq9zTFTd-tUY6dZWTgaQzuU17R8&q=${property.latitude},${property.longitude}&zoom=15`}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Inquiry Form */}
          <div className="lg:col-span-1">
            <div className="bg-white border border-gray-100 p-8 sticky top-28">
              <h3 className="font-heading text-xl font-semibold text-navy-900 mb-6">Interested in this property?</h3>
              <form onSubmit={handleInquiry} className="space-y-4" data-testid="inquiry-form">
                <input
                  type="text"
                  placeholder="Your Name"
                  required
                  value={inquiry.name}
                  onChange={(e) => setInquiry({...inquiry, name: e.target.value})}
                  className="w-full input-premium border border-gray-200 px-4 py-3"
                  data-testid="inquiry-name"
                />
                <input
                  type="email"
                  placeholder="Email Address"
                  required
                  value={inquiry.email}
                  onChange={(e) => setInquiry({...inquiry, email: e.target.value})}
                  className="w-full input-premium border border-gray-200 px-4 py-3"
                  data-testid="inquiry-email"
                />
                <input
                  type="tel"
                  placeholder="Phone Number"
                  value={inquiry.phone}
                  onChange={(e) => setInquiry({...inquiry, phone: e.target.value})}
                  className="w-full input-premium border border-gray-200 px-4 py-3"
                  data-testid="inquiry-phone"
                />
                <textarea
                  placeholder="Your Message"
                  required
                  rows={4}
                  value={inquiry.message}
                  onChange={(e) => setInquiry({...inquiry, message: e.target.value})}
                  className="w-full input-premium border border-gray-200 px-4 py-3 resize-none"
                  data-testid="inquiry-message"
                />
                <button 
                  type="submit" 
                  disabled={submitting}
                  className="btn-gold w-full disabled:opacity-50"
                  data-testid="inquiry-submit"
                >
                  {submitting ? 'Sending...' : 'Send Inquiry'}
                </button>
              </form>
              
              <div className="mt-6 pt-6 border-t border-gray-100">
                <a
                  href="https://wa.me/447846878851"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-outline w-full flex items-center justify-center gap-2"
                  data-testid="whatsapp-property"
                >
                  <MessageCircle className="w-5 h-5" />
                  WhatsApp Us
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// About Page
const AboutPage = () => {
  const [team, setTeam] = useState([]);

  useEffect(() => {
    api.get('/team').then(res => setTeam(res.data.team)).catch(() => {});
  }, []);

  return (
    <div className="pt-20" data-testid="about-page">
      {/* Header */}
      <div className="bg-navy-900 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="font-heading text-4xl md:text-5xl font-bold text-white">About Us</h1>
          <p className="text-white/70 mt-4 text-lg">Our story, mission, and vision</p>
        </div>
      </div>

      {/* Who We Are */}
      <section className="section-padding bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <span className="text-gold-500 text-sm uppercase tracking-widest font-semibold">Who We Are</span>
              <h2 className="font-heading text-4xl font-bold text-navy-900 mt-2 mb-6">
                Dubai's Premier Real Estate Agency
              </h2>
              <p className="text-gray-600 leading-relaxed mb-6">
                DMS Real Estates L.L.C is a premier real estate agency based in Dubai, dedicated to providing 
                top-tier property solutions. We specialize in luxury residential properties, commercial real estate, 
                and investment opportunities.
              </p>
              <p className="text-gray-600 leading-relaxed">
                With a team of experienced professionals, we guide our clients through every step of the buying, 
                selling, or renting process, ensuring transparency and success.
              </p>
            </div>
            <div className="relative">
              <img 
                src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=800"
                alt="About DMS"
                className="w-full h-[500px] object-cover"
              />
              <div className="absolute -bottom-8 -left-8 bg-gold-500 text-white p-8">
                <div className="font-heading text-4xl font-bold">15+</div>
                <div className="text-sm uppercase tracking-wider">Years of Excellence</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="section-padding bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="text-gold-500 text-sm uppercase tracking-widest font-semibold">Our Values</span>
            <h2 className="font-heading text-4xl font-bold text-navy-900 mt-2">What Drives Us</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { title: 'Integrity', desc: 'We operate with the highest ethical standards, ensuring honesty and transparency.' },
              { title: 'Innovation', desc: 'We embrace new technologies and creative solutions to deliver exceptional results.' },
              { title: 'Client-Centric', desc: 'Our clients are at the heart of everything we do.' },
              { title: 'Excellence', desc: 'We are committed to delivering outstanding service and superior outcomes.' }
            ].map((value, i) => (
              <div key={i} className="bg-white p-8 border border-gray-100 text-center">
                <div className="w-12 h-12 bg-gold-500 text-white rounded-none flex items-center justify-center mx-auto mb-4 font-heading font-bold text-xl">
                  {i + 1}
                </div>
                <h3 className="font-heading text-xl font-semibold text-navy-900 mb-3">{value.title}</h3>
                <p className="text-gray-600 text-sm">{value.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="section-padding bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="text-gold-500 text-sm uppercase tracking-widest font-semibold">Our Team</span>
            <h2 className="font-heading text-4xl font-bold text-navy-900 mt-2">Meet the Experts</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {team.map((member, i) => (
              <div key={member.id || i} className="text-center group">
                <div className="relative overflow-hidden mb-6">
                  <img 
                    src={member.image}
                    alt={member.name}
                    className="w-full h-80 object-cover grayscale group-hover:grayscale-0 transition-all duration-500"
                  />
                </div>
                <h3 className="font-heading text-xl font-semibold text-navy-900">{member.name}</h3>
                <p className="text-gold-600">{member.position}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

// Contact Page
const ContactPage = () => {
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: 'General Inquiry', message: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/inquiries', form);
      toast.success('Message sent successfully! We\'ll get back to you soon.');
      setForm({ name: '', email: '', phone: '', subject: 'General Inquiry', message: '' });
    } catch (err) {
      toast.error('Failed to send message');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-20" data-testid="contact-page">
      {/* Header */}
      <div className="bg-navy-900 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="font-heading text-4xl md:text-5xl font-bold text-white">Contact Us</h1>
          <p className="text-white/70 mt-4 text-lg">We'd love to hear from you</p>
        </div>
      </div>

      <section className="section-padding bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
            {/* Contact Info */}
            <div>
              <h2 className="font-heading text-3xl font-bold text-navy-900 mb-6">Get In Touch</h2>
              <p className="text-gray-600 mb-10 leading-relaxed">
                Whether you're looking to buy, sell, or rent, our team is here to help you every step of the way.
              </p>
              
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-gold-50 flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-6 h-6 text-gold-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-navy-900 mb-1">Office Address</h3>
                    <p className="text-gray-600">Dubai, UAE</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-gold-50 flex items-center justify-center flex-shrink-0">
                    <Phone className="w-6 h-6 text-gold-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-navy-900 mb-1">Phone</h3>
                    <p className="text-gray-600">+(44) 784 687 8851</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-gold-50 flex items-center justify-center flex-shrink-0">
                    <Mail className="w-6 h-6 text-gold-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-navy-900 mb-1">Email</h3>
                    <p className="text-gray-600">info@dmsrealestatellc.com</p>
                  </div>
                </div>
              </div>

              {/* Map */}
              <div className="mt-10 h-64 bg-gray-100">
                <iframe
                  title="Office Location"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  loading="lazy"
                  src="https://www.google.com/maps/embed/v1/place?key=AIzaSyBFw0Qbyq9zTFTd-tUY6dZWTgaQzuU17R8&q=Dubai,UAE&zoom=12"
                />
              </div>
            </div>

            {/* Contact Form */}
            <div>
              <h2 className="font-heading text-3xl font-bold text-navy-900 mb-6">Send a Message</h2>
              <form onSubmit={handleSubmit} className="space-y-6" data-testid="contact-form">
                <div>
                  <input
                    type="text"
                    placeholder="Full Name"
                    required
                    value={form.name}
                    onChange={(e) => setForm({...form, name: e.target.value})}
                    className="w-full input-premium border border-gray-200 px-4 py-4"
                    data-testid="contact-name"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <input
                    type="email"
                    placeholder="Email Address"
                    required
                    value={form.email}
                    onChange={(e) => setForm({...form, email: e.target.value})}
                    className="w-full input-premium border border-gray-200 px-4 py-4"
                    data-testid="contact-email"
                  />
                  <input
                    type="tel"
                    placeholder="Phone Number"
                    value={form.phone}
                    onChange={(e) => setForm({...form, phone: e.target.value})}
                    className="w-full input-premium border border-gray-200 px-4 py-4"
                    data-testid="contact-phone"
                  />
                </div>
                <div>
                  <select
                    value={form.subject}
                    onChange={(e) => setForm({...form, subject: e.target.value})}
                    className="w-full input-premium border border-gray-200 px-4 py-4"
                    data-testid="contact-subject"
                  >
                    <option>General Inquiry</option>
                    <option>Buying</option>
                    <option>Selling</option>
                    <option>Renting</option>
                  </select>
                </div>
                <div>
                  <textarea
                    placeholder="Your Message"
                    required
                    rows={5}
                    value={form.message}
                    onChange={(e) => setForm({...form, message: e.target.value})}
                    className="w-full input-premium border border-gray-200 px-4 py-4 resize-none"
                    data-testid="contact-message"
                  />
                </div>
                <button 
                  type="submit" 
                  disabled={submitting}
                  className="btn-gold w-full disabled:opacity-50"
                  data-testid="contact-submit"
                >
                  {submitting ? 'Sending...' : 'Submit Request'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

// Login Page
const LoginPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isLogin) {
        await login(form.email, form.password);
        toast.success('Welcome back!');
      } else {
        await register(form.name, form.email, form.password, form.phone);
        toast.success('Account created successfully!');
      }
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pt-20 min-h-screen flex items-center justify-center bg-slate-50" data-testid="login-page">
      <div className="max-w-md w-full mx-4">
        <div className="bg-white p-10 border border-gray-100">
          <div className="text-center mb-8">
            <h1 className="font-heading text-3xl font-bold text-navy-900">
              {isLogin ? 'Welcome Back' : 'Create Account'}
            </h1>
            <p className="text-gray-600 mt-2">
              {isLogin ? 'Sign in to access your account' : 'Join DMS Real Estate today'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {!isLogin && (
              <input
                type="text"
                placeholder="Full Name"
                required={!isLogin}
                value={form.name}
                onChange={(e) => setForm({...form, name: e.target.value})}
                className="w-full input-premium border border-gray-200 px-4 py-4"
                data-testid="auth-name"
              />
            )}
            <input
              type="email"
              placeholder="Email Address"
              required
              value={form.email}
              onChange={(e) => setForm({...form, email: e.target.value})}
              className="w-full input-premium border border-gray-200 px-4 py-4"
              data-testid="auth-email"
            />
            <input
              type="password"
              placeholder="Password"
              required
              value={form.password}
              onChange={(e) => setForm({...form, password: e.target.value})}
              className="w-full input-premium border border-gray-200 px-4 py-4"
              data-testid="auth-password"
            />
            {!isLogin && (
              <input
                type="tel"
                placeholder="Phone Number (Optional)"
                value={form.phone}
                onChange={(e) => setForm({...form, phone: e.target.value})}
                className="w-full input-premium border border-gray-200 px-4 py-4"
                data-testid="auth-phone"
              />
            )}
            <button 
              type="submit" 
              disabled={loading}
              className="btn-gold w-full disabled:opacity-50"
              data-testid="auth-submit"
            >
              {loading ? 'Please wait...' : (isLogin ? 'Sign In' : 'Create Account')}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => setIsLogin(!isLogin)}
              className="text-gold-600 hover:text-gold-700 text-sm"
              data-testid="auth-toggle"
            >
              {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Favorites Page
const FavoritesPage = () => {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    api.get('/favorites')
      .then(res => setFavorites(res.data.properties))
      .finally(() => setLoading(false));
  }, [user, navigate]);

  const removeFavorite = async (propertyId) => {
    try {
      await api.delete(`/favorites/${propertyId}`);
      setFavorites(favorites.filter(p => p.id !== propertyId));
      toast.success('Removed from favorites');
    } catch {
      toast.error('Failed to remove');
    }
  };

  return (
    <div className="pt-20" data-testid="favorites-page">
      <div className="bg-navy-900 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="font-heading text-4xl md:text-5xl font-bold text-white">My Favorites</h1>
          <p className="text-white/70 mt-4 text-lg">Properties you've saved</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {loading ? (
          <div className="text-center py-20">
            <div className="w-12 h-12 border-4 border-gold-500 border-t-transparent rounded-full animate-spin mx-auto" />
          </div>
        ) : favorites.length === 0 ? (
          <div className="text-center py-20">
            <Heart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg mb-6">No favorites yet</p>
            <Link to="/properties" className="btn-gold">Browse Properties</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {favorites.map(property => (
              <PropertyCard 
                key={property.id} 
                property={property} 
                onFavorite={removeFavorite}
                isFavorite={true}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// Admin Page
const AdminPage = () => {
  const [properties, setProperties] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [activeTab, setActiveTab] = useState('properties');
  const [editingProperty, setEditingProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      navigate('/');
      return;
    }
    fetchData();
  }, [user, navigate]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [propsRes, inqRes] = await Promise.all([
        api.get('/properties'),
        api.get('/inquiries')
      ]);
      setProperties(propsRes.data.properties);
      setInquiries(inqRes.data.inquiries);
    } catch {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const deleteProperty = async (id) => {
    if (!window.confirm('Delete this property?')) return;
    try {
      await api.delete(`/properties/${id}`);
      setProperties(properties.filter(p => p.id !== id));
      toast.success('Property deleted');
    } catch {
      toast.error('Failed to delete');
    }
  };

  const updateInquiryStatus = async (id, status) => {
    try {
      await api.put(`/inquiries/${id}/status?status=${status}`);
      setInquiries(inquiries.map(i => i.id === id ? {...i, status} : i));
      toast.success('Status updated');
    } catch {
      toast.error('Failed to update');
    }
  };

  if (loading) {
    return (
      <div className="pt-20 min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-gold-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="pt-20" data-testid="admin-page">
      <div className="bg-navy-900 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="font-heading text-3xl font-bold text-white">Admin Dashboard</h1>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs */}
        <div className="flex gap-4 mb-8">
          {['properties', 'inquiries'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-6 py-3 text-sm uppercase tracking-wider font-semibold ${
                activeTab === tab 
                  ? 'bg-navy-900 text-white' 
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
              data-testid={`admin-tab-${tab}`}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === 'properties' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="font-heading text-2xl font-semibold">Properties ({properties.length})</h2>
              <button 
                onClick={() => setEditingProperty({})}
                className="btn-gold"
                data-testid="add-property-btn"
              >
                Add Property
              </button>
            </div>

            <div className="bg-white border border-gray-100 overflow-hidden">
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="text-left p-4 font-semibold text-navy-900">Property</th>
                    <th className="text-left p-4 font-semibold text-navy-900">Location</th>
                    <th className="text-left p-4 font-semibold text-navy-900">Price</th>
                    <th className="text-left p-4 font-semibold text-navy-900">Status</th>
                    <th className="text-left p-4 font-semibold text-navy-900">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {properties.map(prop => (
                    <tr key={prop.id} className="border-t border-gray-100">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <img src={prop.images?.[0]} alt="" className="w-16 h-12 object-cover" />
                          <span className="font-medium">{prop.title}</span>
                        </div>
                      </td>
                      <td className="p-4 text-gray-600">{prop.location}</td>
                      <td className="p-4 font-semibold">AED {prop.price?.toLocaleString()}</td>
                      <td className="p-4">
                        <span className={`px-3 py-1 text-xs uppercase ${
                          prop.status === 'for_sale' ? 'bg-gold-100 text-gold-700' : 'bg-blue-100 text-blue-700'
                        }`}>
                          {prop.status === 'for_sale' ? 'Sale' : 'Rent'}
                        </span>
                      </td>
                      <td className="p-4">
                        <button
                          onClick={() => setEditingProperty(prop)}
                          className="text-gold-600 hover:text-gold-700 mr-4"
                          data-testid={`edit-property-${prop.id}`}
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteProperty(prop.id)}
                          className="text-red-600 hover:text-red-700"
                          data-testid={`delete-property-${prop.id}`}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'inquiries' && (
          <div>
            <h2 className="font-heading text-2xl font-semibold mb-6">Inquiries ({inquiries.length})</h2>
            <div className="space-y-4">
              {inquiries.map(inq => (
                <div key={inq.id} className="bg-white border border-gray-100 p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="font-semibold text-navy-900">{inq.name}</h3>
                      <p className="text-sm text-gray-500">{inq.email} • {inq.phone}</p>
                    </div>
                    <select
                      value={inq.status}
                      onChange={(e) => updateInquiryStatus(inq.id, e.target.value)}
                      className={`px-3 py-1 text-xs uppercase border-none ${
                        inq.status === 'new' ? 'bg-yellow-100 text-yellow-700' :
                        inq.status === 'read' ? 'bg-blue-100 text-blue-700' :
                        'bg-green-100 text-green-700'
                      }`}
                    >
                      <option value="new">New</option>
                      <option value="read">Read</option>
                      <option value="responded">Responded</option>
                    </select>
                  </div>
                  <p className="text-gray-600 font-medium mb-2">{inq.subject}</p>
                  <p className="text-gray-500">{inq.message}</p>
                  <p className="text-xs text-gray-400 mt-4">
                    {new Date(inq.created_at).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Property Modal */}
        {editingProperty && (
          <PropertyModal 
            property={editingProperty} 
            onClose={() => setEditingProperty(null)}
            onSave={() => { setEditingProperty(null); fetchData(); }}
          />
        )}
      </div>
    </div>
  );
};

// Property Modal for Admin
const PropertyModal = ({ property, onClose, onSave }) => {
  const isNew = !property.id;
  const [form, setForm] = useState({
    title: property.title || '',
    description: property.description || '',
    price: property.price || '',
    property_type: property.property_type || 'apartment',
    status: property.status || 'for_sale',
    bedrooms: property.bedrooms || '',
    bathrooms: property.bathrooms || '',
    area: property.area || '',
    location: property.location || '',
    address: property.address || '',
    amenities: property.amenities?.join(', ') || '',
    images: property.images?.join('\n') || '',
    featured: property.featured || false,
    latitude: property.latitude || '',
    longitude: property.longitude || ''
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data = {
        ...form,
        price: parseFloat(form.price),
        bedrooms: parseInt(form.bedrooms),
        bathrooms: parseInt(form.bathrooms),
        area: parseFloat(form.area),
        amenities: form.amenities.split(',').map(s => s.trim()).filter(Boolean),
        images: form.images.split('\n').map(s => s.trim()).filter(Boolean),
        latitude: form.latitude ? parseFloat(form.latitude) : null,
        longitude: form.longitude ? parseFloat(form.longitude) : null
      };

      if (isNew) {
        await api.post('/properties', data);
        toast.success('Property created');
      } else {
        await api.put(`/properties/${property.id}`, data);
        toast.success('Property updated');
      }
      onSave();
    } catch (err) {
      toast.error('Failed to save property');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center">
          <h2 className="font-heading text-2xl font-semibold">
            {isNew ? 'Add Property' : 'Edit Property'}
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X className="w-6 h-6" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <input
            type="text"
            placeholder="Title"
            required
            value={form.title}
            onChange={(e) => setForm({...form, title: e.target.value})}
            className="w-full input-premium border border-gray-200 px-4 py-3"
          />
          <textarea
            placeholder="Description"
            required
            rows={4}
            value={form.description}
            onChange={(e) => setForm({...form, description: e.target.value})}
            className="w-full input-premium border border-gray-200 px-4 py-3 resize-none"
          />
          <div className="grid grid-cols-2 gap-4">
            <input
              type="number"
              placeholder="Price (AED)"
              required
              value={form.price}
              onChange={(e) => setForm({...form, price: e.target.value})}
              className="w-full input-premium border border-gray-200 px-4 py-3"
            />
            <select
              value={form.property_type}
              onChange={(e) => setForm({...form, property_type: e.target.value})}
              className="w-full input-premium border border-gray-200 px-4 py-3"
            >
              <option value="apartment">Apartment</option>
              <option value="villa">Villa</option>
              <option value="penthouse">Penthouse</option>
              <option value="house">House</option>
            </select>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <input
              type="number"
              placeholder="Bedrooms"
              required
              value={form.bedrooms}
              onChange={(e) => setForm({...form, bedrooms: e.target.value})}
              className="w-full input-premium border border-gray-200 px-4 py-3"
            />
            <input
              type="number"
              placeholder="Bathrooms"
              required
              value={form.bathrooms}
              onChange={(e) => setForm({...form, bathrooms: e.target.value})}
              className="w-full input-premium border border-gray-200 px-4 py-3"
            />
            <input
              type="number"
              placeholder="Area (sqft)"
              required
              value={form.area}
              onChange={(e) => setForm({...form, area: e.target.value})}
              className="w-full input-premium border border-gray-200 px-4 py-3"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="Location"
              required
              value={form.location}
              onChange={(e) => setForm({...form, location: e.target.value})}
              className="w-full input-premium border border-gray-200 px-4 py-3"
            />
            <select
              value={form.status}
              onChange={(e) => setForm({...form, status: e.target.value})}
              className="w-full input-premium border border-gray-200 px-4 py-3"
            >
              <option value="for_sale">For Sale</option>
              <option value="for_rent">For Rent</option>
            </select>
          </div>
          <input
            type="text"
            placeholder="Full Address"
            required
            value={form.address}
            onChange={(e) => setForm({...form, address: e.target.value})}
            className="w-full input-premium border border-gray-200 px-4 py-3"
          />
          <input
            type="text"
            placeholder="Amenities (comma separated)"
            value={form.amenities}
            onChange={(e) => setForm({...form, amenities: e.target.value})}
            className="w-full input-premium border border-gray-200 px-4 py-3"
          />
          <textarea
            placeholder="Image URLs (one per line)"
            rows={3}
            value={form.images}
            onChange={(e) => setForm({...form, images: e.target.value})}
            className="w-full input-premium border border-gray-200 px-4 py-3 resize-none"
          />
          <div className="grid grid-cols-2 gap-4">
            <input
              type="number"
              step="any"
              placeholder="Latitude"
              value={form.latitude}
              onChange={(e) => setForm({...form, latitude: e.target.value})}
              className="w-full input-premium border border-gray-200 px-4 py-3"
            />
            <input
              type="number"
              step="any"
              placeholder="Longitude"
              value={form.longitude}
              onChange={(e) => setForm({...form, longitude: e.target.value})}
              className="w-full input-premium border border-gray-200 px-4 py-3"
            />
          </div>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => setForm({...form, featured: e.target.checked})}
              className="w-5 h-5 accent-gold-500"
            />
            <span>Featured Property</span>
          </label>
          
          <div className="flex gap-4 pt-4">
            <button type="button" onClick={onClose} className="btn-outline flex-1">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-gold flex-1 disabled:opacity-50">
              {saving ? 'Saving...' : (isNew ? 'Create' : 'Update')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Main App Component
function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/properties" element={<PropertiesPage />} />
              <Route path="/property/:id" element={<PropertyDetailPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/favorites" element={<FavoritesPage />} />
              <Route path="/admin" element={<AdminPage />} />
            </Routes>
          </main>
          <Footer />
          <WhatsAppButton />
          <Toaster position="top-right" richColors />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
