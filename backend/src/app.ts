import express from "express";
import { z } from "zod";
import { healthRoutes } from "./routes/health.routes";
import { authRoutes } from "./routes/auth.routes";
import { accountsRoutes } from "./routes/accounts.routes";
import { categoriesRoutes } from "./routes/categories.routes";
import { transactionsRoutes } from "./routes/transactions.routes";
import { transfersRoutes } from "./routes/transfers.routes";
import { budgetsRoutes } from "./routes/budgets.routes";
import { dashboardRoutes } from "./routes/dashboard.routes";
import { recurrencesRoutes } from "./routes/recurrences.routes";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler";

// Mensagens padrão do Zod em português
z.config(z.locales.pt());

export function createApp() {
  const app = express();

  app.use(express.json({ limit: "5mb" }));

  // Rotas públicas
  app.use(healthRoutes);
  app.use(authRoutes);

  // Rotas autenticadas (cada router aplica o middleware `autenticar`)
  app.use(accountsRoutes);
  app.use(categoriesRoutes);
  app.use(transactionsRoutes);
  app.use(transfersRoutes);
  app.use(budgetsRoutes);
  app.use(dashboardRoutes);
  app.use(recurrencesRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export const app = createApp();
