import { Link, useLocation } from 'react-router-dom';
function OrderConfirmation() {
  const location = useLocation();
  const order = location.state?.order;
  const paymentMethod =
    location.state?.paymentMethod || 'CASH_ON_DELIVERY';
  const formatPrice = (price) =>
    `₹${Number(price || 0).toLocaleString('en-IN')}`;
  const orderId = order?._id || order?.orderId;
  return (
    <div
      style={{
        minHeight: '80vh',
        padding: '60px 20px',
        background: '#F8EDEF',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '600px',
          padding: '40px 25px',
          background: '#FFFFFF',
          borderRadius: '16px',
          textAlign: 'center',
          boxShadow: '0 5px 25px rgba(0,0,0,0.08)',
        }}
      >
        <div
          style={{
            fontSize: '55px',
            color: '#16803C',
            marginBottom: '15px',
          }}
        >
          ✓
        </div>

        <span style={{ color: '#8A2541', fontWeight: 'bold' }}>
          RAPIDSHOP ORDER CONFIRMATION
        </span>

        <h1 style={{ color: '#351A25', margin: '15px 0' }}>
          Order Placed Successfully!
        </h1>

        <p style={{ color: '#666', lineHeight: '1.6' }}>
          Thank you for shopping with RapidShop.
          Your order has been received successfully.
        </p>

        {order && (
          <div
            style={{
              margin: '25px 0',
              padding: '20px',
              background: '#F8F5F6',
              borderRadius: '10px',
              textAlign: 'left',
              lineHeight: '2',
            }}
          >
            <p>
              <strong>Order ID:</strong>{' '}
              {orderId || 'Confirmed'}
            </p>

            <p>
              <strong>Payment Method:</strong>{' '}
              {paymentMethod === 'ONLINE'
                ? 'Online Payment'
                : 'Cash on Delivery'}
            </p>

            <p>
              <strong>Payment Status:</strong>{' '}
              {order.paymentStatus ||
                (paymentMethod === 'ONLINE' ? 'PAID' : 'PENDING')}
            </p>

            <p>
              <strong>Order Status:</strong>{' '}
              {order.orderStatus || 'PLACED'}
            </p>

            <p>
              <strong>Total Amount:</strong>{' '}
              {formatPrice(order.totalAmount)}
            </p>

            {order.couponCode && (
              <p>
                <strong>Coupon Applied:</strong>{' '}
                {order.couponCode}
              </p>
            )}
          </div>
        )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '12px',
            flexWrap: 'wrap',
            marginTop: '20px',
          }}
        >
          {orderId && (
            <Link
              to="/orders"
              style={{
                display: 'inline-block',
                padding: '13px 25px',
                background: '#8A2541',
                color: '#FFFFFF',
                borderRadius: '7px',
                textDecoration: 'none',
                fontWeight: 'bold',
              }}
            >
              View My Orders
            </Link>
          )}

          <Link
            to="/"
            style={{
              display: 'inline-block',
              padding: '13px 25px',
              background: '#650D25',
              color: '#FFFFFF',
              borderRadius: '7px',
              textDecoration: 'none',
              fontWeight: 'bold',
            }}
          >
            Continue Shopping →
          </Link>
        </div>
      </div>
    </div>
  );
}
export default OrderConfirmation;
