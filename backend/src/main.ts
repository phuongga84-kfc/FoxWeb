import dotenv from "dotenv";
import { resolve } from "node:path";
import mongoose from "mongoose";
import { createApp } from "./app";

async function start() {
  const envFile = process.argv.includes("--dev") ? ".env.dev" : ".env";
  dotenv.config({ path: resolve(__dirname, "../..", envFile) });
  const {
    MONGODB_URI,
    MONGODB_DATABASE,
    MONGODB_USERNAME,
    MONGODB_PASSWORD,
    JWT_SECRET,
  } = process.env;
  if (!MONGODB_URI || !JWT_SECRET)
    throw new Error(`Hãy cấu hình MONGODB_URI và JWT_SECRET trong ${envFile}.`);
  await mongoose.connect(MONGODB_URI, {
    dbName: MONGODB_DATABASE || "foxlabs",
    ...(MONGODB_USERNAME && {
      auth: { username: MONGODB_USERNAME, password: MONGODB_PASSWORD || "" },
      authSource: "admin",
    }),
  });
  const port = Number(process.env.PORT) || 3000;
  const mailReady = Boolean(
    process.env.SMTP_URL?.trim() && process.env.MAIL_FROM?.trim(),
  );
  const server = createApp().listen(port, () => {
    console.log(`FoxLabs API · http://localhost:${port}/api`);
    console.log(
      mailReady
        ? `Email: đã nạp cấu hình từ ${envFile} hoặc môi trường.`
        : `Email: thiếu SMTP_URL hoặc MAIL_FROM. Kiểm tra ${envFile}.`,
    );
  });
  const stop = () =>
    server.close(() => {
      void mongoose.disconnect();
    });
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
}
start().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
