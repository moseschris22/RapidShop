
import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import '../styles/CategoryProducts.css';

const sampleProducts = [
  {
    id: 1,
    name: 'Premium Wireless Headphones',
    category: 'Electronics',
    price: 1999,
    oldPrice: 2999,
    rating: 4.8,
    image: 'photo-1505740420928-5e560c06d30e',
  },
  {
    id: 2,
    name: 'Classic Premium Wrist Watch',
    category: 'Fashion',
    price: 2499,
    oldPrice: 3499,
    rating: 4.6,
    image: 'photo-1523275335684-37898b6baf30',
  },
  {
    id: 3,
    name: 'Everyday Sports Sneakers',
    category: 'Fashion',
    price: 1799,
    oldPrice: 2499,
    rating: 4.7,
    image: 'photo-1542291026-7eec264c27ff',
  },
  {
    id: 4,
    name: 'Modern Over-Ear Headphones',
    category: 'Electronics',
    price: 2199,
    oldPrice: 2899,
    rating: 4.5,
    image: 'photo-1546435770-a3e426bf472b',
  },
  {
    id: 5,
    name: 'Modern Home Decoration',
    category: 'Home & Living',
    price: 1299,
    oldPrice: 1799,
    rating: 4.4,
    image: 'photo-1600210492486-724fe5c67fb0',
  },
  {
    id: 6,
    name: 'Premium Beauty Essentials',
    category: 'Beauty',
    price: 899,
    oldPrice: 1199,
    rating: 4.6,
    image: 'photo-1596462502278-27bfdc403348',
  },
  {
    id: 7,
    name: 'Wireless Music Headset',
    category: 'Electronics',
    price: 1599,
    oldPrice: 2199,
    rating: 4.3,
    image: 'photo-1484704849700-f032a568e944',
  },
  {
    id: 8,
    name: 'Modern Lifestyle Watch',
    category: 'Fashion',
    price: 1899,
    oldPrice: 2599,
    rating: 4.5,
    image: 'photo-1524805444758-089113d48a6d',
  },
];

const categoryDetails = {
  electronics: {
    title: 'Electronics',
    description: 'Discover the latest gadgets and technology.',
  },
  fashion: {
    title: 'Fashion',
    description: 'Explore styles that match your personality.',
  },
  home: {
    title: 'Home & Living',
    description: 'Make your home more comfortable and beautiful.',
    category: 'Home & Living',
  },
  beauty: {
    title: 'Beauty',
    description: 'Explore everyday beauty and personal care essentials.',
  },
};

function CategoryProducts() {
  const { categoryName } = useParams();

  const categoryKey = categoryName?.toLowerCase();

  const category = categoryDetails[categoryKey];

  const filteredProducts = useMemo(() => {
    if (!category) return [];

    const categoryValue = category.category || category.title;

    return sampleProducts.filter(
      (product) => product.category === categoryValue
    );
  }, [category]);

  if (!category) {
    return (
      <div className="category-not-found">
        <h2>Category Not Found</h2>
        <p>Please select a valid shopping category.</p>
        <Link to="/products">Explore All Products</Link>
      </div>
    );
  }

  return (
    <main className="category-page">

      <div className="category-breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to="/products">Products</Link>
        <span>/</span>
        <span>{category.title}</span>
      </div>

      <section className="category-hero">
        <div>
          <span>EXPLORE RAPIDSHOP</span>
          <h1>{category.title}</h1>
          <p>{category.description}</p>
          <strong>
            {filteredProducts.length} Products Available
          </strong>
        </div>
      </section>

      <section className="category-results">

        <div className="category-results-heading">
          <div>
            <span>CURATED FOR YOU</span>
            <h2>Shop {category.title}</h2>
          </div>
          <Link to="/products">View All Products →</Link>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="category-empty">
            <h3>No products available</h3>
            <p>We are adding more products to this category.</p>
          </div>
        ) : (
          <div className="category-product-grid">

            {filteredProducts.map((product) => (

              <article
                className="category-product-card"
                key={product.id}
              >

                <Link
                  to={`/products/${product.id}`}
                  className="category-product-image"
                >
                  <img
                    src={`https://images.unsplash.com/${product.image}?auto=format&fit=crop&w=600&q=85`}
                    alt={product.name}
                  />
                </Link>

                <div className="category-product-info">

                  <span>{product.category}</span>

                  <Link
                    to={`/products/${product.id}`}
                    className="category-product-name"
                  >
                    {product.name}
                  </Link>

                  <div className="category-product-rating">
                    ★ {product.rating}
                  </div>

                  <div className="category-product-price">
                    <strong>
                      ₹{product.price.toLocaleString('en-IN')}
                    </strong>
                    <del>
                      ₹{product.oldPrice.toLocaleString('en-IN')}
                    </del>
                  </div>

                  <Link
                    to={`/products/${product.id}`}
                    className="category-product-button"
                  >
                    View Product
                  </Link>

                </div>

              </article>

            ))}

          </div>
        )}

      </section>

    </main>
  );
}

export default CategoryProducts;
