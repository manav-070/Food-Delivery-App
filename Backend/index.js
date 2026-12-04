import 'dotenv/config'
import express from 'express'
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
const isProduction = process.env.NODE_ENV === 'production';
const normalizeOrigin = (value) => {
    try {
        const origin = new URL(value.trim().replace(/\/+$/, ''));
        if (origin.protocol !== 'http:' && origin.protocol !== 'https:') return null;
        return origin.origin;
    } catch {
        return null;
    }
};
const frontendOrigins = (process.env.FRONTEND_URL || '')
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);
const allowedOrigins = new Set(frontendOrigins);

if (isProduction && frontendOrigins.length === 0) {
    console.warn('FRONTEND_URL is missing or invalid; browser origins will be rejected until it is configured.');
}

if (!isProduction) {
    allowedOrigins.add('http://localhost:5173');
    allowedOrigins.add('http://localhost:5174');
}

app.use(cors({
    origin: (origin, callback) => {
        if (!origin) return callback(null, false);
        const normalizedOrigin = normalizeOrigin(origin);
        return callback(null, Boolean(normalizedOrigin && allowedOrigins.has(normalizedOrigin)));
    },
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

const startServer = async () => {
    if (!process.env.JWT_SECRET) {
        throw new Error('JWT_SECRET is not configured.')
    }

    await connectDB();
    app.listen(PORT, "0.0.0.0", () => {
        console.log(`server started at ${PORT}`)
    })
}

startServer().catch((error) => {
    const message = String(error?.message || 'Unknown startup error')
        .replace(/mongodb(?:\+srv)?:\/\/\S+/gi, '[MongoDB URI]')
    console.error('Backend startup failed:', message)
    process.exit(1)
})