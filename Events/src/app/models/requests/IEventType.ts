export interface IEventType {
  id: number;
  eventType: string;
  entityType: number | null;
  recurring: boolean;
}