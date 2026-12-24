import type { RequestSummary } from './requests.repository.js';

export const REQUEST_CAPTURED = 'request.captured';

export interface RequestCapturedEvent {
  roomId: string;
  summary: RequestSummary;
}
