import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import {
	ALL_PROGRAMS,
	BULSU_CAMPUS_CODES,
	BULSU_PROGRAMS,
	COLLEGES,
	PROGRAMS,
	programsByCollege
} from './curriculum.ts';

const entries = Object.values(BULSU_PROGRAMS);
const available = entries.filter((p) => p.available).map((p) => p.code).sort();

// The one BulSU program with a real checklist. Its official code is BSCpE;
// the catalog JSON may still key it BSCE until the rename lands, and BSCE is
// also UPLB's BS Civil Engineering — so find it by name, not by key.
const flagship = entries.find((p) => /computer engineering/i.test(p.name));

test('every BulSU catalog entry is well formed', () => {
	for (const p of entries) {
		expect(p.code, 'code').toBeTruthy();
		expect(p.name.trim(), `${p.code} name`).not.toBe('');
		expect(p.collegeName.trim(), `${p.code} collegeName`).not.toBe('');
		expect(COLLEGES[p.college], `${p.code} college ${p.college}`).toBeTruthy();
		expect(Array.isArray(p.majorCourses), `${p.code} majorCourses`).toBe(true);
	}
});

test('only checked-off curricula are available', () => {
	// Snapshot of which programs ship a real checklist. Update deliberately.
	expect(available).toEqual([flagship!.code]);
	for (const p of entries.filter((x) => !x.available)) {
		expect(p.majorCourses, `${p.code} is coming soon but has courses`).toHaveLength(0);
	}
});

test('programsByCollege groups only catalog colleges, main before campuses', () => {
	const groups = programsByCollege();
	expect(groups.length).toBeGreaterThan(0);
	for (const g of groups) {
		expect(g.programs.length).toBeGreaterThan(0);
		for (const p of g.programs) expect(p.college).toBe(g.college);
		// Names sort within each group.
		const names = g.programs.map((p) => p.name);
		expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
	}
	// Every group comes from a college that has programs.
	const codes = new Set(entries.map((p) => p.college));
	expect(groups.map((g) => g.college).sort()).toEqual([...codes].sort());
	// Campus pseudo-colleges sort after every main college in COLLEGES order.
	const order = Object.keys(COLLEGES);
	const lastMain = Math.max(...order.filter((k) => !BULSU_CAMPUS_CODES.has(k)).map((k) => order.indexOf(k)));
	for (const g of groups) {
		if (BULSU_CAMPUS_CODES.has(g.college)) expect(order.indexOf(g.college)).toBeGreaterThan(lastMain);
	}
});

test('the flagship program keeps its real checklist', () => {
	expect(flagship).toBeTruthy();
	expect(flagship!.available).toBe(true);
	expect(flagship!.majorCourses.length).toBeGreaterThan(0);
	expect(flagship!.requiredCodes?.length).toBeGreaterThan(0);
});

test('every catalog code resolves through the shared lookups', () => {
	for (const p of entries) {
		expect(PROGRAMS[p.code]).toBe(p);
		expect(ALL_PROGRAMS[p.code]).toBe(p);
	}
	// UPLB codes still resolve for old plan files — and BulSU's Computer
	// Engineering must not be confused with UPLB's BS Civil Engineering.
	expect(ALL_PROGRAMS.BSCS?.name).toBeTruthy();
});

test('catalog covers the full BulSU source list', () => {
	const byCampus: Record<string, number> = {};
	for (const p of entries) {
		const campus = p.campus ?? 'main';
		byCampus[campus] = (byCampus[campus] ?? 0) + 1;
	}
	expect(byCampus).toEqual({
		main: 79,
		Bustos: 20,
		Meneses: 13,
		Sarmiento: 16,
		Hagonoy: 10,
		'San Rafael': 4
	});
	expect(BULSU_PROGRAMS['BC-BTE-HOMEEC']?.name).toBe('BTE Major Home Economics');
	expect(BULSU_PROGRAMS['SC-BEED']?.name).toBe('BS Elementary Education');
	expect(BULSU_PROGRAMS.BPA?.name).toBe('Bachelor of Public Administration');
	expect(BULSU_PROGRAMS.BSA?.collegeName).toBe('College of Business Education and Accountancy');
	expect(BULSU_PROGRAMS.BALM?.collegeName).toBe('College of Criminal Justice Education');
	expect(BULSU_PROGRAMS['SRC-BSPSY']?.college).toBe('SRC');
});

test('main-campus programs map to ALAB SMS program codes from the HAR catalog', () => {
	const mapped = entries.filter((p) => p.alabCode);
	expect(mapped).toHaveLength(76);
	for (const p of mapped) expect(p.alabProgramId, p.code).toBeGreaterThan(0);
	expect(BULSU_PROGRAMS.BSCpE).toMatchObject({
		alabCode: 'BSCPE',
		alabProgramId: 44,
		curriculumCode: 'BSCpE (Revised 2024)'
	});
	expect(
		entries
			.filter((p) => (p.campus ?? 'main') === 'main' && !p.alabCode)
			.map((p) => p.code)
			.sort()
	).toEqual(['BIT-ELEC', 'BSBA-ECO', 'BSBA-FM']);
	// External campuses were not in the campus_id=1 HAR capture yet.
	expect(entries.filter((p) => p.campus && p.campus !== 'main' && p.alabCode)).toHaveLength(0);
});

test('static program-courses index stays in sync with the catalog', () => {
	const index = JSON.parse(readFileSync('static/program-courses.json', 'utf8')) as Record<
		string,
		{ name: string; courses: string[] }
	>;
	expect(Object.keys(index).sort()).toEqual(Object.keys(BULSU_PROGRAMS).sort());
	for (const [code, p] of Object.entries(BULSU_PROGRAMS)) {
		expect(index[code].name, code).toBe(p.name);
		expect(index[code].courses, code).toEqual(p.majorCourses.map((c) => c.code).filter(Boolean));
	}
});
