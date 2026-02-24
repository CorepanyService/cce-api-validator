import chalk from 'chalk';
import { writeFile, mkdir } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPORTS_DIR = join(__dirname, '..', 'reports');

export function printEndpointResult(name, result, checks) {
  const status = result.ok ? chalk.green('✓ PASS') : chalk.red('✗ FAIL');
  console.log(`\n${chalk.bold(name)} ${status}`);
  console.log(`  URL: ${chalk.dim(result.url)}`);
  console.log(`  Status: ${result.status || 'N/A'} | Time: ${result.elapsed}ms | Size: ${result.rawLength} bytes`);

  if (result.error) {
    console.log(`  ${chalk.red('Error:')} ${result.error}`);
    return;
  }

  console.log(`  JSON Valid: ${checks.jsonValid ? chalk.green('Yes') : chalk.red('No')}`);
  console.log(`  Packages: ${checks.packageCount}`);

  if (checks.itineraryIssues > 0) {
    console.log(`  ${chalk.yellow('⚠ Itinerary Issues:')} ${checks.itineraryIssues} package(s) with missing/empty itineraries`);
  }

  const invalidPkgs = checks.packageResults.filter(p => !p.valid);
  if (invalidPkgs.length > 0) {
    console.log(`  ${chalk.yellow('⚠ Data Issues:')} ${invalidPkgs.length} package(s) with validation errors`);
    for (const pkg of invalidPkgs.slice(0, 5)) {
      console.log(`    ${chalk.dim(pkg.packageId)}: ${pkg.issues.map(i => `${i.field} (${i.issue})`).join(', ')}`);
    }
    if (invalidPkgs.length > 5) {
      console.log(`    ${chalk.dim(`... and ${invalidPkgs.length - 5} more`)}`);
    }
  }
}

export function printSummary(results) {
  console.log(chalk.bold('\n══════════════════════════════════'));
  console.log(chalk.bold('         VALIDATION SUMMARY'));
  console.log(chalk.bold('══════════════════════════════════'));

  let totalPass = 0;
  let totalFail = 0;
  let totalPackages = 0;
  let totalItineraryIssues = 0;
  let totalDataIssues = 0;

  for (const { name, result, checks } of results) {
    const pass = result.ok && checks.jsonValid;
    if (pass) totalPass++; else totalFail++;
    totalPackages += checks.packageCount;
    totalItineraryIssues += checks.itineraryIssues;
    totalDataIssues += checks.packageResults.filter(p => !p.valid).length;

    const icon = pass ? chalk.green('✓') : chalk.red('✗');
    console.log(`  ${icon} ${name}: ${result.status || 'ERR'} (${result.elapsed}ms, ${checks.packageCount} pkgs)`);
  }

  console.log(chalk.bold('\n──────────────────────────────────'));
  console.log(`  Endpoints: ${chalk.green(totalPass + ' passed')} / ${chalk.red(totalFail + ' failed')}`);
  console.log(`  Total Packages: ${totalPackages}`);
  if (totalItineraryIssues > 0) {
    console.log(`  ${chalk.yellow('⚠')} Itinerary Issues: ${totalItineraryIssues}`);
  }
  if (totalDataIssues > 0) {
    console.log(`  ${chalk.yellow('⚠')} Data Quality Issues: ${totalDataIssues}`);
  }
  console.log();

  return { totalPass, totalFail, totalPackages, totalItineraryIssues, totalDataIssues };
}

export function printPackageDetail(pkg, validation) {
  console.log(chalk.bold(`\n══ Package: ${validation.packageId} ══`));
  console.log(`  Name: ${validation.packageName}`);
  
  if (pkg.shipName) console.log(`  Ship: ${pkg.shipName}`);
  if (pkg.nights) console.log(`  Nights: ${pkg.nights}`);
  if (pkg.startDate) console.log(`  Dates: ${pkg.startDate} → ${pkg.endDate || 'N/A'}`);
  if (pkg.visaFree !== undefined) console.log(`  Visa Free: ${pkg.visaFree ? chalk.green('Yes') : 'No'}`);
  
  if (pkg.pricing) {
    const p = pkg.pricing;
    console.log(`  Price: ${p.pricePerPerson || 'N/A'} ${p.currency || ''}`);
  }

  if (pkg.tourItinerary) {
    if (Array.isArray(pkg.tourItinerary) && pkg.tourItinerary.length > 0) {
      console.log(`  Itinerary: ${pkg.tourItinerary.length} stops`);
      for (const stop of pkg.tourItinerary.slice(0, 10)) {
        const day = stop.day || stop.dayNumber || '?';
        const port = stop.port || stop.portName || stop.name || 'Unknown';
        console.log(`    Day ${day}: ${port}`);
      }
    } else {
      console.log(`  Itinerary: ${chalk.yellow('EMPTY / MISSING')}`);
    }
  } else {
    console.log(`  Itinerary: ${chalk.red('NOT PROVIDED')}`);
  }

  console.log(`\n  Validation: ${validation.valid ? chalk.green('PASS') : chalk.red('FAIL')}`);
  if (!validation.valid) {
    for (const issue of validation.issues) {
      console.log(`    ${chalk.yellow('⚠')} ${issue.field}: ${issue.issue}`);
    }
  }
}

export async function saveReport(results, summary) {
  await mkdir(REPORTS_DIR, { recursive: true });
  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `report-${ts}.json`;
  const filepath = join(REPORTS_DIR, filename);

  const report = {
    timestamp: new Date().toISOString(),
    summary,
    endpoints: results.map(({ name, result, checks }) => ({
      name,
      url: result.url,
      status: result.status,
      elapsed: result.elapsed,
      error: result.error,
      jsonValid: checks.jsonValid,
      packageCount: checks.packageCount,
      itineraryIssues: checks.itineraryIssues,
      dataIssues: checks.packageResults.filter(p => !p.valid).length,
      packages: checks.packageResults,
    })),
  };

  await writeFile(filepath, JSON.stringify(report, null, 2));
  return filepath;
}
