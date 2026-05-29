// In-memory CSV data store — holds parsed college cutoff records

export interface CollegeRecord {
  sNo: number | null;
  instituteName: string;
  instituteType: string;
  fw: string;
  branch: string;
  openingRank: number;
  closingRank: number;
  eligibleCategory: string;
  allottedCategory: string;
  totalAllotted: number | null;
}

interface CsvStore {
  records: CollegeRecord[];
  fileName: string | null;
  uploadedAt: string | null;
}

const store: CsvStore = {
  records: [],
  fileName: null,
  uploadedAt: null,
};

export function setRecords(records: CollegeRecord[], fileName: string): void {
  store.records = records;
  store.fileName = fileName;
  store.uploadedAt = new Date().toISOString();
}

export function getRecords(): CollegeRecord[] {
  return store.records;
}

export function getStatus(): { loaded: boolean; recordCount: number; fileName: string | null; uploadedAt: string | null } {
  return {
    loaded: store.records.length > 0,
    recordCount: store.records.length,
    fileName: store.fileName,
    uploadedAt: store.uploadedAt,
  };
}

export function clearRecords(): void {
  store.records = [];
  store.fileName = null;
  store.uploadedAt = null;
}
