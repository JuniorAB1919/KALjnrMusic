import type { RequestHandler } from "express";
import type { ZodType } from "zod";

import { AppError } from "./app-error.js";

export function validateBody(schema: ZodType): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      next(new AppError("Invalid request body", 400));
      return;
    }
    req.body = result.data;
    next();
  };
}
