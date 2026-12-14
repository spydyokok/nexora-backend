import express from "express";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import authRoutes from "./routes/auth.routes.js";
import session from "express-session";
import MongoStore from "connect-mongo";

dotenv.config();

console.log("Current folder:", process.cwd());
console.log("Secret loaded:", Boolean(process.env.SESSION_SECRET));

if (!process.env.SESSION_SECRET) {
    throw new Error("SESSION_SECRET missing");
}

const app = express();

app.use(express.json());


// Its a middleware
app.use(
    session({
        name: "nexora.sid",
        secret: process.env.SESSION_SECRET,

        resave: false,
        saveUninitialized: false,
        store: MongoStore.create({
            mongoUrl: process.env.MONGODB_URI,
            collectionName: "sessions",
        }),

        cookie: {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 8 * 60 * 60 * 1000,
        },
    })
);


app.use("/api/auth", authRoutes);

app.get("/api/health", (req, res) => {
    res.json({ message: "Nexora backend is running" });
});

const PORT = process.env.PORT || 5000;

async function startServer() {
    try {
        await connectDB();

        app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });
    } catch (error) {
        if (error.message === "MONGODB_URI_MISSING") {
            console.error("MONGODB_URI missing in .env.");
        } else {
            console.error(
                "MongoDB connection failed:",
                error.name,
                error.code ?? ""
            );
        }

        process.exit(1);
    }
}

startServer();