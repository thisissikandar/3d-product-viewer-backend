import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import { createServer } from "http";
import requestIp from "request-ip";
import morganMiddleware from "./logger/morgan.logger.js";
import { ApiError } from "./utils/ApiError.js";


const app = express();
const currentDir = path.dirname(fileURLToPath(import.meta.url));
const publicDirectory = path.resolve(currentDir, "../public");

// Render terminates TLS at its proxy and forwards the original protocol.
// Trust that one proxy in production so req.protocol reports HTTPS correctly.
app.set("trust proxy", process.env.NODE_ENV === "production" ? 1 : false);

const httpServer = createServer(app);

// global middlewares
app.use(
  cors({
    origin:
      process.env.CORS_ORIGIN === "*"
        ? "*" // This might give CORS error for some origins due to credentials set to true
        : process.env.CORS_ORIGIN?.split(","),
    credentials: true,
  })
);

app.use(requestIp.mw());

// Rate limiter to avoid misuse of the service and avoid cost spikes
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 5000, // Limit each IP to 500 requests per `window` (here, per 15 minutes)
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  keyGenerator: (req, res) => {
    return ipKeyGenerator(req.clientIp); // IP address from requestIp.mw(), as opposed to req.ip. ipKeyGenerator groups IPv6 addresses by subnet
  },
  handler: (_, __, ___, options) => {
    throw new ApiError(
      options.statusCode || 500,
      `There are too many requests. You are only allowed ${
        options.limit
      } requests per ${options.windowMs / 60000} minutes`
    );
  },
});

// Apply the rate limiting middleware to all requests
app.use(limiter);

app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
// Express 5 leaves `req.body` undefined when no body is parsed; controllers destructure it, so default to `{}` like Express 4
app.use((req, res, next) => {
  req.body ??= {};
  next();
});
// Resolve from this file so model URLs keep working regardless of the process working directory.
app.use(express.static(publicDirectory));
app.use(cookieParser());


app.use(morganMiddleware);
// api routes
import { errorHandler } from "./middlewares/error.middlewares.js";
import healthcheckRouter from "./routes/healthcheck.routes.js";
import viewerRouter from "./routes/viewer.routes.js";


// * healthcheck
app.use("/api/v1/healthcheck", healthcheckRouter);
app.use("/api/v1", viewerRouter);


// common error handling middleware
app.use(errorHandler);

export { httpServer };
