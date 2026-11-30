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
