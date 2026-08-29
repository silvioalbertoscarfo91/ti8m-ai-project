export type ServicePeriod = 'LUNCH' | 'DINNER';

export interface FilterScope {
  date: string;
  from?: string;
  to?: string;
  service?: ServicePeriod;
}

/** Quick-select time windows for the two service periods. */
export const SERVICE_WINDOWS: Record<ServicePeriod, { from: string; to: string }> = {
  LUNCH: { from: '11:30', to: '14:00' },
  DINNER: { from: '18:00', to: '23:00' }
};
