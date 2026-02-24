# CCE API Validator

Health checker and data validator for the Royal Caribbean / Sunorama packages API.

## Setup

```bash
npm install
```

## Usage

### Full validation (all endpoints)
```bash
node index.js
```

### Single package inspection
```bash
node index.js --package SI4BH169
```

### Date range filter
```bash
node index.js --from 2025-03-01 --to 2025-12-31
```

### Visa-free packages
```bash
node index.js --visa-free
```

### Watch mode (runs every 5 minutes)
```bash
node index.js --watch
```

### Skip saving report
```bash
node index.js --no-save
```

## Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `API_URL` | `https://test.royalcaribbean.com.tr/api/v1/package/json` | Base API URL |

## What it checks

1. **HTTP Health** — Status 200, valid JSON response
2. **Data Structure** — Required fields: packageId, packageName, startDate, endDate, shipName, nights, tourItinerary, pricing
3. **Itinerary Validation** — Flags packages with missing/empty tour itineraries (known issue)
4. **Pricing Validation** — Currency and price per person present and valid
5. **Date Validation** — Start date before end date

## Reports

JSON reports are saved to `reports/` with timestamps. Example:
```
reports/report-2025-01-15T10-30-00-000Z.json
```

## License

MIT
