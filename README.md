# Energy Ingestion API

## Project Overview
High-scale ingestion system for 10,000+ Smart Meters and EV Fleets. Handles dual-stream telemetry (AC from grid, DC from vehicles) every 60 seconds with real-time analytics.

## ✓ Completed Features
| Feature | Details |
|---------|---------|
| **Polymorphic Ingestion** | `POST /ingest` - Discriminates meter/vehicle payloads via field presence |
| **Dual-Table Schema** | Historical (cold) tables: meterReadings, vehicleReadings + Live (hot) tables: liveMeters, liveVehicles |
| **Persistence Logic** | INSERT for history, UPSERT for live state, transactional ACID compliance |
| **24h Analytics** | `GET /analytics/performance/{vehicleId}` - AC consumption, DC delivery, efficiency, battery temp |
| **Validation** | class-validator + NestJS ValidationPipe with strict DTOs |
| **Architecture** | NestJS (TypeScript), PostgreSQL, Drizzle ORM, full DI pattern |

## Tech Stack
Node.js 20 · NestJS 11 · TypeScript 5.7 · PostgreSQL · Drizzle ORM · Jest

## API Endpoints

### Health Check
```bash
GET /
# Response: "Hello World!"
```

### Polymorphic Ingestion
```bash
POST /ingest
Content-Type: application/json

# Meter Payload
{
  "meterId": "MTR_101",
  "kwhConsumedAc": 12.45,
  "voltage": 228.7,
  "timestamp": "2026-02-10T10:15:00Z"
}

# Vehicle Payload
{
  "vehicleId": "EV_9001",
  "soc": 62,
  "kwhDeliveredDc": 10.8,
  "batteryTemp": 36.4,
  "timestamp": "2026-02-10T10:15:00Z"
}

# Response: { "status": "meter_ingested" } or { "status": "vehicle_ingested" }
```

### Analytics
```bash
GET /analytics/performance/EV_9001

# Response:
{
  "vehicleId": "EV_9001",
  "totalEnergyConsumedAc": 125.6,
  "totalEnergyDeliveredDc": 110.2,
  "efficiencyRatio": 87.75,
  "averageBatteryTemp": 36.2
}
```

## Database Schema

| Table | Purpose | Key Fields |
|-------|---------|-----------|
| **meter_readings** | Historical meter data | id (PK), meterId, kwhConsumedAc, voltage, timestamp → INDEX(meterId, timestamp) |
| **vehicle_readings** | Historical vehicle data | id (PK), vehicleId, soc, kwhDeliveredDc, batteryTemp, timestamp → INDEX(vehicleId, timestamp) |
| **live_meters** | Current meter state | meterId (PK), lastKwhConsumedAc, lastVoltage, updatedAt |
| **live_vehicles** | Current vehicle state | vehicleId (PK), currentSoc, lastKwhDeliveredDc, updatedAt |

## Installation & Setup

### Prerequisites
Node.js 16+ · PostgreSQL 12+ · npm/yarn

### Quick Start
```bash
# 1. Install dependencies
npm install

# 2. Set environment
export DATABASE_URL=postgresql://user:password@localhost:5432/energy_db
export PORT=3000

# 3. Run migrations
npm run drizzle:migrate

# 4. Start
npm run start:dev

# 5. Test with REST Client
# Open rest-client.http in VS Code with REST Client extension
```

## Running with Docker
```bash
docker-compose up -d        # Start API + PostgreSQL
docker-compose logs -f api  # View logs
docker-compose down         # Stop
```

## Project Structure
```
src/
├── analytics/          → GET /analytics/performance/:vehicleId logic
├── ingest/            → POST /ingest with type discrimination
├── drizzle/           → Database schema, types, migrations
└── main.ts
```

## Design Patterns
- **Polymorphism**: Single endpoint with field-based type detection
- **Dual State**: History (append-only) vs. Live (UPSERT) tables
- **Transactions**: ACID compliance for concurrent ingestion
- **Indexed Queries**: Composite (entityId, timestamp) prevent full scans
- **Factory Pattern**: Database connection via NestJS module

## Constraints
ISO8601 timestamps (UTC) · AC voltage 200-240V · SoC 0-100% · 24h lookback analytics · 60-second heartbeat

## Testing
```bash
npm run test        # Jest tests
npm run test:watch  # Watch mode
npm run test:cov    # Coverage
```

---

## Future Scope: Power Loss Analytics via Charger Correlation

### Problem Identified
Current analytics endpoint correlates AC and DC data using `vehicleId` as `meter_id`, which is incorrect. There's no database relationship between meters and vehicles - they are independent streams.

**Truth**:
- Smart Meter reports AC consumption from grid (kwhConsumedAc)
- Vehicle reports DC delivered to battery (kwhDeliveredDc)
- Power loss = AC - DC (conversion inefficiency)
- **Need**: A "Charger" entity that bridges meter → vehicle relationship

### Proposed Architecture
**Charger Entity**: Represents the physical connection between a grid meter (AC source) and a vehicle (DC consumer).

1. **chargers** table
   - `charger_id` (PK): Unique identifier (e.g., `CHG_MTR101_EV9001`)
   - `meter_id` (FK): Which meter powers this charger
   - `vehicle_id` (FK): Which vehicle it charges
   - `status`: active/inactive/removed
   - Indexes: (meter_id, vehicle_id) for fast lookup

2. **charging_sessions** table
   - `session_id` (PK): Auto-increment
   - `charger_id` (FK): Which charger
   - `start_time`, `end_time`: Session lifecycle
   - `total_kwh_consumed_ac`: Accumulated from meter readings
   - `total_kwh_delivered_dc`: Accumulated from vehicle readings
   - `efficiency_ratio`: (DC ÷ AC) × 100%
   - Indexes: (charger_id, start_time) for range queries

3. **live_charging_sessions** table (optional cache)
   - Current active session per charger
   - Fast dashboard lookups

### Correlation Strategy
**Timestamp Proximity Matching** (60-second window):
- When meter reading arrives: Find nearby vehicle reading (±60s)
- When vehicle reading arrives: Find nearby meter reading (±60s)
- If match found: Create/update <charger_id, session_id>
- Auto-discover charger topology on first correlation

### Schema Changes (Additive)
Add `charger_id` (nullable) columns to existing tables:
- `meter_readings.charger_id`
- `vehicle_readings.charger_id`
- `live_meters.charger_id`
- `live_vehicles.charger_id`

Backward compatible - null for unmatched readings.

### Service Architecture
**ChargerMatchingService**:
- `matchMeterToVehicle(meterDto)` → finds paired vehicle, creates charger, returns chargerId
- `matchVehicleToMeter(vehicleDto)` → finds paired meter, creates charger, returns chargerId
- `updateSession(chargerId, reading)` → accumulates energy totals, recalculates efficiency

**Enhanced IngestService**:
- Call ChargerMatchingService before persistence
- Enrich readings with chargerId
- Update session totals

**Enhanced AnalyticsService**:
- Query charger registry for a vehicle
- Aggregate charging_sessions instead of raw meter/vehicle readings
- Return power loss metrics: `powerLoss`, `powerLossPercentage`

### Updated Analytics Response
```json
{
  "vehicleId": "EV_9001",
  "totalEnergyConsumedAc": 125.6,
  "totalEnergyDeliveredDc": 110.2,
  "efficiencyRatio": 87.75,
  "powerLoss": 15.4,           // NEW: AC - DC
  "powerLossPercentage": 12.25, // NEW: (Loss / AC) × 100%
  "averageBatteryTemp": 36.2
}
```

### Business Value
- **Fault Detection**: Efficiency <85% signals hardware degradation
- **Predictive Maintenance**: Track charger efficiency decay rate
- **Cost Analysis**: Quantify AC→DC conversion losses for billing
- **Fleet Optimization**: Identify best/worst performing chargers

### Implementation Path
1. Design chargers + charging_sessions schema
2. Add chargerId columns to existing tables (nullable)
3. Generate Drizzle migration
4. Implement ChargerMatchingService (bidirectional matching)
5. Integrate into IngestService
6. Update AnalyticsService to use sessions table
7. Test end-to-end with sample data
8. Deploy to staging, validate before production merge

**Status**: Analyzed, designed, ready for implementation sprint.
