require('dotenv').config({ override: true });
const Razorpay = require('razorpay');
const keyId = process.env.RAZORPAY_KEY_ID?.trim();
const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
console.log('========== CREDENTIAL CHECK ==========');
console.log('Key prefix:', keyId?.substring(0, 9));
console.log('Key length:', keyId?.length);
console.log('Secret loaded:', Boolean(keySecret));
console.log('Secret length:', keySecret?.length);
const razorpay = new Razorpay({
    key_id: keyId,
    key_secret: keySecret
});
async function testRazorpay() {
    try {
        console.log('Testing Razorpay API...');

        const result = await razorpay.orders.create({
            amount: 100,
            currency: 'INR',
            receipt: `test_${Date.now()}`
        });
        console.log('SUCCESS!');
        console.log('Order ID:', result.id);
        console.log('Amount:', result.amount);
    } catch (error) {
        console.log('FAILED!');
        console.log('Status:', error.statusCode);
        console.log('Code:', error.error?.code);
        console.log('Description:', error.error?.description);
        console.log('Reason:', error.error?.reason);
    }
}
testRazorpay();
