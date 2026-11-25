export interface HealthStatus {
    status: 'ok';
    service: 'scoutiq-api';
    timestamp: string;
}
export declare class HealthService {
    getHealth(): HealthStatus;
}
