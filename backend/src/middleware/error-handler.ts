import type { ErrorRequestHandler } from "express";

import { AppError } from "./app-error.js";

export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({ error: { message: error.message } });
    return;
  }

  if (error instanceof SyntaxError && "status" in error && error.status === 400) {
    res.status(400).json({ error: { message: "Invalid JSON body" } });
    return;
  }

  // Keep internal errors and request data out of client responses and routine logs.
  res.status(500).json({ error: { message: "Internal server error" } });
};
