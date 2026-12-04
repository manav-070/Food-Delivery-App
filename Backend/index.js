import express from 'express'
import dotenv from 'dotenv'
dotenv.config()
import connectDB from './config/db.js'
import cookieParser from 'cookie-parser';
import authRouter from './routes/auth.router.js';
import cors from 'cors'
import userRouter from './routes/user.router.js';
import shopRouter from './routes/shop.router.js';
import itemRouter from './routes/items.router.js';
import orderRouter from './routes/order.router.js';


const app = express();
const PORT = process.env.PORT || 8000;
const frontendOrigin = process.env.FRONTEND_URL?.replace(/\/+$/, '');
const allowedOrigins = [frontendOrigin].filter(Boolean);

if (process.env.NODE_ENV === 'production' && !frontendOrigin) {
    throw new Error('FRONTEND_URL must be configured in production.');
}

if (process.env.NODE_ENV !== 'production') {
    allowedOrigins.push("http://localhost:5173", "http://localhost:5174");
}

app.use(cors({
    origin: allowedOrigins,
    credentials: true,
}))
app.use(express.json())
app.use(cookieParser())
app.use('/public', express.static('public'))
app.use("/api/auth", authRouter)
app.use("/api/user", userRouter)
app.use("/api/shop", shopRouter)
app.use("/api/item", itemRouter)
app.use("/api/order", orderRouter)

app.listen(PORT, "0.0.0.0", async () => {
    console.log(`server started at ${PORT}`)
    await connectDB();
})