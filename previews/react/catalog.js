// Archive by intake metadata. A route or subject name can contain a different year.
// Leave grants and saved conversations intact when hiding historical cohorts.
export function activeCatalog(rows) {
  return rows.filter(row=>Number(row.intake)!==2022)
}
