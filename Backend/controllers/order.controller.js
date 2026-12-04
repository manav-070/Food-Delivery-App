import Order from '../models/order.model.js';
import Shop from '../models/shop.model.js';
import { getRazorpayConfig } from '../config/razorpay.js';
import crypto from 'crypto';

export const createOrder = async (req, res) => {
    try {
        const { items, address, city, state, paymentMethod, totalAmount } = req.body;

        if (!items || items.length === 0) {
            return res.status(400).json({ message: "No items in cart." });
        }

        // Get the shop ID from the first item
        const firstItem = items[0];
        const shopId = firstItem.shop?._id || firstItem.shop;

        if (!shopId) {
            return res.status(400).json({ message: "Shop details are missing from cart items." });
        }

        const formattedItems = items.map(item => ({
            item: item.id || item.item,
            name: item.name,
            quantity: item.quantity,
            price: item.price,
            image: item.image?.secure_url || item.image || '',
            shop: item.shop?._id || item.shop
        }));

        let razorpayOrderDetails = null;

        if (paymentMethod === 'Online') {
            const razorpayConfig = getRazorpayConfig();
            if (!razorpayConfig) {
                return res.status(503).json({ message: "Online payments are not configured." });
            }

            try {
                const razorpayOrder = await razorpayConfig.client.orders.create({
                    amount: Math.round(totalAmount * 100), // in paise
                    currency: "INR",
                    receipt: `receipt_order_${Date.now()}`
                });
                razorpayOrderDetails = {
                    id: razorpayOrder.id,
                    amount: razorpayOrder.amount,
                    key: razorpayConfig.keyId
                };
            } catch (rzpErr) {
                return res.status(500).json({ message: `Razorpay order creation error: ${rzpErr.message}` });
            }
        }

        const deliveryOtp = Math.floor(1000 + Math.random() * 9000).toString();

        const newOrder = await Order.create({
            user: req.userId,
            shop: shopId,
            items: formattedItems,
            totalAmount,
            address,
            city,
            state,
            paymentMethod,
            paymentStatus: 'Pending',
            status: 'Pending',
            deliveryOtp,
            razorpayOrderId: razorpayOrderDetails ? razorpayOrderDetails.id : undefined
        });

        const populatedOrder = await newOrder.populate("user shop");

        if (paymentMethod === 'Online') {
            return res.status(201).json({
                ...populatedOrder.toObject(),
                razorpayOrder: razorpayOrderDetails
            });
        }

        return res.status(201).json(populatedOrder);
    } catch (error) {
        return res.status(500).json({ message: `Create order error: ${error.message}` });
    }
};

export const getMyOrders = async (req, res) => {
    try {
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
        const orders = await Order.find({
            user: req.userId,
            $or: [
                { status: { $ne: "Delivered" } },
                {
                    status: "Delivered",
                    $or: [
                        { deliveredAt: { $gt: fiveMinutesAgo } },
                        { deliveredAt: { $exists: false }, updatedAt: { $gt: fiveMinutesAgo } }
                    ]
                }
            ]
        })
            .populate("shop")
            .populate("items.shop")
            .populate("deliveryBoy")
            .sort({ createdAt: -1 });

        return res.status(200).json(orders);
    } catch (error) {
        return res.status(500).json({ message: `Get orders error: ${error.message}` });
    }
};

export const getShopOrders = async (req, res) => {
    try {
        const shop = await Shop.findOne({ owner: req.userId });
        if (!shop) {
            return res.status(404).json({ message: "Shop not found." });
        }

        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
        const orders = await Order.find({
            shop: shop._id,
            $or: [
                { status: { $ne: "Delivered" } },
                {
                    status: "Delivered",
                    $or: [
                        { deliveredAt: { $gt: fiveMinutesAgo } },
                        { deliveredAt: { $exists: false }, updatedAt: { $gt: fiveMinutesAgo } }
                    ]
                }
            ]
        })
            .populate("user")
            .populate("deliveryBoy")
            .sort({ createdAt: -1 });

        return res.status(200).json(orders);
    } catch (error) {
        return res.status(500).json({ message: `Get shop orders error: ${error.message}` });
    }
};

export const updateOrderStatus = async (req, res) => {
    try {
        const { orderId } = req.params;
        const { status } = req.body;

        const validStatuses = ["Pending", "Confirmed", "Preparing", "Out for Delivery", "Delivered", "Cancelled"];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ message: "Invalid status value." });
        }

        const order = await Order.findById(orderId);
        if (!order) {
            return res.status(404).json({ message: "Order not found." });
        }

        // Shop owners cannot mark orders as Delivered
        const shop = await Shop.findOne({ owner: req.userId });
        if (shop && status === 'Delivered') {
            return res.status(403).json({ message: "Shop owners cannot mark orders as Delivered." });
        }

        // Define status ranks for transition validation
        const statusRanks = {
            "Pending": 0,
            "Confirmed": 0,
            "Preparing": 1,
            "Out for Delivery": 2,
            "Delivered": 3,
            "Cancelled": 4
        };

        const currentRank = statusRanks[order.status] ?? 0;
        const newRank = statusRanks[status] ?? 0;

        // Prevent reverting status to a previous stage
        if (newRank < currentRank) {
            return res.status(400).json({ message: `Cannot revert order status from ${order.status} to ${status}.` });
        }

        // Prevent cancelling once order has started preparing
        if (status === 'Cancelled' && currentRank >= 1) {
            return res.status(400).json({ message: "Cannot cancel order once preparation has started." });
        }

        // Prevent modifying finished orders
        if (order.status === 'Delivered' || order.status === 'Cancelled') {
            return res.status(400).json({ message: `Order is already ${order.status} and cannot be modified.` });
        }

        if (status === 'Delivered' && order.status !== 'Delivered') {
            order.deliveredAt = new Date();
        }

        order.status = status;
        await order.save();

        const populatedOrder = await order.populate("user shop deliveryBoy");
        return res.status(200).json(populatedOrder);
    } catch (error) {
        return res.status(500).json({ message: `Update order error: ${error.message}` });
    }
};

export const deleteOrder = async (req, res) => {
    try {
        const { orderId } = req.params;
        const order = await Order.findById(orderId);

        if (!order) {
            return res.status(404).json({ message: "Order not found." });
        }

        // Only allow deleting/cancelling orders that are still pending
        if (order.status !== 'Pending' && order.status !== 'Confirmed') {
            return res.status(400).json({ message: "Cannot cancel/delete order once it is being prepared or delivered." });
        }

        await Order.findByIdAndDelete(orderId);
        return res.status(200).json({ message: "Order deleted successfully." });
    } catch (error) {
        return res.status(500).json({ message: `Delete order error: ${error.message}` });
    }
};

export const getAvailableDeliveries = async (req, res) => {
    try {
        // Find orders that are Out for Delivery and have no assigned delivery boy
        const orders = await Order.find({
            status: "Out for Delivery",
            deliveryBoy: { $exists: false }
        })
        .populate("user shop")
        .populate("items.shop")
        .sort({ updatedAt: -1 });

        return res.status(200).json(orders);
    } catch (error) {
        return res.status(500).json({ message: `Get available deliveries error: ${error.message}` });
    }
};

export const getMyDeliveries = async (req, res) => {
    try {
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
        // Find orders assigned to this delivery boy, and filter delivered orders > 5 mins
        const orders = await Order.find({
            deliveryBoy: req.userId,
            $or: [
                { status: { $ne: "Delivered" } },
                {
                    status: "Delivered",
                    $or: [
                        { deliveredAt: { $gt: fiveMinutesAgo } },
                        { deliveredAt: { $exists: false }, updatedAt: { $gt: fiveMinutesAgo } }
                    ]
                }
            ]
        })
        .populate("user shop")
        .populate("items.shop")
        .sort({ updatedAt: -1 });

        return res.status(200).json(orders);
    } catch (error) {
        return res.status(500).json({ message: `Get my deliveries error: ${error.message}` });
    }
};

export const acceptDelivery = async (req, res) => {
    try {
        const { orderId } = req.params;
        const order = await Order.findById(orderId);

        if (!order) {
            return res.status(404).json({ message: "Order not found." });
        }

        if (order.status !== 'Out for Delivery') {
            return res.status(400).json({ message: "Order is not ready for delivery." });
        }

        if (order.deliveryBoy) {
            return res.status(400).json({ message: "Order has already been accepted by another delivery partner." });
        }

        order.deliveryBoy = req.userId;
        await order.save();

        const populatedOrder = await order.populate("user shop items.shop");
        return res.status(200).json(populatedOrder);
    } catch (error) {
        return res.status(500).json({ message: `Accept delivery error: ${error.message}` });
    }
};

export const releaseDelivery = async (req, res) => {
    try {
        return res.status(400).json({ message: "Accepted deliveries cannot be cancelled or released." });
    } catch (error) {
        return res.status(500).json({ message: `Release delivery error: ${error.message}` });
    }
};

export const completeDelivery = async (req, res) => {
    try {
        const { orderId } = req.params;
        const { otp } = req.body;
        const order = await Order.findById(orderId);

        if (!order) {
            return res.status(404).json({ message: "Order not found." });
        }

        if (String(order.deliveryBoy) !== req.userId) {
            return res.status(403).json({ message: "You are not assigned to this delivery." });
        }

        if (order.status === 'Delivered') {
            return res.status(400).json({ message: "Order has already been delivered." });
        }

        if (!otp) {
            return res.status(400).json({ message: "Delivery OTP is required." });
        }

        if (order.deliveryOtp !== String(otp).trim()) {
            return res.status(400).json({ message: "Invalid delivery OTP. Please verify with the customer." });
        }

        order.status = 'Delivered';
        order.deliveredAt = new Date();
        await order.save();

        const populatedOrder = await order.populate("user shop items.shop");
        return res.status(200).json(populatedOrder);
    } catch (error) {
        return res.status(500).json({ message: `Complete delivery error: ${error.message}` });
    }
};

export const updateRiderLocation = async (req, res) => {
    try {
        const { orderId } = req.params;
        const { lat, lng } = req.body;

        const order = await Order.findById(orderId);
        if (!order) {
            return res.status(404).json({ message: "Order not found." });
        }

        if (String(order.deliveryBoy) !== req.userId) {
            return res.status(403).json({ message: "You are not assigned to this delivery." });
        }

        order.deliveryBoyLat = lat;
        order.deliveryBoyLng = lng;
        await order.save();

        return res.status(200).json({ message: "Location updated successfully." });
    } catch (error) {
        return res.status(500).json({ message: `Update location error: ${error.message}` });
    }
};

export const rateOrder = async (req, res) => {
    try {
        const { orderId } = req.params;
        const { rating, review } = req.body;

        if (!rating || rating < 1 || rating > 5) {
            return res.status(400).json({ message: "Invalid rating value. Must be between 1 and 5." });
        }

        const order = await Order.findById(orderId);
        if (!order) {
            return res.status(404).json({ message: "Order not found." });
        }

        if (String(order.user) !== req.userId) {
            return res.status(403).json({ message: "You can only rate your own orders." });
        }

        if (order.status !== 'Delivered') {
            return res.status(400).json({ message: "You can only rate delivered orders." });
        }

        order.rating = rating;
        order.review = review;
        await order.save();

        return res.status(200).json({ message: "Rating submitted successfully.", order });
    } catch (error) {
        return res.status(500).json({ message: `Rate order error: ${error.message}` });
    }
};

const getStableDistance = (orderId) => {
    let hash = 0;
    const idStr = String(orderId);
    for (let i = 0; i < idStr.length; i++) {
        hash = idStr.charCodeAt(i) + ((hash << 5) - hash);
    }
    const min = 2.5;
    const max = 15.0;
    const distance = min + (Math.abs(hash) % 100) / 100 * (max - min);
    return parseFloat(distance.toFixed(1));
};

export const getTodayEarnings = async (req, res) => {
    try {
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);

        const orders = await Order.find({
            deliveryBoy: req.userId,
            status: "Delivered",
            deliveredAt: { $gte: todayStart }
        });

        let totalEarnings = 0;
        orders.forEach((order) => {
            const distance = getStableDistance(order._id);
            const payout = parseFloat((distance * 10).toFixed(0));
            totalEarnings += payout;
        });

        return res.status(200).json({
            todayEarnings: parseFloat(totalEarnings.toFixed(0)),
            completedToday: orders.length
        });
    } catch (error) {
        return res.status(500).json({ message: `Get today earnings error: ${error.message}` });
    }
};

export const verifyPayment = async (req, res) => {
    try {
        const razorpayConfig = getRazorpayConfig();
        if (!razorpayConfig) {
            return res.status(503).json({ message: "Online payments are not configured." });
        }

        const { orderId } = req.params;
        const { razorpay_payment_id, razorpay_order_id, razorpay_signature } = req.body;

        const body = razorpay_order_id + "|" + razorpay_payment_id;
        const expectedSignature = crypto
            .createHmac("sha256", razorpayConfig.keySecret)
            .update(body.toString())
            .digest("hex");

        if (expectedSignature === razorpay_signature) {
            const order = await Order.findById(orderId);
            if (!order) {
                return res.status(404).json({ message: "Order not found." });
            }

            order.paymentStatus = 'Completed';
            order.razorpayPaymentId = razorpay_payment_id;
            order.razorpaySignature = razorpay_signature;
            await order.save();

            return res.status(200).json({ message: "Payment verified successfully.", order });
        } else {
            return res.status(400).json({ message: "Invalid signature. Payment verification failed." });
        }
    } catch (error) {
        return res.status(500).json({ message: `Payment verification error: ${error.message}` });
    }
};
