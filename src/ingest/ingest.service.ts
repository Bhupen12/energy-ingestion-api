import { Injectable } from '@nestjs/common';
import { IngestMeterDto } from './dto/ingest-meter.dto';
import { IngestVehicleDto } from './dto/ingest-vehicle.dto';

@Injectable()
export class IngestService {
  ingestMeter(dto: IngestMeterDto) {
    return {
      status: 'meter accepted',
    };
  }

  ingestVehicle(dto: IngestVehicleDto) {
    return {
      status: 'vehicle accepted',
    };
  }
}
