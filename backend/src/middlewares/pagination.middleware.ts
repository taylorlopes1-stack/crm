import { Request, Response, NextFunction } from 'express';

export const paginationMiddleware = (req: Request, res: Response, next: NextFunction) => {
  let page = parseInt(req.query.page as string, 10);
  let limit = parseInt(req.query.limit as string, 10);

  if (isNaN(page) || page <= 0) {
    page = 1;
  }

  // Force max limit of 50 to avoid frontend bottlenecks (SPA)
  if (isNaN(limit) || limit <= 0 || limit > 50) {
    limit = 50;
  }

  req.query.page = page.toString();
  req.query.limit = limit.toString();

  // Add parsed values for easier access
  res.locals.pagination = {
    skip: (page - 1) * limit,
    take: limit,
  };

  next();
};
