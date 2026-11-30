import type { RequestHandler } from "express";
import type { ZodType } from "zod";

type Schemas = {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
};

export const validate = (schemas: Schemas): RequestHandler => {
  return (req, res, next) => {
    if (schemas.params) {
      schemas.params.parse(req.params);
    }

    if (schemas.query) {
      schemas.query.parse(req.query);
    }

    if (schemas.body) {
      req.body = schemas.body.parse(req.body ?? {});
    }

    next();
  };
};
