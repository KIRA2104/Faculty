/**
 * Schema for a single field in a KPI grid for bulk import mapping
 */
export interface FieldSchema {
  key: string;           // internal field name, e.g. "dutyType"
  label: string;         // display name, e.g. "Duty Type"
  type: 'text' | 'number' | 'date' | 'dropdown';
  required: boolean;
  options?: string[];    // only for type === 'dropdown'
}

/**
 * Base interface for all KPI grid component props
 */
export interface BaseGridProps<T = any> {
  /** The identifying code for this KPI (e.g., '1.1') */
  kpiCode: string;
  /** Existing KPI data from backend (parsed from JSON) */
  initialData?: T;
  /** Callback when data changes - parent updates local state */
  onDataChange: (data: T) => void;
  /** Optional auto-save callback - called on "Commit Draft" */
  onAutoSave?: (data: T) => Promise<void>;
  /** Close the grid modal */
  onClose?: () => void;
  /** Navigate to next KPI */
  onNext?: () => void;
  /** Navigate to previous KPI */
  onPrevious?: () => void;
  /** Trigger evidence upload modal */
  onEvidence?: () => void;
  /** Count of persisted proof files attached to this KPI. */
  evidenceCount?: number;
  /** Read-only mode for HOD/Dean review */
  isReadOnly?: boolean;
  /** Schema for bulk import mapping */
  importSchema?: FieldSchema[];
}

/**
 * Common state shape for grid components
 */
export interface GridState<T = any> {
  data: T;
  calculatedScore: number;
  isValid: boolean;
  errors: Record<string, string>;
}

/**
 * KPI Code type for type safety
 */
export type KpiCode =
  | '1.1' | '1.2' | '1.3' | '1.4' | '1.5' | '1.6' | '1.7' | '1.8' | '1.9' | '1.10'
  | '2.1' | '2.2' | '2.3' | '2.4' | '2.5' | '2.6' | '2.7' | '2.8' | '2.9' | '2.10' | '2.11'
  | '3.1' | '3.2' | '3.3' | '3.4' | '3.5'
  | '4.1' | '4.2' | '4.3' | '4.4'
  | '5.1' | '5.2' | '5.3' | '5.4' | '5.5' | '5.6' | '5.7' | '5.8' | '5.9';

/**
 * Section numbers
 */
export type SectionNumber = 1 | 2 | 3 | 4 | 5;

/**
 * Mapping of KPI codes to their section
 */
export const KPI_SECTIONS: Record<KpiCode, SectionNumber> = {
  '1.1': 1, '1.2': 1, '1.3': 1, '1.4': 1, '1.5': 1, '1.6': 1, '1.7': 1, '1.8': 1, '1.9': 1, '1.10': 1,
  '2.1': 2, '2.2': 2, '2.3': 2, '2.4': 2, '2.5': 2, '2.6': 2, '2.7': 2, '2.8': 2, '2.9': 2, '2.10': 2, '2.11': 2,
  '3.1': 3, '3.2': 3, '3.3': 3, '3.4': 3, '3.5': 3,
  '4.1': 4, '4.2': 4, '4.3': 4, '4.4': 4,
  '5.1': 5, '5.2': 5, '5.3': 5, '5.4': 5, '5.5': 5, '5.6': 5, '5.7': 5, '5.8': 5, '5.9': 5,
};

/**
 * Get next KPI code in sequence
 */
export function getNextKpiCode(current: KpiCode): KpiCode | null {
  const allKpis: KpiCode[] = Object.keys(KPI_SECTIONS) as KpiCode[];
  const index = allKpis.indexOf(current);
  return index < allKpis.length - 1 ? allKpis[index + 1] : null;
}

/**
 * Get previous KPI code in sequence
 */
export function getPreviousKpiCode(current: KpiCode): KpiCode | null {
  const allKpis: KpiCode[] = Object.keys(KPI_SECTIONS) as KpiCode[];
  const index = allKpis.indexOf(current);
  return index > 0 ? allKpis[index - 1] : null;
}

/**
 * Get all KPI codes for a section
 */
export function getKpiCodesForSection(section: SectionNumber): KpiCode[] {
  return (Object.keys(KPI_SECTIONS) as KpiCode[]).filter(
    code => KPI_SECTIONS[code] === section
  );
}
