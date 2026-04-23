import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import dotenv from 'dotenv';
import { prisma } from '../utils/prisma';
import { AppError } from '../middlewares/errorHandler.middleware';

dotenv.config();

const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'mock_access',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'mock_secret',
  }
});

const BUCKET_NAME = process.env.S3_BUCKET_NAME || 'farol-crm-bucket';

export class S3Service {
  public async generateUploadUrl(patientId: string, fileName: string, fileType: string) {
    const fileKey = `patients/${patientId}/${Date.now()}-${fileName}`;
    
    const command = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: fileKey,
      ContentType: fileType,
    });

    const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: 900 }); // 15 mins

    return { uploadUrl, fileKey };
  }

  public async registerFileInDB(patientId: string, fileKey: string, fileName: string, fileType: string) {
    return await prisma.patientFile.create({
      data: {
        patientId,
        fileKey,
        fileName,
        fileType
      }
    });
  }

  public async generateViewUrl(fileId: string, userId: string) {
    const file = await prisma.patientFile.findFirst({
      where: { id: fileId, patient: { userId } },
      include: { patient: true }
    });

    if (!file) throw new AppError('Arquivo não encontrado ou sem permissão', 404);

    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: file.fileKey,
    });

    const viewUrl = await getSignedUrl(s3Client, command, { expiresIn: 900 }); // 15 mins
    return { viewUrl, fileName: file.fileName };
  }
}

export const s3Service = new S3Service();
