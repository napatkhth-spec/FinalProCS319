import { Router } from 'express';
import { getAdminDashboardSummary } from '../controllers/admin-dashboard.controller.js';
import { requireAccessToken, requireRoles } from '../middlewares/auth.middleware.js';

export const adminDashboardRouter = Router();
adminDashboardRouter.use(requireAccessToken, requireRoles('ADMIN'));
adminDashboardRouter.get('/summary', getAdminDashboardSummary);
