import { Injectable } from '@nestjs/common';

export interface HealthStatus {
  status: 'ok';
  service: 'scoutiq-api';
  timestamp: string;
}

@Injectable()
export class HealthService {
  getHealth(): HealthStatus {
    return {
      status: 'ok',
      service: 'scoutiq-api',
      timestamp: new Date().toISOString(),
    };
  }
}
