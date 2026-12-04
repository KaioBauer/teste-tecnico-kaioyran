import express from "express";
import { z } from "zod";
import { healthRoutes } from "./routes/health.routes";
import { authRoutes } from "./routes/auth.routes";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler";

// Mensagens padrão do Zod em português
z.config(z.locales.pt());

export function createApp() {
  const app = express();

  app.use(express.json({ limit: "5mb" }));

  // Rotas públicas
  app.use(healthRoutes);
  app.use(authRoutes);


  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export const app = createApp();
