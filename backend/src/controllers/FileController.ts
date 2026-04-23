import { Request, Response } from 'express';
import { s3Service } from '../services/S3Service';
import { prisma } from '../utils/prisma';
import { AppError } from '../middlewares/errorHandler.middleware';

export class FileController {
  public async requestUpload(req: Request, res: Response) {
    const userId = req.user!.userId;
    const patientId = req.params.patientId;
    const { fileName, fileType } = req.body;

    const patient = await prisma.patient.findFirst({ where: { id: patientId, userId } });
    if (!patient) throw new AppError('Paciente não encontrado', 404);

    const data = await s3Service.generateUploadUrl(patientId, fileName, fileType);
    res.json(data);
  }

  public async confirmUpload(req: Request, res: Response) {
    const userId = req.user!.userId;
    const patientId = req.params.patientId;
    const { fileKey, fileName, fileType } = req.body;

    const patient = await prisma.patient.findFirst({ where: { id: patientId, userId } });
    if (!patient) throw new AppError('Paciente não encontrado', 404);

    const record = await s3Service.registerFileInDB(patientId, fileKey, fileName, fileType);
    res.status(201).json(record);
  }

  public async getViewUrl(req: Request, res: Response) {
    const userId = req.user!.userId;
    const fileId = req.params.fileId;

    const data = await s3Service.generateViewUrl(fileId, userId);
    res.json(data);
  }
}

export const fileController = new FileController();
