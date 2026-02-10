# Energy Ingestion API

## Project Overview
- High-scale energy ingestion system for 10,000+ Smart Meters and EV Fleets
- Handles dual-stream telemetry arriving every 60 seconds from each device
- Correlates AC (grid) and DC (vehicle) power data for efficiency analysis
- Provides real-time operational insights and 24-hour analytical summaries

## Completed Features

### 1. Polymorphic Ingestion Layer (✓ Complete)
- **Endpoint**: `POST /ingest`
- **Functionality**: Single endpoint accepts both meter and vehicle telemetry
- **Type Detection**: Automatic payload discrimination via field presence
  - Meter payloads: meterId + kwhConsumedAc
  - Vehicle payloads: vehicleId + kwhDeliveredDc

### 2. Database Schema & Architecture (✓ Complete)
- **Storage Pattern**: Dual-table architecture
  - **Historical Tables** (Cold/Append-Only)
    - `meterReadings`: All meter readings with composite index (meterId, timestamp)
    - `vehicleReadings`: All vehicle readings with composite index (vehicleId, timestamp)
  - **Live State Tables** (Hot/UPSERT)
    - `liveMeters`: Current meter state (UPSERT on meterId)
    - `liveVehicles`: Current vehicle state (UPSERT on vehicleId)

### 3. Data Persistence Logic (✓ Complete)
- **Historical Path**: INSERT-only strategy for audit trail and long-term reporting
- **Live Path**: UPSERT/atomic update for current dashboard state
- **Transactions**: ACID-compliant transactional operations for data consistency
- **Idempotency**: Duplicate payloads safely handled via upsert mechanics

### 4. Analytical Endpoint (✓ Complete)
- **Endpoint**: `GET /analytics/performance/{vehicleId}`
- **Time Range**: Last 24 hours
- **Metrics Returned**:
  - Total energy consumed (AC) from grid
  - Total energy delivered (DC) to vehicle
  - Efficiency ratio = (DC ÷ AC) × 100%
  - Average battery temperature over 24h
- **Query Optimization**: Uses indexed columns; no full table scans

### 5. Data Validation & Error Handling (✓ Complete)
- **Validation Framework**: class-validator with NestJS ValidationPipe
- **Global Configuration**: Enabled in main.ts with whitelist and transform
- **DTO Enforcement**: Strong typing on all payloads
  - IngestMeterDto: meterId, kwhConsumedAc, voltage, timestamp
  - IngestVehicleDto: vehicleId, soc, kwhDeliveredDc, batteryTemp, timestamp

### 6. TypeScript & Module Architecture (✓ Complete)
- **Framework**: NestJS with TypeScript strict mode
- **Modules**:
  - DrizzleModule: PostgreSQL connection factory and configuration
  - IngestModule: Ingestion services and controllers
  - AnalyticsModule: Analytics services and controllers
  - AppModule: Root module orchestrating all
- **Dependency Injection**: Service layer properly injected with database instance

## Technical Stack
- **Runtime**: Node.js
- **Framework**: NestJS (TypeScript)
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM
- **Validation**: class-validator
- **Testing**: Jest

## API Endpoints

### Health Check
```
GET /
Response: "Hello World!"
```

### Ingestion (Polymorphic)
```
POST /ingest
Content-Type: application/json

Meter Payload:
{
  "meterId": "MTR_101",
  "kwhConsumedAc": 12.45,
  "voltage": 228.7,
  "timestamp": "2026-02-10T10:15:00Z"
}

Vehicle Payload:
{
  "vehicleId": "EV_9001",
  "soc": 62,
  "kwhDeliveredDc": 10.8,
  "batteryTemp": 36.4,
  "timestamp": "2026-02-10T10:15:00Z"
}

Response: 201 Created
{
  "success": true,
  "message": "Data ingested successfully"
}
```

### Analytics
```
GET /analytics/performance/{vehicleId}
Example: GET /analytics/performance/EV_9001

Response: 200 OK
{
  "vehicleId": "EV_9001",
  "totalEnergyConsumedAc": 125.6,
  "totalEnergyDeliveredDc": 110.2,
  "efficiencyRatio": 87.75,
  "averageBatteryTemp": 36.2
}
```

## Database Schema

### meterReadings (Historical)
```
- id (PK)
- meterId (string)
- kwhConsumedAc (number)
- voltage (number)
- timestamp (timestamp)
INDEX: (meterId, timestamp)
```

### vehicleReadings (Historical)
```
- id (PK)
- vehicleId (string)
- soc (number - State of Charge %)
- kwhDeliveredDc (number)
- batteryTemp (number)
- timestamp (timestamp)
INDEX: (vehicleId, timestamp)
```

### liveMeters (Current State)
```
- meterId (PK)
- lastKwhConsumedAc (number)
- lastVoltage (number)
- updatedAt (timestamp)
```

### liveVehicles (Current State)
```
- vehicleId (PK)
- currentSoc (number)
- lastKwhDeliveredDc (number)
- updatedAt (timestamp)
```

## Installation & Setup

### Prerequisites
- Node.js 16+
- PostgreSQL 12+
- npm or yarn

### Environment Variables
```
DATABASE_URL=postgresql://user:password@localhost:5432/energy_db
PORT=3000
```

### Installation Steps
```bash
# Install dependencies
npm install

# Run database migrations
npm run drizzle:migrate

# Start development server
npm run start:dev

# Start production server
npm run start:prod
```

## Project Structure
```
src/
├── analytics/
│   ├── analytics.controller.ts      (Routes: GET /analytics/performance/:vehicleId)
│   ├── analytics.service.ts         (24-hour performance queries)
│   ├── analytics.module.ts
│   ├── analytics.controller.spec.ts
│   └── analytics.service.spec.ts
├── ingest/
│   ├── ingest.controller.ts         (Routes: POST /ingest)
│   ├── ingest.service.ts            (Dual-table persistence logic)
│   ├── ingest.module.ts
│   ├── dto/
│   │   ├── ingest-meter.dto.ts
│   │   ├── ingest-vehicle.dto.ts
│   │   └── ingest-union.dto.ts      (Type discrimination logic)
│   ├── ingest.controller.spec.ts
│   └── ingest.service.spec.ts
├── drizzle/
│   ├── drizzle.module.ts            (DB factory provider)
│   ├── schema/
│   │   ├── meter.schema.ts
│   │   ├── vehicle.schema.ts
│   │   ├── live-meter.schema.ts
│   │   ├── live-vehicle.schema.ts
│   │   └── index.ts
│   └── types/
│       └── drizzle.d.ts
├── app.module.ts                     (Root module)
├── app.controller.ts                 (GET / endpoint)
├── app.service.ts
├── main.ts                           (Bootstrap handler)
└── package.json
```

## Configuration Files
- `.env`: Environment variables (DATABASE_URL, PORT)
- `drizzle.config.ts`: ORM migration and database configuration
- `tsconfig.json`: TypeScript compiler settings
- `jest.config.js`: Test runner configuration

## Testing
```bash
# Run all tests
npm run test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:cov
```

## Performance Considerations
- **Composite Indexes**: (meterId, timestamp) and (vehicleId, timestamp) on historical tables
- **UPSERT Pattern**: Eliminates duplicate checks; O(1) lookups for current state
- **Transaction Isolation**: ACID compliance prevents race conditions during concurrent ingestion
- **Analytical Queries**: CTEs and indexed columns prevent full table scans even with billions of rows

## Key Design Patterns
- **Polymorphism**: Single ingestion endpoint with type discrimination
- **Dual-State Architecture**: Separation of concerns (history vs. live)
- **UPSERT/Insert Selection**: Correct operation chosen per data "temperature"
- **Factory Pattern**: Database connection managed via module factory
- **Dependency Injection**: NestJS providers for testability and loose coupling

## Assumptions & Constraints
- Timestamps in ISO8601 format (UTC)
- Voltage tolerance: Standard AC range (200-240V)
- SoC range: 0-100%
- Battery temp: Celsius scale
- 24-hour analytics window: Fixed lookback from current query time
- One reading per device per minute (60-second heartbeat)
