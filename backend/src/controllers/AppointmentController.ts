import { Request, Response } from 'express';
import { appointmentService } from '../services/AppointmentService';

export class AppointmentController {
  public async create(req: Request, res: Response) {
    const userId = req.user!.userId;
    const appointment = await appointmentService.createAppointment(userId, req.body);
    res.status(201).json(appointment);
  }

  public async list(req: Request, res: Response) {
    const userId = req.user!.userId;
    const { skip, take } = res.locals.pagination;
    const startDate = req.query.startDate as string | undefined;
    const endDate = req.query.endDate as string | undefined;

    const data = await appointmentService.getAppointments(userId, skip, take, startDate, endDate);
    res.json(data);
  }

  public async markNoShow(req: Request, res: Response) {
    const userId = req.user!.userId;
    const appointmentId = req.params.id;
    const { lucroCessante } = req.body;

    const appointment = await appointmentService.markAsNoShow(userId, appointmentId, lucroCessante);
    res.json(appointment);
  }
}

export const appointmentController = new AppointmentController();
