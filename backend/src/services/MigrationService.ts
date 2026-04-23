import fs from 'fs';
import csvParser from 'csv-parser';
import { importQueue } from '../jobs/queues';
import { AppError } from '../middlewares/errorHandler.middleware';

export class MigrationService {
  public async processCsvImport(userId: string, filePath: string) {
    const results: any[] = [];
    const BATCH_SIZE = 500;

    return new Promise((resolve, reject) => {
      fs.createReadStream(filePath)
        .pipe(csvParser())
        .on('data', (data) => {
          results.push(data);
          
          if (results.length >= BATCH_SIZE) {
            const batch = results.splice(0, BATCH_SIZE);
            importQueue.add('importBatch', { userId, batch }, {
              attempts: 3,
              backoff: { type: 'exponential', delay: 5000 }
            });
          }
        })
        .on('end', async () => {
          // Process remaining records
          if (results.length > 0) {
            await importQueue.add('importBatch', { userId, batch: results }, {
              attempts: 3,
              backoff: { type: 'exponential', delay: 5000 }
            });
          }
          
          // Clean up the uploaded file
          fs.unlinkSync(filePath);
          resolve({ message: 'Importação iniciada. Os registros estão sendo processados em background.' });
        })
        .on('error', (error) => {
          fs.unlinkSync(filePath);
          reject(new AppError('Erro ao processar arquivo CSV: ' + error.message, 500));
        });
    });
  }
}

export const migrationService = new MigrationService();
