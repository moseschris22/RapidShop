const payButton = document.getElementById('payButton');
const retryButton = document.getElementById('retryButton');
const result = document.getElementById('result');
const details = document.getElementById('details');
function showDetails(data) {
    if (details) {
        details.textContent = JSON.stringify(data, null, 2);
    }
}
async function readResponse(response) {
    const text = await response.text();

    try {
        return text ? JSON.parse(text) : {};
    } catch {
        throw new Error(
            'Backend returned an invalid response. HTTP Status: ' +
            response.status
        );
    }
}
function validatePaymentOrder(orderData) {
    if (
        !orderData.orderId ||
        !orderData.razorpayOrderId ||
        !Number.isInteger(Number(orderData.amount)) ||
        Number(orderData.amount) < 100 ||
        orderData.currency !== 'INR' ||
        !orderData.key ||
        !orderData.key.startsWith('rzp_test_')
    ) {
        console.error('INVALID PAYMENT ORDER:', orderData);

        throw new Error(
            'Backend returned incomplete or invalid payment details.'
        );
    }
}
async function openRazorpayCheckout(
    orderData,
    token,
    activeButton
) {
    validatePaymentOrder(orderData);

    console.log('PAYMENT ORDER:', orderData);

    result.textContent = 'Opening Razorpay Checkout...';

    let paymentFailed = false;
    let paymentVerificationStarted = false;

    const options = {
        key: orderData.key,
        amount: Number(orderData.amount),
        currency: orderData.currency,
        name: 'RapidShop',
        description: 'RapidShop Online Payment',
        order_id: orderData.razorpayOrderId,

        handler: async function (response) {
            paymentVerificationStarted = true;

            result.textContent =
                'Payment received. Verifying payment...';

            console.log('RAZORPAY RESPONSE:', response);

            try {
                const verification = await fetch(
                    '/api/payments/verify',
                    {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': 'Bearer ' + token
                        },
                        body: JSON.stringify({
                            razorpay_order_id:
                                response.razorpay_order_id,

                            razorpay_payment_id:
                                response.razorpay_payment_id,

                            razorpay_signature:
                                response.razorpay_signature,

                            orderId: orderData.orderId
                        })
                    }
                );

                const verificationData =
                    await readResponse(verification);

                showDetails({
                    stage: 'Payment Verification',
                    httpStatus: verification.status,
                    response: verificationData
                });

                if (verification.ok) {
                    result.textContent =
                        'Payment verified successfully! Order confirmed.';
                } else {
                    result.textContent =
                        verificationData.message ||
                        'Payment verification failed.';
                }

            } catch (error) {
                console.error(error);

                result.textContent =
                    'Verification error: ' + error.message;

            } finally {
                activeButton.disabled = false;
            }
        },
        modal: {
            ondismiss: function () {
                if (
                    !paymentFailed &&
                    !paymentVerificationStarted
                ) {
                    result.textContent =
                        'Payment window closed before completion.';
                }

                activeButton.disabled = false;
            }
        },

        theme: {
            color: '#3399cc'
        }
    };

    const checkout = new Razorpay(options);
    checkout.on('payment.failed', async function (response) {
        paymentFailed = true;

        const errorDetails = response?.error || {};

        const paymentId =
            errorDetails.metadata?.payment_id;

        console.error(
            'RAZORPAY PAYMENT FAILURE:',
            response
        );

        result.textContent =
            errorDetails.description ||
            'Razorpay payment failed.';

        showDetails({
            stage: 'Razorpay Payment Failure',
            error: errorDetails,
            paymentId: paymentId || null,
            orderId: orderData.orderId
        });

        if (
            typeof paymentId !== 'string' ||
            !/^pay_[a-zA-Z0-9_-]+$/.test(paymentId)
        ) {
            result.textContent +=
                '\nPayment failure could not be recorded because no valid payment ID was returned.';

            activeButton.disabled = false;
            return;
        }

        try {
            const failureResponse = await fetch(
                '/api/payments/failure',
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + token
                    },
                    body: JSON.stringify({
                        orderId: orderData.orderId,
                        razorpay_payment_id: paymentId
                    })
                }
            );

            const failureData =
                await readResponse(failureResponse);

            showDetails({
                stage: 'Backend Failure Recording',
                httpStatus: failureResponse.status,
                response: failureData
            });

            if (failureResponse.ok) {
                result.textContent +=
                    '\nPayment failure recorded successfully.';
            } else {
                result.textContent +=
                    '\n' + (failureData.message ||
                    'Backend could not record payment failure.');
            }

        } catch (error) {
            console.error(error);

            result.textContent +=
                '\nCould not record payment failure.';
        }

        activeButton.disabled = false;
    });

    checkout.open();
}
if (payButton) {
    payButton.addEventListener('click', async () => {
        const token =
            document.getElementById('token')?.value.trim();

        if (!token) {
            result.textContent =
                'Please enter your customer JWT token.';
            return;
        }

        if (typeof Razorpay === 'undefined') {
            result.textContent =
                'Razorpay Checkout script failed to load.';
            return;
        }
        const shippingAddress = {
            fullName:
                document.getElementById('fullName')?.value.trim(),

            phone:
                document.getElementById('phone')?.value.trim(),

            addressLine:
                document.getElementById('addressLine')?.value.trim(),

            city:
                document.getElementById('city')?.value.trim(),

            state:
                document.getElementById('state')?.value.trim(),

            postalCode:
                document.getElementById('postalCode')?.value.trim(),

            country:
                document.getElementById('country')?.value.trim()
        };

        if (Object.values(shippingAddress).some(value => !value)) {
            result.textContent =
                'Please fill in all shipping address fields.';
            return;
        }

        if (!/^\d{10}$/.test(shippingAddress.phone)) {
            result.textContent =
                'Enter a valid 10-digit phone number.';
            return;
        }
        const couponCode =
            document.getElementById('couponCode')?.value.trim().toUpperCase();
        const productId =
            document.getElementById('productId')?.value.trim();

        payButton.disabled = true;

        result.textContent =
            'Creating payment order...';

        if (details) {
            details.textContent = '';
        }

        try {
            const requestBody = {
                shippingAddress,

                ...(couponCode ? { couponCode } : {}),

                ...(productId
                    ? { productIds: [productId] }
                    : {})
            };

            console.log(
                'PAYMENT REQUEST:',
                requestBody
            );

            const orderResponse = await fetch(
                '/api/payments/create-order',
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + token
                    },
                    body: JSON.stringify(requestBody)
                }
            );

            const orderData =
                await readResponse(orderResponse);

            if (!orderResponse.ok) {
                throw new Error(
                    orderData.message ||
                    'Failed to create payment order.'
                );
            }

            showDetails({
                stage: 'Coupon / Normal Payment Order',
                couponCode: couponCode || 'No coupon applied',
                response: orderData
            });

            await openRazorpayCheckout(
                orderData,
                token,
                payButton
            );

        } catch (error) {
            console.error(error);

            result.textContent = error.message;

            showDetails({
                stage: 'Payment Process',
                error: error.message
            });

            payButton.disabled = false;
        }
    });
}
if (retryButton) {
    retryButton.addEventListener('click', async () => {
        const token =
            document.getElementById('token')?.value.trim();

        const orderId =
            document.getElementById('retryOrderId')?.value.trim();

        if (!token) {
            result.textContent =
                'Please enter your customer JWT token.';
            return;
        }

        if (!orderId) {
            result.textContent =
                'Please enter the MongoDB Order ID.';
            return;
        }

        if (typeof Razorpay === 'undefined') {
            result.textContent =
                'Razorpay Checkout script failed to load.';
            return;
        }

        retryButton.disabled = true;

        result.textContent =
            'Creating retry payment order...';

        try {
            const retryResponse = await fetch(
                `/api/payments/retry/${encodeURIComponent(orderId)}`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': 'Bearer ' + token
                    }
                }
            );

            const retryData =
                await readResponse(retryResponse);

            if (!retryResponse.ok) {
                throw new Error(
                    retryData.message ||
                    'Failed to create retry payment order.'
                );
            }

            if (retryData.orderId !== orderId) {
                throw new Error(
                    'Backend returned a different MongoDB Order ID.'
                );
            }

            showDetails({
                stage: 'Retry Payment Order',
                response: retryData
            });

            await openRazorpayCheckout(
                retryData,
                token,
                retryButton
            );

        } catch (error) {
            console.error(error);

            result.textContent = error.message;

            retryButton.disabled = false;
        }
    });
}
