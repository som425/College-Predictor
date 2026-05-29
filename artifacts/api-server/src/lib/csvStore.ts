// In-memory CSV data store — holds parsed college cutoff records for each counselling round

export type RoundKey = "first_round" | "upgrade_round" | "second_round";

export const ROUND_LABELS: Record<RoundKey, string> = {
  first_round: "First Round",
  upgrade_round: "Upgrade Round",
  second_round: "Second Round",
};

export interface CollegeRecord {
  sNo: number | null;
  instituteName: string;
  instituteType: string;
  fw: string;
  branch: string;
  openingRank: number;
  closingRank: number;
  // The "allottedCategory" is the primary category field from the new CSVs (ALLOTTED CATEGORY column)
  // Format examples: UR/X/OP, OBC/X/OP, SC/X/OP, ST/X/OP, EWS, FW/OP, UR/X/F
  allottedCategory: string;
  // Optional: eligibleCategory from the old CSV format (ELIGIBLE_CATEGORY column)
  eligibleCategory: string;
  domicile: string;
  totalAllotted: number | null;
}

interface RoundData {
  records: CollegeRecord[];
  fileName: string | null;
  uploadedAt: string | null;
}

// Store data per round
const store: Record<RoundKey, RoundData> = {
  first_round: { records: [], fileName: null, uploadedAt: null },
  upgrade_round: { records: [], fileName: null, uploadedAt: null },
  second_round: { records: [], fileName: null, uploadedAt: null },
};

export function setRecords(round: RoundKey, records: CollegeRecord[], fileName: string): void {
  store[round].records = records;
  store[round].fileName = fileName;
  store[round].uploadedAt = new Date().toISOString();
}

export function getRecords(round: RoundKey): CollegeRecord[] {
  return store[round].records;
}

export function getAllRecords(): CollegeRecord[] {
  return [
    ...store.first_round.records,
    ...store.upgrade_round.records,
    ...store.second_round.records,
  ];
}

export function getStatus(round: RoundKey) {
  const d = store[round];
  return {
    loaded: d.records.length > 0,
    recordCount: d.records.length,
    fileName: d.fileName,
    uploadedAt: d.uploadedAt,
    round,
    label: ROUND_LABELS[round],
  };
}

export function getAllStatus() {
  return {
    first_round: getStatus("first_round"),
    upgrade_round: getStatus("upgrade_round"),
    second_round: getStatus("second_round"),
    totalRecords:
      store.first_round.records.length +
      store.upgrade_round.records.length +
      store.second_round.records.length,
  };
}

// Legacy single-round status — returns first loaded round or first_round status
export function getLegacyStatus() {
  const statuses = (["first_round", "upgrade_round", "second_round"] as RoundKey[]).map(getStatus);
  const loaded = statuses.find((s) => s.loaded) ?? statuses[0];
  return {
    loaded: loaded.loaded,
    recordCount: loaded.recordCount,
    fileName: loaded.fileName,
    uploadedAt: loaded.uploadedAt,
  };
}
