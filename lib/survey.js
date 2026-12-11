// ─────────────────────────────────────────────────────────────
//  SURVEY CONTENT. Edit this file to change wording or lists.
//  The forms and the dashboard both read from here.
//  (If you change ROLES or CUTOVER, update the matching
//   "check (...)" lines in supabase/schema.sql too.)
// ─────────────────────────────────────────────────────────────

export const TABLES = {
  augmentec: 'augmentec_response', // Q1, answered by Augmenteck
  siut: 'siut_feedback',           // Q2, answered by SIUT
};

/* ───────── SIUT form ───────── */

// 1. Department Readiness (column order matches the paper form: red, amber, green)
export const READINESS = [
  { key: 'readiness_understanding', label: 'Understanding of the HIMS project' },
  { key: 'readiness_involvement', label: 'Involvement in the HIMS project' },
  { key: 'readiness_confidence', label: 'Confidence in the HIMS project' },
];
export const LIGHTS = [
  { value: 'Limited', color: 'red' },
  { value: 'Partial', color: 'amber' },
  { value: 'Good', color: 'green' },
];


export const DEPARTMENTS = [
  'HIMS Committee',
  'FIMS Committee',
  'Information Technology (IT)',
  'Finance & Accounts',
  'Patient Registration / OPD',
  'Laboratory',
  'Radiology',
  'Pharmacy',
  'Nursing',
  'Medical Records',
  'Clinical department (DCTS)',
  'Clinical department (other)',
  'Administration / Management',
  'Human Resources',
  'Procurement / Stores',
  'Data Analytics & Improvement Sciences (DAIS)',
  'Other',
];

export const ROLES = [
  'Committee member',
  'Head of department / section head',
  'Manager / supervisor',
  'Staff member / end user',
];

export const AREAS = [
  'Integrations (FIMS, lab, PACS…)',
  'Data migration',
  'Usability / design',
  'Training',
  'Support & responsiveness',
  'Communication & meetings',
  'Timelines & delivery',
  'Customisation to SIUT needs',
  'System performance / downtime',
  'Cost / contract',
  'Other',
];

export const SCALE = ['Very dissatisfied', 'Dissatisfied', 'Neutral', 'Satisfied', 'Very satisfied'];

/* ───────── Q1: Augmenteck form ───────── */

export const SYSTEMS = [
  'FIMS (finance, billing, inventory)',
  'Laboratory instruments / LIS',
  'Radiology / PACS',
  'Pharmacy',
  'Blood bank',
  'Biometric attendance / CNIC registration',
  'Other',
];

export const INTEG_OPTIONS = {
  scope: ['In base scope', 'Extra cost', 'Not planned'],
  standard: ['HL7 v2', 'FHIR', 'DICOM', 'ASTM / LIS2-A2', 'REST API', 'File / CSV', 'Other'],
  flow: ['Into HIMS', 'Out of HIMS', 'Two-way'],
  timing: ['Real-time', 'Batch', 'Manual'],
};

export const CUTOVER = ['Big-bang', 'Phased by department', 'Phased by module', 'Parallel run'];

// Written questions: [label, database column, required, rows, hint]
export const AUG_QUESTIONS_A = [
  ['A1. How are failed messages detected, queued, alerted and re-sent? Who monitors them?', 'a1_failure_handling', true, 3],
  ['A2. Which lab analyser makes and models have you already interfaced? Who bears instrument-side interface and licence costs?', 'a2_lab_analysers', false, 3],
  ['A3. Name a hospital in Pakistan where these integrations are live. Can SIUT visit?', 'a3_reference_site', false, 2],
];
export const AUG_QUESTIONS_B = [
  ['B1. Which legacy systems and how many years of data will be migrated? All records or active only?', 'b1_legacy_sources', true, 3],
  ['B2. How will data be mapped, cleansed and de-duplicated, especially patient identity (MR number, CNIC, duplicate registrations)?', 'b2_mapping_dedup', true, 3],
  ['B3. How will migrated data be validated, and what acceptance criteria will SIUT sign off against?', 'b3_validation', true, 3, '(record counts, sample audits, reconciliation reports)'],
];
export const AUG_QUESTIONS_B_AFTER = [
  ['B5. Expected downtime at go-live, and downtime procedures for clinical areas (ICU, OR, ER)', 'b5_downtime', false, 2],
  ['B6. How will staff view legacy data that is not migrated, and for how long?', 'b6_legacy_access', false, 2],
  ['B7. Who owns the migrated data and mappings? In what format will SIUT receive a full export if the contract ends?', 'b7_data_ownership', true, 2],
];

// Labels used on the dashboard
export const AUG_REVIEW = [
  ['A1', 'Failed message handling and monitoring', 'a1_failure_handling'],
  ['A2', 'Analysers already interfaced; instrument licence costs', 'a2_lab_analysers'],
  ['A3', 'Live reference site in Pakistan', 'a3_reference_site'],
  ['B1', 'Legacy sources and years', 'b1_legacy_sources'],
  ['B2', 'Mapping, cleansing, de-duplication', 'b2_mapping_dedup'],
  ['B3', 'Validation and acceptance criteria', 'b3_validation'],
  ['B4', 'Cutover: parallel run and rollback', 'b4_rollback_plan'],
  ['B5', 'Go-live downtime and clinical procedures', 'b5_downtime'],
  ['B6', 'Access to non-migrated data', 'b6_legacy_access'],
  ['B7', 'Data ownership and exit export', 'b7_data_ownership'],
];
