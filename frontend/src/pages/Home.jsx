import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { API_BASE_URL } from '../services/api';
import '../styles/Home.css';
function Home() {
  const [categories, setCategories] = useState([]);
  const [categoryLoading, setCategoryLoading] = useState(true);
  const [categoryError, setCategoryError] = useState('');
  const [products, setProducts] = useState([]);
  const [productLoading, setProductLoading] = useState(true);
  const [productError, setProductError] = useState('');
  const categoryScrollRef = useRef(null);
  const productScrollRef = useRef(null);
  const [activeHero, setActiveHero] = useState(0);
  const heroSlides = [
    {
      tag: 'THE BIG SHOPPING EXPERIENCE',
      title: 'Everything you love.',
      highlight: 'All in one place.',
      description:
        "Discover amazing products, exciting offers and everyday essentials at prices you'll love.",
      primary: 'Shop Now',
      secondary: 'Explore Products',
      offerLabel: 'EXCITING DEALS',
      offerTop: 'Shop More.',
      offerBottom: 'Save More.',
      image:
        'https://images.unsplash.com/photo-1607082349566-187342175e2f?auto=format&fit=crop&w=1000&q=85',
      imageAlt: 'Shopping bags and online shopping offers',
      link: '/products'
    },
    {
      tag: 'UPGRADE YOUR EVERYDAY',
      title: 'Technology that',
      highlight: 'moves with you.',
      description:
        'Discover smart gadgets, useful electronics and everyday tech essentials in one place.',
      primary: 'Shop Electronics',
      secondary: 'View Collection',
      offerLabel: 'SMART CHOICES',
      offerTop: 'Latest Tech.',
      offerBottom: 'Great Value.',
      image:
        'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=1000&q=85',
      imageAlt: 'Modern electronics and gadgets',
      link: '/products?category=Electronics'
    },
    {
      tag: 'FIND YOUR EVERYDAY STYLE',
      title: 'Fresh looks.',
      highlight: 'Feel-good prices.',
      description:
        'Explore fashion, accessories and new favourites made to fit your personal style.',
      primary: 'Shop Fashion',
      secondary: 'Discover Styles',
      offerLabel: 'STYLE REFRESH',
      offerTop: 'New Season.',
      offerBottom: 'New You.',
      image:
        'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1000&q=85',
      imageAlt: 'Fashion shopping and clothing collection',
      link: '/products?category=Fashion'
    },
    {
      tag: 'LITTLE THINGS. BIG DIFFERENCE.',
      title: 'Make life',
      highlight: 'a little easier.',
      description:
        'Find practical home essentials and thoughtful everyday picks for every corner of life.',
      primary: 'Shop Essentials',
      secondary: 'Browse Products',
      offerLabel: 'EVERYDAY FINDS',
      offerTop: 'Useful Picks.',
      offerBottom: 'Lovely Prices.',
      image:
        'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1000&q=85',
      imageAlt: 'Beautiful home and living essentials',
      link: '/products?category=Home%20%26%20Living'
    }
  ];
  const nextHero = () => {
    setActiveHero((current) => (current + 1) % heroSlides.length);
  };
  const previousHero = () => {
    setActiveHero(
      (current) => (current - 1 + heroSlides.length) % heroSlides.length
    );
  };
  useEffect(() => {
    const heroTimer = setInterval(() => {
      setActiveHero((current) => (current + 1) % heroSlides.length);
    }, 5000);

    return () => clearInterval(heroTimer);
  }, [heroSlides.length]);
  const scrollCategories = (direction) => {
    if (categoryScrollRef.current) {
      categoryScrollRef.current.scrollBy({
        left: direction * 300,
        behavior: 'smooth'
      });
    }
  };
  const scrollProducts = (direction) => {
    if (productScrollRef.current) {
      productScrollRef.current.scrollBy({
        left: direction * 350,
        behavior: 'smooth'
      });
    }
  };
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/categories`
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
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/products`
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
      <section
        className={`market-hero market-hero-slide-${activeHero}`}
        aria-roledescription="carousel"
        aria-label="Featured shopping offers"
      >

        <div
          className="market-hero-content"
          key={`hero-content-${activeHero}`}
        >

          <span className="market-hero-tag">
            {heroSlides[activeHero].tag}
          </span>

          <h1>
            {heroSlides[activeHero].title}
            <span> {heroSlides[activeHero].highlight}</span>
          </h1>

          <p>{heroSlides[activeHero].description}</p>

          <div className="market-hero-buttons">

            <Link
              to={heroSlides[activeHero].link}
              className="market-primary-btn"
            >
              {heroSlides[activeHero].primary}
              <span>→</span>
            </Link>

            <Link
              to="/products"
              className="market-outline-btn"
            >
              {heroSlides[activeHero].secondary}
            </Link>

          </div>

          <div className="market-hero-points">
            <span>✓ Great deals</span>
            <span>✓ Easy shopping</span>
            <span>✓ Secure checkout</span>
          </div>

        </div>

        <div
          className="market-hero-image"
          key={`hero-image-${activeHero}`}
        >

          <img
            src={heroSlides[activeHero].image}
            alt={heroSlides[activeHero].imageAlt}
          />

          <div className="market-offer-card">
            <small>
              {heroSlides[activeHero].offerLabel}
            </small>

            <strong>
              {heroSlides[activeHero].offerTop}
            </strong>

            <strong>
              {heroSlides[activeHero].offerBottom}
            </strong>
          </div>

        </div>
        <button
          type="button"
          className="market-hero-arrow market-hero-arrow-left"
          onClick={previousHero}
          aria-label="Show previous banner"
        >
          &#10094;
        </button>

        <button
          type="button"
          className="market-hero-arrow market-hero-arrow-right"
          onClick={nextHero}
          aria-label="Show next banner"
        >
          &#10095;
        </button>

        <div
          className="market-hero-dots"
          aria-label="Choose banner"
        >
          {heroSlides.map((slide, index) => (
            <button
              type="button"
              key={slide.tag}
              className={`market-hero-dot ${
                activeHero === index ? 'active' : ''
              }`}
              onClick={() => setActiveHero(index)}
              aria-label={`Show banner ${index + 1}`}
              aria-current={
                activeHero === index ? 'true' : undefined
              }
            />
          ))}
        </div>

      </section>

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

      <section className="market-section">

        <div className="market-section-heading">

          <div>
            <span className="market-eyebrow">
              EXPLORE OUR COLLECTION
            </span>

            <h2>Shop by Category</h2>

            <p>Find what you need, all in one place.</p>
          </div>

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

            <Link
              to="/products"
              className="market-view-all"
            >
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
                to={`/products?category=${encodeURIComponent(
                  category.name
                )}`}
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

      <section className="market-section market-best-sellers">

        <div className="market-section-heading">

          <div>
            <span className="market-eyebrow">
              CUSTOMER FAVOURITES
            </span>

            <h2>Best Sellers</h2>

            <p>Explore products from our collection.</p>
          </div>

          <Link
            to="/products"
            className="market-view-all"
          >
            Explore All Products →
          </Link>

        </div>

        {productLoading ? (

          <p>Loading products...</p>

        ) : productError ? (

          <p>{productError}</p>

        ) : products.length === 0 ? (

          <p>No products available yet.</p>

        ) : (

          <div className="market-product-slider">

            <button
              type="button"
              className="market-product-slide-arrow market-product-slide-left"
              onClick={() => scrollProducts(-1)}
              aria-label="Scroll products left"
            >
              &#10094;
            </button>

            <div
              className="market-product-grid"
              ref={productScrollRef}
            >

              {products.slice(0, 8).map((product) => (

                <Link
                  to={`/products/${product._id}`}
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

                  </div>

                </Link>

              ))}

            </div>

            <button
              type="button"
              className="market-product-slide-arrow market-product-slide-right"
              onClick={() => scrollProducts(1)}
              aria-label="Scroll products right"
            >
              &#10095;
            </button>

          </div>

        )}

      </section>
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

          <Link
            to="/products"
            className="market-deals-button"
          >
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

          <Link
            to="/products"
            className="market-final-cta-button"
          >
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
