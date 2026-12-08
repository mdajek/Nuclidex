import { parse } from "csv-parse/sync";

export type LiveChartCsvRow = Record<string, string>;

function normalizeHeaders(headers: string[]): string[] {
  const seen = new Set<string>();

  return headers.map((header, index) => {
    let name = header.trim();

    if (
      name === "unc_hl" &&
      seen.has(name) &&
      headers[index - 1] === "half_life_sec"
    ) {
      name = "unc_hls";
    }

    if (name === "") {
      throw new Error("Empty CSV column name.");
    }

    if (seen.has(name)) {
      throw new Error(`Duplicate CSV column: ${name}`);
    }

    seen.add(name);

    return name;
  });
}

export function parseLiveChartCsv(csv: string): LiveChartCsvRow[] {
  const rows: LiveChartCsvRow[] = parse(csv, {
    columns: normalizeHeaders,
    skip_empty_lines: true,
    bom: true,
    cast: false,
    relax_column_count: false,
  });

  if (rows.length === 0) {
    throw new Error("LiveChart CSV contains no data records.");
  }

  return rows;
}
