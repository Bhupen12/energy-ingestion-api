import { IngestMeterDto } from './ingest-meter.dto';
import { IngestVehicleDto } from './ingest-vehicle.dto';

export type IngestPayload = IngestMeterDto | IngestVehicleDto;

export const isMeterPayload = (payload: any): payload is IngestMeterDto =>
  'meterId' in payload && 'kwhConsumedAc' in payload;

export const isVehiclePayload = (payload: any): payload is IngestVehicleDto =>
  'vehicleId' in payload && 'kwhDeliveredDc' in payload;
