import { Request, Response } from 'express';
import { patientService } from '../services/PatientService';
import { LeadStatus } from '@prisma/client';

export class PatientController {
  public async create(req: Request, res: Response) {
    const userId = req.user!.userId;
    const patient = await patientService.createPatient(userId, req.body);
    res.status(201).json(patient);
  }

  public async list(req: Request, res: Response) {
    const userId = req.user!.userId;
    const { skip, take } = res.locals.pagination;
    const status = req.query.status as LeadStatus | undefined;

    const data = await patientService.getPatients(userId, skip, take, status);
    res.json(data);
  }

  public async getById(req: Request, res: Response) {
    const userId = req.user!.userId;
    const patientId = req.params.id;

    const patient = await patientService.getPatientById(userId, patientId);
    res.json(patient);
  }

  public async updateStatus(req: Request, res: Response) {
    const userId = req.user!.userId;
    const patientId = req.params.id;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ error: 'Status is required' });
    }

    const patient = await patientService.updatePatientStatus(userId, patientId, status as LeadStatus);
    res.json(patient);
  }
}

export const patientController = new PatientController();
