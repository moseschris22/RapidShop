
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import '../styles/Home.css';

function Home() {
  // CATEGORY STATES
  const [categories, setCategories] = useState([]);
  const [categoryLoading, setCategoryLoading] = useState(true);
  const [categoryError, setCategoryError] = useState('');

  // PRODUCT STATES
  const [products, setProducts] = useState([]);
  const [productLoading, setProductLoading] = useState(true);
  const [productError, setProductError] = useState('');

  // CATEGORY SCROLL REFERENCE
  const categoryScrollRef = useRef(null);

  // PRODUCT SCROLL REFERENCE
  const productScrollRef = useRef(null);

  // SCROLL CATEGORY CARDS LEFT OR RIGHT
  const scrollCategories = (direction) => {
    if (categoryScrollRef.current) {
      categoryScrollRef.current.scrollBy({
        left: direction * 300,
        behavior: 'smooth'
      });
    }
  };

  // SCROLL PRODUCT CARDS LEFT OR RIGHT
  const scrollProducts = (direction) => {
    if (productScrollRef.current) {
      productScrollRef.current.scrollBy({
        left: direction * 350,
        behavior: 'smooth'
      });
    }
  };

  // FETCH CATEGORIES FROM DATABASE
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await fetch(
          'http://localhost:3000/api/categories'
        );

        if (!response.ok) {
          throw new Error('Failed to fetch categories');
        }

        const data = await response.json();

        const categoryList = Array.isArray(data)
          ? data
          : data.categories || [];

        setCategories(categoryList);
      } catch (error) {
        console.error('Category fetching error:', error);

        setCategoryError(
          'Unable to load categories. Please try again.'
        );
      } finally {
        setCategoryLoading(false);
      }
    };

    fetchCategories();
  }, []);

  // FETCH PRODUCTS FROM DATABASE
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch(
          'http://localhost:3000/api/products'
        );

        if (!response.ok) {
          throw new Error('Failed to fetch products');
        }

        const data = await response.json();

        setProducts(
          Array.isArray(data.products) ? data.products : []
        );

      } catch (error) {
        console.error('Product fetching error:', error);

        setProductError(
          'Unable to load products. Please try again.'
        );
      } finally {
        setProductLoading(false);
      }
    };

    fetchProducts();
  }, []);

  return (
    <div className="market-home">

      {/* HERO BANNER */}
      <section className="market-hero">

        <div className="market-hero-content">

          <span className="market-hero-tag">
            THE BIG SHOPPING EXPERIENCE
          </span>

          <h1>
            Everything you love.
            <span> All in one place.</span>
          </h1>

          <p>
            Discover amazing products, exciting offers and everyday
            essentials at prices you'll love.
          </p>

          <div className="market-hero-buttons">

            <Link to="/products" className="market-primary-btn">
              Shop Now <span>→</span>
            </Link>

            <Link to="/products" className="market-outline-btn">
              Explore Products
            </Link>

          </div>

          <div className="market-hero-points">
            <span>✓ Great deals</span>
            <span>✓ Easy shopping</span>
            <span>✓ Secure checkout</span>
          </div>

        </div>

        <div className="market-hero-image">

          <img
            src="https://images.unsplash.com/photo-1607082349566-187342175e2f?auto=format&fit=crop&w=1000&q=85"
            alt="Online shopping offers"
          />

          <div className="market-offer-card">
            <small>EXCITING DEALS</small>
            <strong>Shop More.</strong>
            <strong>Save More.</strong>
          </div>

        </div>

      </section>

      {/* PROMO STRIP */}
      <section className="market-promo-strip">

        <div>
          <span>✦</span>
          <p>Discover New Arrivals</p>
        </div>

        <div>
          <span>✓</span>
          <p>Convenient Shopping</p>
        </div>

        <div>
          <span>♡</span>
          <p>Products You'll Love</p>
        </div>

      </section>

      {/* DYNAMIC CATEGORY SECTION */}
      <section className="market-section">

        <div className="market-section-heading">

          <div>
            <span className="market-eyebrow">
              EXPLORE OUR COLLECTION
            </span>

            <h2>Shop by Category</h2>

            <p>Find what you need, all in one place.</p>
          </div>

          {/* CATEGORY NAVIGATION BUTTONS */}
          <div className="market-category-controls">

            <button
              type="button"
              className="market-category-arrow"
              onClick={() => scrollCategories(-1)}
              aria-label="Scroll categories left"
            >
              &#10094;
            </button>

            <button
              type="button"
              className="market-category-arrow"
              onClick={() => scrollCategories(1)}
              aria-label="Scroll categories right"
            >
              &#10095;
            </button>

            <Link to="/products" className="market-view-all">
              View All Products →
            </Link>

          </div>

        </div>

        {categoryLoading ? (

          <p>Loading categories...</p>

        ) : categoryError ? (

          <p>{categoryError}</p>

        ) : categories.length === 0 ? (

          <p>No categories available yet.</p>

        ) : (

          <div
            className="market-category-grid"
            ref={categoryScrollRef}
          >

            {categories.map((category) => (

              <Link
                to={`/products?category=${encodeURIComponent(category.name)}`}
                className="market-category-card"
                key={category._id}
              >

                <img
                  src={
                    category.image ||
                    category.imageUrl ||
                    'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=600&q=80'
                  }
                  alt={category.name}
                />

                <div>
                  <h3>{category.name}</h3>
                  <span>Explore products →</span>
                </div>

              </Link>

            ))}

          </div>

        )}

      </section>

      {/* DYNAMIC BEST SELLERS SECTION */}
      <section className="market-section market-best-sellers">

        <div className="market-section-heading">

          <div>
            <span className="market-eyebrow">
              CUSTOMER FAVOURITES
            </span>

            <h2>Best Sellers</h2>

            <p>Explore products from our collection.</p>
          </div>

          {/* PRODUCT NAVIGATION BUTTONS */}
          <div className="market-category-controls">

            <button
              type="button"
              className="market-category-arrow"
              onClick={() => scrollProducts(-1)}
              aria-label="Scroll products left"
            >
              &#10094;
            </button>

            <button
              type="button"
              className="market-category-arrow"
              onClick={() => scrollProducts(1)}
              aria-label="Scroll products right"
            >
              &#10095;
            </button>

            <Link to="/products" className="market-view-all">
              Explore All Products →
            </Link>

          </div>

        </div>

        {productLoading ? (

          <p>Loading products...</p>

        ) : productError ? (

          <p>{productError}</p>

        ) : products.length === 0 ? (

          <p>No products available yet.</p>

        ) : (

          <div
            className="market-product-grid"
            ref={productScrollRef}
          >

            {products.slice(0, 8).map((product) => (

              <div
                className="market-product-card"
                key={product._id}
              >

                <div className="market-product-image">

                  {product.stock > 0 ? (

                    <span className="market-product-badge">
                      AVAILABLE
                    </span>

                  ) : (

                    <span className="market-product-badge">
                      OUT OF STOCK
                    </span>

                  )}

                  <img
                    src={
                      product.image ||
                      'https://placehold.co/600x400?text=No+Image'
                    }
                    alt={product.name}
                  />

                </div>

                <div className="market-product-info">

                  <span className="market-product-category">
                    {product.category?.name || 'General'}
                  </span>

                  <h3>{product.name}</h3>

                  <div className="market-product-price">

                    <strong>
                      ₹{Number(product.price).toLocaleString('en-IN')}
                    </strong>

                  </div>

                  <Link
                    to={`/products/${product._id}`}
                    className="market-product-button"
                  >
                    View Product
                  </Link>

                </div>

              </div>

            ))}

          </div>

        )}

      </section>

      {/* SPECIAL OFFERS BANNER */}
      <section className="market-deals-banner">

        <div className="market-deals-content">

          <span className="market-deals-label">
            RAPIDSHOP SPECIAL COLLECTION
          </span>

          <h2>
            More choices.
            <span> Better shopping.</span>
          </h2>

          <p>
            Discover exciting products across your favourite categories.
            Find something new and make every purchase worthwhile.
          </p>

          <Link to="/products" className="market-deals-button">
            Explore All Deals <span>→</span>
          </Link>

        </div>

        <div className="market-deals-image">

          <img
            src="https://images.unsplash.com/photo-1607083206968-13611e3d76db?auto=format&fit=crop&w=1000&q=85"
            alt="Special shopping collection"
          />

          <div className="market-deals-floating">
            <span>YOUR NEXT</span>
            <strong>GREAT FIND</strong>
            <strong>AWAITS.</strong>
          </div>

        </div>

      </section>

      {/* WHY SHOP WITH RAPIDSHOP */}
      <section className="market-section market-benefits">

        <div className="market-benefits-heading">

          <span className="market-eyebrow">
            THE RAPIDSHOP ADVANTAGE
          </span>

          <h2>A better way to shop online.</h2>

          <p>
            Everything you need for a smooth shopping experience.
          </p>

        </div>

        <div className="market-benefits-grid">

          <div className="market-benefit-card">
            <div className="market-benefit-icon">♧</div>
            <h3>Secure Shopping</h3>
            <p>
              Enjoy a safer shopping experience with secure account access.
            </p>
          </div>

          <div className="market-benefit-card">
            <div className="market-benefit-icon">✦</div>
            <h3>Quality Products</h3>
            <p>
              Explore a wide range of products across multiple categories.
            </p>
          </div>

          <div className="market-benefit-card">
            <div className="market-benefit-icon">↗</div>
            <h3>Easy Shopping</h3>
            <p>
              Discover products, manage your cart and place orders with ease.
            </p>
          </div>

          <div className="market-benefit-card">
            <div className="market-benefit-icon">♡</div>
            <h3>Customer Support</h3>
            <p>
              Get assistance whenever you need help with your shopping.
            </p>
          </div>

        </div>

      </section>

      {/* FINAL SHOPPING CTA */}
      <section className="market-final-cta">

        <div className="market-final-cta-content">

          <span>YOUR NEXT GREAT FIND IS HERE</span>

          <h2>
            Ready to discover
            <strong> something amazing?</strong>
          </h2>

          <p>
            Explore our collections and find products that make
            everyday shopping more exciting.
          </p>

          <Link to="/products" className="market-final-cta-button">
            Start Shopping <span>→</span>
          </Link>

        </div>

        <div className="market-final-cta-decoration">

          <div className="market-cta-circle market-cta-circle-one"></div>

          <div className="market-cta-circle market-cta-circle-two"></div>

          <div className="market-cta-symbol">R</div>

        </div>

      </section>

    </div>
  );
}

export default Home;
