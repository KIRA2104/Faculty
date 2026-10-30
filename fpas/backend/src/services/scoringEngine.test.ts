import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeKpiScore } from './scoringEngine';

const researchKpi = {
  kpiCode: '2.1',
  formulaConfig: {},
  maxMarks: 50
} as any;

const paper = (authorPosition: string, overrides: Record<string, unknown> = {}) => ({
  paperTitle: 'A peer-reviewed paper',
  doi: '10.1000/example',
  indexing: 'Scopus',
  mitAdtAffiliation: 'Yes',
  predatoryCheck: 'Clean',
  authorPosition,
  ...overrides
});

test('research KPI uses the rubric author-position marks and enforces its cap', () => {
  const input = { rows: [paper('1st'), paper('3rd'), paper('5th+')] };
  assert.equal(computeKpiScore(researchKpi, input, 3), 50);
  assert.equal(computeKpiScore(researchKpi, { rows: [paper('4th')] }, 1), 15);
});

test('research KPI awards no marks without server-attached evidence', () => {
  assert.equal(computeKpiScore(researchKpi, { rows: [paper('1st')] }, 0), 0);
  assert.equal(computeKpiScore(researchKpi, { rows: [paper('1st'), paper('2nd')] }, 1), 0);
});

test('research KPI rejects incomplete, non-indexed, unaffiliated, or flagged claims', () => {
  const rows = [
    paper('1st', { doi: '' }),
    paper('2nd', { indexing: 'Other' }),
    paper('3rd', { mitAdtAffiliation: 'No' }),
    paper('4th', { predatoryCheck: 'Flag' }),
    paper('5th+', { paperTitle: '' })
  ];
  assert.equal(computeKpiScore(researchKpi, { rows }, 10), 0);
});
