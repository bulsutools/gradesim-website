import { expect, test } from 'vitest';
import backup from './fixtures/backup.json';
import curriculumData from './fixtures/curriculum-data.json';
import { BULSU_PROGRAMS } from './curriculum.ts';
import { addCourse, makeBackup, parseImport, removeCourse, setGrade } from './importers.ts';
import { parseAMISData, type GradesData } from './grades.ts';
import { makePlanFile } from './planner.ts';

test('reads the extension JSON backup', () => {
	const r = parseImport(JSON.stringify(backup));
	expect(r.kind).toBe('grades');
	if (r.kind !== 'grades') return;
	expect(r.patch.selectedProgram).toBe('BSCS');
	expect(Object.keys(r.patch.gradesData.student_grades)).toHaveLength(3);
});

test('accepts a bare ALAB SMS grades response', () => {
	const r = parseImport(JSON.stringify(backup.gradesData));
	expect(r.kind).toBe('grades');
});

test('round-trips its own backup', () => {
	const file = makeBackup({
		gradesData: backup.gradesData as GradesData,
		selectedProgram: 'BSBIO',
		excludedCourses: ['3'],
		substitutions: { 'MATH 27': 'STAT 101' },
		removals: { '1251:MATH 27': 'pass' },
		selectedSpecializations: { BSAAE: 'amp' }
	});
	const r = parseImport(JSON.stringify(file));
	expect(r).toMatchObject({
		kind: 'grades',
		patch: { selectedProgram: 'BSBIO', excludedCourses: ['3'], substitutions: { 'MATH 27': 'STAT 101' }, removals: { '1251:MATH 27': 'pass' }, selectedSpecializations: { BSAAE: 'amp' } }
	});
});

test('a BulSU program code survives a backup round-trip', () => {
	// Any catalog code works: prefer a coming-soon one, fall back to the only
	// available program while the catalog is still being generated. Found by
	// name so the BSCpE rename doesn't break this.
	const flagship = Object.values(BULSU_PROGRAMS).find((p) => p.available);
	const code =
		Object.keys(BULSU_PROGRAMS).find((c) => !BULSU_PROGRAMS[c].available) ?? flagship?.code;
	expect(code).toBeTruthy();
	const file = makeBackup({
		gradesData: backup.gradesData as GradesData,
		selectedProgram: code!,
		excludedCourses: [],
		substitutions: {}
	});
	const r = parseImport(JSON.stringify(file));
	expect(r).toMatchObject({ kind: 'grades', patch: { selectedProgram: code } });
});

test('a backup carrying curriculumData marks a live import and round-trips it', () => {
	const withCurriculum = { ...backup, curriculumData };
	const r = parseImport(JSON.stringify(withCurriculum));
	expect(r.kind).toBe('grades');
	if (r.kind !== 'grades') return;
	expect(r.patch.curriculumData).toEqual(curriculumData);
	// selectedProgram stays whatever static pick the backup named; the live
	// program is derived from curriculumData, not stored as 'ALAB'.
	expect(r.patch.selectedProgram).toBe('BSCS');

	const file = makeBackup({
		gradesData: backup.gradesData as GradesData,
		selectedProgram: 'BSCS',
		excludedCourses: [],
		substitutions: {},
		curriculumData
	});
	expect(file.curriculumData).toEqual(curriculumData);
	const back = parseImport(JSON.stringify(file));
	expect(back.kind === 'grades' && back.patch.curriculumData).toEqual(curriculumData);
});

test('curriculumData that does not parse is ignored, not fatal', () => {
	const r = parseImport(JSON.stringify({ ...backup, curriculumData: { blocks: [] } }));
	expect(r.kind).toBe('grades');
	if (r.kind !== 'grades') return;
	expect(r.patch.curriculumData).toBeUndefined();
});

test('a backup carries the track, the plan and when ALAB SMS was read', () => {
	const plan = {
		customCourseStatus: { 'CMSC 21': 'failed' as const },
		plannerPins: { 'CMSC 22': 4 },
		plannerPetitions: { 'CMSC 123': true as const },
		plannerOptions: { cap: 21, midyear: true, midyear9: false }
	};
	const file = makeBackup({ gradesData: backup.gradesData as GradesData, selectedProgram: 'BSCS', excludedCourses: [], substitutions: {}, fetchedAt: 1700000000000, track: 'thesis', ...plan });
	expect(parseImport(JSON.stringify(file))).toMatchObject({ kind: 'grades', patch: { fetchedAt: 1700000000000, track: 'thesis', plan } });
	// The extension has no planner options until its planner is opened.
	const bare = parseImport(JSON.stringify({ source: 'elbi-gradesim', selectedProgram: 'BSCS', gradesData: backup.gradesData, plannerPins: { 'CMSC 22': 4 } }));
	expect(bare.kind === 'grades' && bare.patch.plan).toBeUndefined();
});

test('rejects junk with a readable reason', () => {
	expect(parseImport('not json')).toMatchObject({ kind: 'error' });
	expect(parseImport('{"hello":1}')).toMatchObject({ kind: 'error', message: expect.stringContaining("isn't a GradeSim backup") });
	expect(parseImport('{"source":"elbi-gradesim","gradesData":null}')).toMatchObject({ kind: 'error', message: expect.stringContaining('no grades') });
	expect(parseImport('{"student_grades":{"1251":{"values":"x"}}}')).toMatchObject({ kind: 'error' });
});

test('reads a saved plan and refuses a damaged one', () => {
	const plan = makePlanFile('BSCS', {
		gradesData: null,
		substitutions: {},
		customCourseStatus: { 'CMSC 12': 'passed' },
		plannerPins: { 'CMSC 21': 6080 },
		plannerPetitions: {},
		plannerOptions: { cap: 18, midyear: false, midyear9: false },
		whatif: { code: 'CMSC 21', mode: 'fail' }
	});
	expect(parseImport(JSON.stringify(plan))).toMatchObject({ kind: 'plan', plan: { program: 'BSCS' } });
	expect(parseImport(JSON.stringify({ ...plan, plannerOptions: { cap: 30 } }))).toMatchObject({ kind: 'error', message: expect.stringContaining('damaged') });
	expect(parseImport(JSON.stringify({ ...plan, program: 'NOPE' }))).toMatchObject({ kind: 'error', message: expect.stringContaining("doesn't have yet") });
	// A BulSU program code is a valid plan program too. Found by name so the
	// BSCpE rename doesn't break this, and not UPLB's BSCE (Civil Engineering).
	const bulsu = Object.values(BULSU_PROGRAMS).find((p) => p.majorCourses.length > 0)?.code ?? 'BSCpE';
	const bulsuPlan = { ...plan, program: bulsu };
	expect(parseImport(JSON.stringify(bulsuPlan))).toMatchObject({ kind: 'plan', plan: { program: bulsu } });
	expect(parseImport(JSON.stringify({ ...plan, version: 2 }))).toMatchObject({ kind: 'error', message: expect.stringContaining('newer') });
});

test('manual entry builds the same ALAB SMS shape', () => {
	let d = addCourse(null, 2025, 1, { code: 'cmsc  12', title: '', units: 3, grade: '1.50' }, 'm-1');
	d = addCourse(d, 2025, 1, { code: 'MATH 27', title: 'Calculus', units: 3, grade: '' }, 'm-2');
	d = addCourse(d, 2024, 2, { code: 'ARTS 1', title: 'Arts', units: 3, grade: '2.00' }, 'm-3');
	expect(Object.keys(d.student_grades).sort()).toEqual(['2024-2', '2025-1']);
	const parsed = parseAMISData(d);
	expect(parsed[0]).toMatchObject({ code: 'CMSC 12', title: 'CMSC 12', grade: '1.50', termLabel: '1st sem AY 2025-26' });
	expect(parsed.find((c) => c.code === 'MATH 27')!.grade).toBe('');
	d = setGrade(d, '2025-1', 'm-2', '2.25');
	expect(parseAMISData(d).find((c) => c.code === 'MATH 27')!.grade).toBe('2.25');
	d = removeCourse(d, '2024-2', 'm-3');
	expect(d.student_grades['2024-2']).toBeUndefined();
});
