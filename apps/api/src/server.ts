
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({
    message: "Twiggy Genie API is running!",
    status: "success",
  });
});

app.get("/health", (_req, res) => {
  res.json({
    status: "healthy",
    service: "Twiggy Genie Backend",
  });
});

const PORT = Number(process.env.PORT) || 5000;

app.listen(PORT, () => {
  console.log(`Twiggy Genie API running on port ${PORT}`);
});
