import express from 'express';
import { 
    createOrder, 
    getMyOrders, 
    getShopOrders, 
    updateOrderStatus, 
    deleteOrder,
    getAvailableDeliveries,
    getMyDeliveries,
    acceptDelivery,
    releaseDelivery,
    completeDelivery,
    updateRiderLocation,
    rateOrder,
    getTodayEarnings,
    verifyPayment
} from '../controllers/order.controller.js';
import { isAuth } from '../middlewares/isAuth.js';

const orderRouter = express.Router();

orderRouter.post("/create", isAuth, createOrder);
orderRouter.get("/get-my", isAuth, getMyOrders);
orderRouter.get("/get-shop", isAuth, getShopOrders);
orderRouter.put("/update-status/:orderId", isAuth, updateOrderStatus);
orderRouter.delete("/delete/:orderId", isAuth, deleteOrder);
orderRouter.put("/rate/:orderId", isAuth, rateOrder);
orderRouter.get("/today-earnings", isAuth, getTodayEarnings);
orderRouter.post("/verify-payment/:orderId", isAuth, verifyPayment);

// Delivery boy routes
orderRouter.get("/available-deliveries", isAuth, getAvailableDeliveries);
orderRouter.get("/my-deliveries", isAuth, getMyDeliveries);
orderRouter.put("/accept-delivery/:orderId", isAuth, acceptDelivery);
orderRouter.put("/release-delivery/:orderId", isAuth, releaseDelivery);
orderRouter.put("/complete-delivery/:orderId", isAuth, completeDelivery);
orderRouter.put("/update-rider-location/:orderId", isAuth, updateRiderLocation);

export default orderRouter;
