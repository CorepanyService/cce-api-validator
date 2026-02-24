#!/usr/bin/env node

import { program } from 'commander';
import chalk from 'chalk';
import { fetchEndpoint, getEndpoints } from './lib/api.js';
import { validateResponse, validatePackage } from './lib/validator.js';
import { printEndpointResult, printSummary, printPackageDetail, saveReport } from './lib/reporter.js';

program
  .name('cce-api-validator')
  .description('CCE API Validator — Royal Caribbean packages API health checker')
  .version('1.0.0')
  .option('--all', 'Run full validation on all endpoints (default)')
  .option('--package <id>', 'Deep inspection of a single package')
  .option('--from <date>', 'Start date for date range filter (YYYY-MM-DD)')
  .option('--to <date>', 'End date for date range filter (YYYY-MM-DD)')
  .option('--visa-free', 'Filter visa-free packages')
  .option('--watch', 'Watch mode — run every 5 minutes, alert on failures')
  .option('--no-save', 'Skip saving report to file');

program.parse();

const opts = program.opts();

async function runFullValidation() {
  console.log(chalk.bold.cyan('\n🚢 CCE API Validator — Royal Caribbean Packages\n'));
  console.log(chalk.dim(`API: ${process.env.API_URL || 'https://test.royalcaribbean.com.tr/api/v1/package/json'}`));
  console.log(chalk.dim(`Time: ${new Date().toISOString()}`));

  const endpoints = getEndpoints();
  const results = [];

  for (const ep of endpoints) {
    const result = await fetchEndpoint('/', ep.params);
    const checks = validateResponse(result);
    results.push({ name: ep.name, result, checks });
    printEndpointResult(ep.name, result, checks);
  }

  const summary = printSummary(results);

  if (opts.save !== false) {
    const filepath = await saveReport(results, summary);
    console.log(chalk.dim(`Report saved: ${filepath}`));
  }

  return summary;
}

async function runPackageInspection(packageId) {
  console.log(chalk.bold.cyan(`\n🔍 Inspecting package: ${packageId}\n`));

  const result = await fetchEndpoint('/', { packageId });

  if (!result.ok || !result.data) {
    console.log(chalk.red(`Failed to fetch package ${packageId}`));
    if (result.error) console.log(chalk.red(`Error: ${result.error}`));
    return;
  }

  let packages = [];
  if (Array.isArray(result.data)) packages = result.data;
  else if (result.data.data && Array.isArray(result.data.data)) packages = result.data.data;
  else if (result.data.packages && Array.isArray(result.data.packages)) packages = result.data.packages;
  else if (result.data.packageId) packages = [result.data];

  if (packages.length === 0) {
    console.log(chalk.yellow(`No package found with ID: ${packageId}`));
    return;
  }

  for (const pkg of packages) {
    const validation = validatePackage(pkg);
    printPackageDetail(pkg, validation);
  }
}

async function runDateRange(from, to) {
  console.log(chalk.bold.cyan(`\n📅 Date range: ${from} → ${to}\n`));

  const result = await fetchEndpoint('/', { startDate: from, endDate: to });
  const checks = validateResponse(result);
  printEndpointResult('Date Range Filter', result, checks);

  const summary = printSummary([{ name: 'Date Range Filter', result, checks }]);

  if (opts.save !== false) {
    const filepath = await saveReport([{ name: 'Date Range Filter', result, checks }], summary);
    console.log(chalk.dim(`Report saved: ${filepath}`));
  }
}

async function watchMode() {
  console.log(chalk.bold.cyan('👁  Watch mode — running every 5 minutes (Ctrl+C to stop)\n'));

  const run = async () => {
    const summary = await runFullValidation();
    if (summary.totalFail > 0) {
      console.log(chalk.red.bold(`\n🚨 ALERT: ${summary.totalFail} endpoint(s) FAILED!`));
    }
    console.log(chalk.dim(`\nNext run in 5 minutes...`));
  };

  await run();
  setInterval(run, 5 * 60 * 1000);
}

// Main
if (opts.watch) {
  watchMode();
} else if (opts.package) {
  runPackageInspection(opts.package);
} else if (opts.from && opts.to) {
  runDateRange(opts.from, opts.to);
} else {
  runFullValidation();
}
