
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import '../styles/Products.css';

const API_URL = 'http://localhost:3000/api/products';
const CATEGORY_API_URL = 'http://localhost:3000/api/categories';

const quickPrices = [
  { label: 'Under ₹1,000', min: 0, max: 999 },
  { label: '₹1,000 – ₹2,000', min: 1000, max: 2000 },
  { label: '₹2,000 – ₹5,000', min: 2000, max: 5000 },
  { label: 'Above ₹5,000', min: 5001, max: Infinity },
];

function Products() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [categoryLoading, setCategoryLoading] = useState(true);

  const [error, setError] = useState('');
  const [categoryError, setCategoryError] = useState('');

  const [retryCount, setRetryCount] = useState(0);
  const [categoryRetryCount, setCategoryRetryCount] = useState(0);

  const [category, setCategory] = useState(
    searchParams.get('category') || 'All Products'
  );

  const [search, setSearch] = useState(
    searchParams.get('search') || ''
  );

  const [sort, setSort] = useState('featured');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [quickPrice, setQuickPrice] = useState('');

  // ==========================================
  // SYNC SEARCH AND CATEGORY WITH URL
  // ==========================================

  useEffect(() => {
    setSearch(searchParams.get('search') || '');
    setCategory(searchParams.get('category') || 'All Products');
  }, [searchParams]);

  // ==========================================
  // FETCH CATEGORIES FROM MONGODB
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    const fetchCategories = async () => {
      try {
        setCategoryLoading(true);
        setCategoryError('');

        const response = await fetch(CATEGORY_API_URL, {
          method: 'GET',
          signal: controller.signal,
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || 'Failed to retrieve categories'
          );
        }

        const categoryList = Array.isArray(data)
          ? data
          : data.categories || [];

        if (!Array.isArray(categoryList)) {
          throw new Error('Invalid category data received from server');
        }

        setCategories(categoryList);
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('Category fetching error:', err);
          setCategoryError(
            err.message || 'Unable to load categories'
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setCategoryLoading(false);
        }
      }
    };

    fetchCategories();

    return () => controller.abort();
  }, [categoryRetryCount]);

  // ==========================================
  // FETCH PRODUCTS FROM MONGODB
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError('');

        const response = await fetch(API_URL, {
          method: 'GET',
          signal: controller.signal,
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || 'Failed to retrieve products'
          );
        }

        if (!Array.isArray(data.products)) {
          throw new Error('Invalid product data received from server');
        }

        setProducts(data.products);
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('Product fetching error:', err);
          setError(err.message || 'Unable to load products');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchProducts();

    return () => controller.abort();
  }, [retryCount]);

  // ==========================================
  // FILTER AND SORT PRODUCTS
  // ==========================================

  const filteredProducts = useMemo(() => {
    let result = [...products];

    // CATEGORY FILTER
    if (category !== 'All Products') {
      result = result.filter(
        product => product.category?.name === category
      );
    }

    // SEARCH FILTER
    if (search.trim()) {
      const searchValue = search.trim().toLowerCase();

      result = result.filter(product =>
        product.name?.toLowerCase().includes(searchValue) ||
        product.description?.toLowerCase().includes(searchValue)
      );
    }

    // QUICK PRICE FILTER
    const selectedQuickPrice = quickPrices.find(
      item => item.label === quickPrice
    );

    if (selectedQuickPrice) {
      result = result.filter(product =>
        product.price >= selectedQuickPrice.min &&
        product.price <= selectedQuickPrice.max
      );
    }

    // CUSTOM MINIMUM PRICE
    if (minPrice !== '') {
      result = result.filter(
        product => product.price >= Number(minPrice)
      );
    }

    // CUSTOM MAXIMUM PRICE
    if (maxPrice !== '') {
      result = result.filter(
        product => product.price <= Number(maxPrice)
      );
    }

    // SORTING
    if (sort === 'low') {
      result.sort((a, b) => a.price - b.price);
    } else if (sort === 'high') {
      result.sort((a, b) => b.price - a.price);
    } else if (sort === 'rating') {
      result.sort(
        (a, b) => (b.rating || 0) - (a.rating || 0)
      );
    }

    return result;
  }, [
    products,
    category,
    search,
    sort,
    minPrice,
    maxPrice,
    quickPrice,
  ]);

  // ==========================================
  // CLEAR FILTERS
  // ==========================================

  const clearFilters = () => {
    setCategory('All Products');
    setSearch('');
    setSort('featured');
    setMinPrice('');
    setMaxPrice('');
    setQuickPrice('');

    setSearchParams({});
  };

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (loading) {
    return (
      <div className="catalog-page">
        <div className="catalog-empty">
          <h3>Loading Products...</h3>
          <p>Please wait while we fetch products from RapidShop.</p>
        </div>
      </div>
    );
  }

  // ==========================================
  // ERROR SCREEN
  // ==========================================

  if (error) {
    return (
      <div className="catalog-page">
        <div className="catalog-empty">
          <h3>Unable to Load Products</h3>
          <p>{error}</p>

          <button onClick={() => setRetryCount(prev => prev + 1)}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // MAIN PAGE
  // ==========================================

  return (
    <div className="catalog-page">

      <section className="catalog-heading">
        <div>
          <span>RAPIDSHOP COLLECTION</span>
          <h1>Explore Products</h1>
          <p>Discover products you'll love, all in one place.</p>
        </div>

        <div className="catalog-heading-decoration">
          <strong>R</strong>
        </div>
      </section>

      <div className="catalog-breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <span>Products</span>
      </div>

      <section className="catalog-layout">

        {/* FILTER SIDEBAR */}

        <aside className="catalog-sidebar">

          <div className="catalog-filter-heading">
            <h3>FILTER PRODUCTS</h3>
            <button onClick={clearFilters}>Clear All</button>
          </div>

          {/* DYNAMIC DATABASE CATEGORIES */}

          <div className="catalog-filter-group">
            <h4>Categories</h4>

            {/* ALL PRODUCTS */}

            <button
              className={`catalog-filter-option ${
                category === 'All Products' ? 'active' : ''
              }`}
              onClick={() => {
                setCategory('All Products');

                const nextParams = new URLSearchParams(searchParams);
                nextParams.delete('category');
                setSearchParams(nextParams);
              }}
            >
              <span>All Products</span>
              <span>›</span>
            </button>

            {/* CATEGORY LOADING */}

            {categoryLoading && (
              <p>Loading categories...</p>
            )}

            {/* CATEGORY ERROR */}

            {categoryError && (
              <div>
                <p>{categoryError}</p>

                <button
                  type="button"
                  onClick={() =>
                    setCategoryRetryCount(prev => prev + 1)
                  }
                >
                  Retry Categories
                </button>
              </div>
            )}

            {/* CATEGORIES FROM DATABASE */}

            {!categoryLoading &&
              !categoryError &&
              categories.map(item => (
                <button
                  key={item._id || item.name}
                  className={`catalog-filter-option ${
                    category === item.name ? 'active' : ''
                  }`}
                  onClick={() => {
                    setCategory(item.name);

                    const nextParams = new URLSearchParams(searchParams);
                    nextParams.set('category', item.name);
                    setSearchParams(nextParams);
                  }}
                >
                  <span>{item.name}</span>
                  <span>›</span>
                </button>
              ))}

          </div>

          {/* PRICE FILTER */}

          <div className="catalog-filter-group">
            <h4>Price Range</h4>

            {quickPrices.map(item => (
              <label
                className="catalog-price-option"
                key={item.label}
              >
                <input
                  type="checkbox"
                  checked={quickPrice === item.label}
                  onChange={() => {
                    setQuickPrice(prev =>
                      prev === item.label ? '' : item.label
                    );
                    setMinPrice('');
                    setMaxPrice('');
                  }}
                />

                <span>{item.label}</span>
              </label>
            ))}

            <div className="catalog-custom-price">
              <p>Custom Price</p>

              <div className="catalog-price-inputs">
                <input
                  type="number"
                  min="0"
                  placeholder="Min ₹"
                  value={minPrice}
                  onChange={e => {
                    setMinPrice(e.target.value);
                    setQuickPrice('');
                  }}
                />

                <input
                  type="number"
                  min="0"
                  placeholder="Max ₹"
                  value={maxPrice}
                  onChange={e => {
                    setMaxPrice(e.target.value);
                    setQuickPrice('');
                  }}
                />
              </div>
            </div>
          </div>

          <div className="catalog-sidebar-note">
            <strong>Find your favourites</strong>
            <p>
              Explore our collections and discover something new.
            </p>
          </div>

        </aside>

        {/* PRODUCT SECTION */}

        <main className="catalog-main">

          <div className="catalog-toolbar">
            <div>
              <h2>{category}</h2>
              <p>{filteredProducts.length} products found</p>
            </div>

            <select
              value={sort}
              onChange={e => setSort(e.target.value)}
            >
              <option value="featured">Sort: Featured</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>

          {/* SEARCH */}

          <div className="catalog-search">
            <span>⌕</span>

            <input
              type="search"
              placeholder="Search products..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          {/* ACTIVE FILTERS */}

          <div className="catalog-active-filters">

            {quickPrice && <span>{quickPrice}</span>}

            {minPrice && <span>Min: ₹{minPrice}</span>}

            {maxPrice && <span>Max: ₹{maxPrice}</span>}

            {(quickPrice || minPrice || maxPrice) && (
              <button
                onClick={() => {
                  setQuickPrice('');
                  setMinPrice('');
                  setMaxPrice('');
                }}
              >
                Remove price filter ×
              </button>
            )}

          </div>

          {/* PRODUCT GRID */}

          {filteredProducts.length > 0 ? (

            <div className="catalog-product-grid">

              {filteredProducts.map(product => {

                const productCategory =
                  product.category?.name || 'Uncategorized';

                return (
                  <article
                    className="catalog-product-card"
                    key={product._id}
                  >

                    <Link
                      to={`/products/${product._id}`}
                      className="catalog-product-image"
                    >

                      {product.badge && (
                        <span className="catalog-product-badge">
                          {product.badge}
                        </span>
                      )}

                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                      />

                    </Link>

                    <div className="catalog-product-details">

                      <span className="catalog-product-category">
                        {productCategory}
                      </span>

                      <Link
                        to={`/products/${product._id}`}
                        className="catalog-product-name"
                      >
                        {product.name}
                      </Link>

                      {/* RATING - SHOW ONLY IF REVIEWS EXIST */}

                      {Number(product.numReviews) > 0 && (
                        <div className="catalog-product-rating">
                          ★ {Number(product.rating || 0).toFixed(1)}
                          <span>
                            {' '}({product.numReviews} reviews)
                          </span>
                        </div>
                      )}

                      <div className="catalog-product-pricing">

                        <strong>
                          ₹{Number(product.price).toLocaleString('en-IN')}
                        </strong>

                        {product.oldPrice > product.price && (
                          <del>
                            ₹{Number(product.oldPrice).toLocaleString('en-IN')}
                          </del>
                        )}

                      </div>

                      <Link
                        to={`/products/${product._id}`}
                        className="catalog-view-button"
                      >
                        View Product
                      </Link>

                    </div>

                  </article>
                );
              })}

            </div>

          ) : (

            <div className="catalog-empty">
              <h3>No products found</h3>

              <p>
                Try adjusting your search, price range or category.
              </p>

              <button onClick={clearFilters}>
                Clear Filters
              </button>
            </div>

          )}

        </main>

      </section>

    </div>
  );
}

export default Products;
