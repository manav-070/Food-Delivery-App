import mongoose from 'mongoose';
import Order from '../models/order.model.js';
import Shop from '../models/shop.model.js';
import Item from '../models/item.model.js';
import dotenv from 'dotenv';
dotenv.config();

const MONGODB_URL = process.env.MONGODB_URL || "mongodb+srv://manavdungrani7_db_user:manav123@cluster0.qvpyo5o.mongodb.net/foodDB";

async function checkOrders() {
    try {
        console.log("Connecting to database...");
        await mongoose.connect(MONGODB_URL);
        console.log("Connected successfully!");

        console.log("Fetching last 5 orders...");
        const orders = await Order.find()
            .populate('shop')
            .populate('items.shop')
            .sort({ createdAt: -1 })
            .limit(5);

        if (orders.length === 0) {
            console.log("No orders found in database!");
        } else {
            orders.forEach((order, idx) => {
                console.log(`\n--- Order ${idx + 1} ---`);
                console.log(`ID: ${order._id}`);
                console.log(`User: ${order.user}`);
                console.log(`Shop: ${order.shop?.name} (${order.shop?._id})`);
                console.log(`Status: ${order.status}`);
                console.log(`Payment: ${order.paymentMethod} (${order.paymentStatus})`);
                console.log(`Total: ${order.totalAmount}`);
                console.log("Items:");
                order.items.forEach((item, itemIdx) => {
                    console.log(`  [Item ${itemIdx + 1}] name: "${item.name}", price: ${item.price}, qty: ${item.quantity}, image: "${item.image}", shop: "${item.shop?.name || item.shop}"`);
                });
            });
        }
    } catch (err) {
        console.error("Error checking database:", err);
    } finally {
        await mongoose.disconnect();
        console.log("Disconnected from database.");
    }
}

checkOrders();
