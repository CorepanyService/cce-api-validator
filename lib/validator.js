const REQUIRED_FIELDS = [
  'packageId', 'packageName', 'startDate', 'endDate',
  'shipName', 'nights', 'tourItinerary', 'pricing',
];

const REQUIRED_PRICING_FIELDS = ['currency', 'pricePerPerson'];

export function validatePackage(pkg) {
  const issues = [];

  for (const field of REQUIRED_FIELDS) {
    if (pkg[field] === undefined || pkg[field] === null) {
      issues.push({ field, issue: 'missing' });
    } else if (typeof pkg[field] === 'string' && pkg[field].trim() === '') {
      issues.push({ field, issue: 'empty' });
    }
  }

  // Itinerary validation (known customer complaint)
  if (pkg.tourItinerary !== undefined && pkg.tourItinerary !== null) {
    if (Array.isArray(pkg.tourItinerary) && pkg.tourItinerary.length === 0) {
      issues.push({ field: 'tourItinerary', issue: 'empty array — no itinerary items' });
    }
    if (typeof pkg.tourItinerary === 'string' && pkg.tourItinerary.trim() === '') {
      issues.push({ field: 'tourItinerary', issue: 'empty string' });
    }
  }

  // Pricing sub-validation
  if (pkg.pricing && typeof pkg.pricing === 'object') {
    for (const field of REQUIRED_PRICING_FIELDS) {
      if (pkg.pricing[field] === undefined || pkg.pricing[field] === null) {
        issues.push({ field: `pricing.${field}`, issue: 'missing' });
      }
    }
    if (typeof pkg.pricing.pricePerPerson === 'number' && pkg.pricing.pricePerPerson <= 0) {
      issues.push({ field: 'pricing.pricePerPerson', issue: 'invalid (<=0)' });
    }
  }

  // Date validation
  if (pkg.startDate && pkg.endDate) {
    const start = new Date(pkg.startDate);
    const end = new Date(pkg.endDate);
    if (start >= end) {
      issues.push({ field: 'dates', issue: 'startDate >= endDate' });
    }
  }

  return {
    packageId: pkg.packageId || 'UNKNOWN',
    packageName: pkg.packageName || pkg.name || 'UNKNOWN',
    valid: issues.length === 0,
    issues,
  };
}

export function validateResponse(result) {
  const checks = {
    httpOk: result.ok && result.status === 200,
    jsonValid: result.jsonValid,
    hasData: false,
    isArray: false,
    packageCount: 0,
    packageResults: [],
    itineraryIssues: 0,
  };

  if (!result.data) return checks;
  
  // Handle different response shapes
  let packages = [];
  if (Array.isArray(result.data)) {
    packages = result.data;
  } else if (result.data.data && Array.isArray(result.data.data)) {
    packages = result.data.data;
  } else if (result.data.packages && Array.isArray(result.data.packages)) {
    packages = result.data.packages;
  } else if (typeof result.data === 'object' && result.data.packageId) {
    packages = [result.data]; // single package response
  }

  checks.hasData = packages.length > 0;
  checks.isArray = true;
  checks.packageCount = packages.length;

  for (const pkg of packages) {
    const validation = validatePackage(pkg);
    checks.packageResults.push(validation);
    if (validation.issues.some(i => i.field === 'tourItinerary')) {
      checks.itineraryIssues++;
    }
  }

  return checks;
}
