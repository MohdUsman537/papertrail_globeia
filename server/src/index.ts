import express from "express";
import cors from "cors";
import prisma from "./config/db.js";
import orderRoutes from "./routes/orderRoutes.js";
import customerRoutes from "./routes/customerRoutes.js";

const app = express();

app.use(cors());
app.use(express.json());


app.use("/api/orders", orderRoutes);
app.use("/api/customer", customerRoutes);


app.get("/", (req, res) => {
  res.send("PaperTrail Backend is running!");
});

app.get("/api/health", async (req, res) => {
  try {
    await prisma.$connect();

    res.json({
      success: true,
      message: "Server and database connected successfully!"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Database connection failed"
    });
  }
});

const PORT = 8000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});