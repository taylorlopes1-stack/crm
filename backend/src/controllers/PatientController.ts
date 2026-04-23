import { Request, Response } from 'express';
import { patientService } from '../services/PatientService';
import { LeadStatus } from '@prisma/client';
import { AppError } from '../middlewares/errorHandler.middleware';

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

  public async webhookCreate(req: Request, res: Response) {
    // Expected to be called by chatbots (Typebot, Chatwoot, etc)
    const { clinicId, name, phone, email, potentialTicket, consentAccepted } = req.body;

    if (!clinicId || !name) {
      throw new AppError('clinicId and name are required for webhook', 400);
    }

    const ticketValue = potentialTicket ? parseFloat(potentialTicket) : undefined;
    
    // Filtro de Sofisticação (MCI)
    // Se o ticket for alto, já entra em fase de qualificação e é prioridade
    const status = (ticketValue && ticketValue > 1000) ? 'QUALIFYING' : 'NEW';

    const patient = await patientService.createPatient(clinicId, {
      name,
      phone,
      email,
      potentialTicket: ticketValue,
      consentAccepted: consentAccepted === true
    });

    if (status !== 'NEW') {
      await patientService.updatePatientStatus(clinicId, patient.id, status as any);
    }

    res.status(201).json({ message: 'Lead created successfully from webhook', patientId: patient.id, status });
  }
}

export const patientController = new PatientController();
