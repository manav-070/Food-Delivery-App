import mongoose from 'mongoose';
import Order from '../models/order.model.js';
import Shop from '../models/shop.model.js';
import Item from '../models/item.model.js';
import dotenv from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: resolve(dirname(fileURLToPath(import.meta.url)), '../.env') });

async function checkOrders() {
    try {
        if (!process.env.MONGODB_URL) {
            throw new Error('MONGODB_URL is missing. Configure Backend/.env before running this script.');
        }

        console.log("Connecting to database...");
        await mongoose.connect(process.env.MONGODB_URL);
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
        process.exitCode = 1;
    } finally {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
            console.log("Disconnected from database.");
        }
    }
}

checkOrders();
