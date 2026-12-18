import 'dotenv/config';
import prisma from './config/db.js';
import express from 'express';
import cors from 'cors';
import session from 'express-session';
import animalRoutes from './routes/animalRoutes.js';
import spotRoutes from './routes/spotRoutes.js';
import authRoutes from './routes/authRoutes.js';
import collectionRoutes from "./routes/collectionRoutes.js";
import { requestContextMiddleware } from './requestContext.js';

const app = express();
const PORT = process.env.PORT || 5000;

// 1. จำเป็นสำหรับ Render (Reverse Proxy) เพื่อให้ระบบ Cookie/Session ทำงานบน HTTPS ได้
app.set('trust proxy', 1);

const sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret) {
    throw new Error('SESSION_SECRET is required');
}

// 2. อนุญาตทั้ง localhost (ตอนรันในเครื่อง) และโดเมนจริงบน Vercel
const allowedOrigins = [
  "http://localhost:3000",
  "https://animal-spotting-collection.vercel.app",
  process.env.FRONTEND_URL, // เผื่อตั้งไว้ใน Render Env
].filter(Boolean) as string[];

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true, // สำคัญมาก เพราะมีเรียก /api/auth/me ด้วย
  }),
);

app.use(requestContextMiddleware);
app.use(express.json());

// 3. ปรับตั้งค่า Cookie ให้ส่งข้ามโดเมน (Vercel <-> Render) ได้
const isProduction = process.env.NODE_ENV === 'production';

app.use(
    session({
        name: 'animal-spotting.sid',
        secret: sessionSecret,
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            secure: isProduction,
            sameSite: isProduction ? 'none' : 'lax', // ข้ามโดเมนต้องใช้ 'none'
            maxAge: 1000 * 60 * 60 * 24,
        },
    }),
);

app.use('/api/animals', animalRoutes);
app.use('/api/spots', spotRoutes);
app.use('/api/auth', authRoutes);
app.use("/api/collection", collectionRoutes);

app.get('/', (req, res) => {
    res.send('Animal Spotting API is running! 🦁🐯');
});

const startServer = async () => {
    try {
        await prisma.$connect();
        console.log('Succesfully connected to server');

        app.listen(PORT, () => {
            console.log(`Server running at PORT: ${PORT}`);
        });
    } catch (error) {
        console.error('Error cannot connected to server', error);
    }
};

startServer();