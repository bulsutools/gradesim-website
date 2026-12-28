import { expect, test } from 'vitest';
import curriculumData from './fixtures/curriculum-data.json';
import { alabCourses, alabNorm, alabProgram, TERM_SEM, type CurriculumData } from './alab-curriculum.ts';
import { isNonGwaCourseCode } from './curriculum.ts';
import { plannerCourseList, remainingRequirements, type Row } from './requirements.ts';

const cd = curriculumData as CurriculumData;

test('alabNorm matches the scheduler normalization', () => {
	expect(alabNorm('coe  105')).toBe('COE 105');
	expect(alabNorm('cpe 301l')).toBe('CPE 301L');
	expect(alabNorm('COE 105.')).toBe('COE 105');
	expect(alabNorm(null)).toBe('');
});

test('TERM_SEM maps term_number 3 to midyear', () => {
	expect(TERM_SEM[1]).toBe('1');
	expect(TERM_SEM[2]).toBe('2');
	expect(TERM_SEM[3]).toBe('midyear');
});

test('alabCourses builds rows and catalog entries from blocks', () => {
	const { rows, catalog } = alabCourses(cd);
	expect(rows).toHaveLength(20);
	// term_number 3 lands in midyear.
	const ojt = rows.find((r) => r.code === 'OJT CPE')!;
	expect(ojt.sem).toBe('midyear');
	expect(ojt.year).toBe(3);
	expect(ojt.catalogSem).toBe('midyear');
	// A 1st-sem row.
	const mmw = rows.find((r) => r.code === 'MMW 101')!;
	expect(mmw.sem).toBe('1');
	expect(mmw.year).toBe(1);
	expect(mmw.catalogSem).toBe('1s');
	// Catalog carries units, title and requisites.
	const coe105 = catalog['COE 105'];
	expect(coe105.units).toBe(3);
	expect(coe105.title).toBe('Physics for Engineers - Lecture');
	expect(coe105.pre).toEqual([['COE 102']]);
	expect(coe105.co).toEqual(['COE 104']);
	// The self-corequisite is dropped.
	expect(catalog['COE 105L'].co).toEqual(['COE 104']);
});

test('alabCourses dedupes by normalized code', () => {
	const dup: CurriculumData = {
		blocks: [
			{ year_level: 1, term_number: 1, subjects: [{ code: 'CPE 101', title: 'A', units: 3 }] },
			{ year_level: 1, term_number: 2, subjects: [{ code: 'cpe  101', title: 'B', units: 4 }] }
		]
	};
	const { rows, catalog } = alabCourses(dup);
	expect(rows).toHaveLength(1);
	expect(rows[0].code).toBe('CPE 101');
	expect(catalog['CPE 101'].units).toBe(3);
});

test('alabProgram returns null on empty or missing blocks', () => {
	expect(alabProgram(null)).toBeNull();
	expect(alabProgram(undefined)).toBeNull();
	expect(alabProgram({ blocks: [] })).toBeNull();
	expect(alabProgram({ blocks: [{ year_level: 1, term_number: 9, subjects: [{ code: 'X 1' }] }] })).toBeNull();
});

test('alabProgram builds a live Program with real checklist rows', () => {
	const p = alabProgram(cd)!;
	expect(p).toBeTruthy();
	expect(p.code).toBe('ALAB');
	expect(p.live).toBe(true);
	expect(p.name).toBe('Bachelor of Science in Computer Engineering');
	expect(p.curriculumCode).toBe('BSCpE (Revised 2024)');
	expect(p.available).toBe(true);
	expect(p.majorCourses).toHaveLength(20);
	expect(p.requiredCodes).toContain('COE 105');
	expect(p.catalog!['COE 105'].pre).toEqual([['COE 102']]);
	// totalUnitsRequired excludes non-GWA rows (PE 10, PE 11, NSTP 11).
	const nonGwaUnits = p.majorCourses.filter((c) => isNonGwaCourseCode(c.code)).reduce((s, c) => s + (c.units ?? 0), 0);
	const allUnits = p.majorCourses.reduce((s, c) => s + (c.units ?? 0), 0);
	expect(p.totalUnitsRequired).toBe(allUnits - nonGwaUnits);
	expect(nonGwaUnits).toBeGreaterThan(0);
});

test('the live program flows through plannerCourseList and enrichCourses', () => {
	const p = alabProgram(cd)!;
	const courses = plannerCourseList(p, null, p.catalog!, null);
	// No generic slots: the curriculum is authoritative.
	expect(courses.every((c) => !c.genericRequirement)).toBe(true);
	expect(courses).toHaveLength(20);
	// enrichCourses resolves catalog data: pre comes through as CNF groups.
	const coe105 = courses.find((c) => c.code === 'COE 105')!;
	expect(coe105.inCatalog).toBe(true);
	expect(coe105.pre).toEqual([['COE 102']]);
	expect(coe105.co).toEqual(['COE 104']);
	expect(coe105.units).toBe(3);
	const ojt = courses.find((c) => c.code === 'OJT CPE')!;
	expect(ojt.sem).toBe('midyear');
});

test('remainingRequirements counts passed rows against the live checklist', () => {
	const p = alabProgram(cd)!;
	const courses = plannerCourseList(p, null, p.catalog!, null);
	const row = (code: string, units = 3): Row => ({ code, title: code, units, result: 'passed' });
	const passed = [row('MMW 101'), row('UTS 101'), row('PAL 101'), row('COE 100'), row('COE 101')];
	const passedUnits = passed.reduce((s, r) => s + (courses.find((c) => c.code === r.code)?.units || r.units), 0);
	const left = remainingRequirements(courses, passed, {});
	expect(left.units).toBe(courses.reduce((s, c) => s + (c.units || 0), 0) - passedUnits);
	// A passed PE row fills its checklist slot and is not left; PE units never
	// counted in gwaUnits anyway.
	const withPe = remainingRequirements(courses, [...passed, row('PE 10', 2)], {});
	expect(withPe.left.some((c) => c.code === 'PE 10')).toBe(false);
	expect(withPe.gwaUnits).toBe(withPe.units - withPe.left.filter((c) => isNonGwaCourseCode(c.code)).reduce((s, c) => s + (c.units || 0), 0));
});
