import { Body, Controller, Post } from '@nestjs/common';
import { IngestService } from './ingest.service';
import { isMeterPayload, isVehiclePayload } from './dto/ingest-union.dto';

@Controller('ingest')
export class IngestController {
  constructor(private readonly ingestService: IngestService) {}

  @Post()
  async ingest(@Body() payload: any) {
    if (isMeterPayload(payload)) {
      return this.ingestService.ingestMeter(payload);
    }
    if (isVehiclePayload(payload)) {
      return this.ingestService.ingestVehicle(payload);
    }

    throw new Error('Invalid payload');
  }
}
