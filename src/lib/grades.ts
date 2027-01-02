// Grades, GWA, honors and the what-if math, ported from the GradeSim extension
// popup (extension/src/popup.js). The popup mixed math with DOM writes; here the
// math is pure and the Svelte components render the results.

import { isGECourse, isNonGwaCourseCode, normalizeCourseCode, type Program } from './curriculum.ts';

/* ---------- ALAB SMS grades API shape ---------- */

export interface AmisGradeValue {
	id?: string | number;
	grade?: string | number | null;
	unit_taken?: string | number;
	section?: string;
	status?: string;
	course?: { course_code?: string; title?: string };
	grade_term?: { term?: string; ay?: string };
	/** The 4.00 a removal exam result replaced. */
	removalFrom?: string;
	/** ALAB SMS flags records that stay out of the GWA (false). */
	include_in_gwa?: boolean;
	is_nstp?: boolean;
}

export interface AmisTerm {
	term?: string;
	values: AmisGradeValue[];
}

export interface GradesData {
	student_grades: Record<string, AmisTerm>;
}

/* ---------- Terms ---------- */

export type SemNo = 1 | 2 | 3;

/**
 * Absolute term number: academic year start * 3 + (0 = 1st sem, 1 = 2nd,
 * 2 = midyear). ALAB SMS term ids are 1, a two digit year, then the term (1251
 * is AY 2025-26 1st sem and 1303 is the AY 2030-31 midyear). Terms added by
 * hand use "<year>-<term>" (2019-1).
 */
export function termKeyToAbs(key: string | number): number | null {
	let m = String(key).match(/^1(\d\d)([123])$/);
	if (m) return (2000 + Number(m[1])) * 3 + Number(m[2]) - 1;
	m = String(key).match(/^(\d{4})-([123])$/);
	if (m) return Number(m[1]) * 3 + Number(m[2]) - 1;
	return null;
}

export function manualTermKey(ayStart: number, sem: SemNo): string {
	return `${ayStart}-${sem}`;
}

const SEM_NAMES = ['1st sem', '2nd sem', 'Midyear'];
export const ayOfAbs = (abs: number) => {
	const ay = Math.floor(abs / 3);
	return `AY ${ay}-${String(ay + 1).slice(2)}`;
};
export const termNameOfAbs = (abs: number) => `${SEM_NAMES[abs % 3]} ${ayOfAbs(abs)}`;

export function termName(key: string, termData?: AmisTerm): string {
	const abs = termKeyToAbs(key);
	if (abs != null) return termNameOfAbs(abs);
	return typeof termData?.term === 'string' && termData.term ? termData.term : `Term ${key}`;
}

/** Term keys, newest first. Unknown ids keep their stored order, after known ones. */
export function sortedTermKeys(data: GradesData | null | undefined): string[] {
	const keys = Object.keys(data?.student_grades || {});
	return keys
		.map((k, i) => ({ k, i, abs: termKeyToAbs(k) }))
		.sort((a, b) => (b.abs ?? -1) - (a.abs ?? -1) || b.i - a.i)
		.map((x) => x.k);
}

/* ---------- Parsed courses ---------- */

export interface Course {
	id: string;
	termKey: string;
	termLabel: string;
	ay: string;
	code: string;
	title: string;
	units: number;
	grade: string;
	removalFrom?: string;
	/** ALAB SMS says this record stays out of the GWA (include_in_gwa=false). Absent means it counts. */
	includeInGwa?: boolean;
}

export const NON_NUMERIC_GRADES = ['S', 'U', 'INC', 'DRP', 'UD', 'W', 'P', 'DFG'];
/** NSTP, HK and PE aren't in the GWA. PEd and similar codes are. */
export const isPrefixExcluded = isNonGwaCourseCode;

export const gradeText = (g: unknown) => String(g ?? '').toUpperCase().trim();

/** Numeric grade between 1 and 5, or null. ALAB's FDA counts as 5.00. */
export function numericGrade(g: unknown): number | null {
	const s = gradeText(g);
	if (s === 'FDA') return 5;
	if (NON_NUMERIC_GRADES.includes(s)) return null;
	const n = parseFloat(s);
	return Number.isNaN(n) || n < 1 || n > 5 ? null : n;
}

/** Course id the way the extension builds it, so exclusions carry over between the two. */
export const valueId = (v: AmisGradeValue, termKey: string) =>
	String(v.id || `${v.course?.course_code || 'Unknown'}-${termKey}`);

/** Flatten the ALAB SMS structure into one row per course attempt. */
export function parseAMISData(data: GradesData | null | undefined): Course[] {
	const courses: Course[] = [];
	if (!data || !data.student_grades) return courses;
	for (const termKey of sortedTermKeys(data)) {
		const termData = data.student_grades[termKey];
		if (!termData || !Array.isArray(termData.values)) continue;
		const abs = termKeyToAbs(termKey);
		for (const v of termData.values) {
			const code = v.course?.course_code || 'Unknown';
			courses.push({
				id: valueId(v, termKey),
				termKey,
				termLabel: termName(termKey, termData),
				ay: abs != null ? ayOfAbs(abs) : v.grade_term?.ay ? `AY ${v.grade_term.ay}` : 'Unknown year',
				code,
				title: v.course?.title || 'Unknown',
				units: parseInt(String(v.unit_taken ?? '')) || 0,
				grade: gradeText(v.grade),
				removalFrom: v.removalFrom,
				includeInGwa: v.include_in_gwa !== false
			});
		}
	}
	return courses;
}

export interface Completed {
	code: string;
	title: string;
	units: number;
	grade: number | 'S';
}

export interface GwaResult {
	gwa: number;
	totalUnits: number;
	/** Units with a passing grade (1.00 to 3.00). A 4.00 or 5.00 is in the GWA but not passed. */
	passedUnits: number;
	totalCourses: number;
	completedCourses: Completed[];
	excludedUnits: number;
	excludedCount: number;
}

/**
 * A special problem (190) or thesis (200) is enlisted in parts. The early units get an S,
 * and the final grade then counts for all of them. Returns that grade for the S row, or null.
 */
export function carriedGrade(course: Course, courses: Course[]): number | null {
	if (course.grade !== 'S' || !/ (190|200[A-Z]?)$/i.test(normalizeCourseCode(course.code))) return null;
	const final = courses.map((c) => (c.code === course.code ? numericGrade(c.grade) : null)).find((g) => g != null && g <= 3);
	return final ?? null;
}

/**
 * Weighted GWA. NSTP, HK and PE never count. Non-numeric grades are shown but
 * skipped; S still counts as passed. Courses the student excluded (shiftees)
 * are tallied separately.
 */
export function calculateGWA(courses: Course[], excludedIds: Set<string> = new Set()): GwaResult {
	let weighted = 0;
	let totalUnits = 0;
	let passedUnits = 0;
	let totalCourses = 0;
	let excludedUnits = 0;
	let excludedCount = 0;
	const completedCourses: Completed[] = [];

	courses.forEach((course) => {
		if (isPrefixExcluded(course.code)) return;
		// ALAB SMS flags records that stay out of the GWA (include_in_gwa=false).
		if (course.includeInGwa === false) return;
		// A 1-unit thesis sem extends the work and adds no credit.
		const units = course.units === 1 && / 200[A-Z]?$/i.test(normalizeCourseCode(course.code)) ? 0 : course.units || 0;
		const carried = carriedGrade(course, courses);
		if (carried == null && NON_NUMERIC_GRADES.includes(course.grade)) {
			if (course.grade === 'S') completedCourses.push({ code: course.code, title: course.title, units, grade: 'S' });
			return;
		}
		const grade = carried ?? numericGrade(course.grade);
		if (grade == null || units === 0) return;
		if (excludedIds.has(course.id)) {
			excludedUnits += units;
			excludedCount++;
			return;
		}
		weighted += grade * units;
		totalUnits += units;
		totalCourses++;
		// A 4.00 or 5.00 counts in the GWA but doesn't complete the course.
		if (grade <= 3) {
			passedUnits += units;
			completedCourses.push({ code: course.code, title: course.title, units, grade });
		}
	});

	return {
		gwa: totalUnits > 0 ? weighted / totalUnits : 0,
		totalUnits,
		passedUnits,
		totalCourses,
		completedCourses,
		excludedUnits,
		excludedCount
	};
}

/** GWA of one term or year, skipping excluded courses, and whether it has a 5.00, 4.00, INC, FDA or a grade above 2.00. */
export function groupGWA(courses: Course[], excludedIds: Set<string> = new Set()) {
	let weighted = 0;
	let totalUnits = 0;
	let hasFailOrInc = false;
	let hasGradeAboveTwo = false;
	courses.forEach((c) => {
		if (excludedIds.has(c.id)) return;
		const g = numericGrade(c.grade);
		if (c.grade === 'INC' || c.grade === 'UD' || (g != null && g > 3)) hasFailOrInc = true;
		if (g != null && g > 2) hasGradeAboveTwo = true;
		if (c.includeInGwa === false) return;
		if (isPrefixExcluded(c.code)) return;
		if (g == null || !c.units) return;
		weighted += g * c.units;
		totalUnits += c.units;
	});
	return { gwa: totalUnits > 0 ? weighted / totalUnits : 0, totalUnits, hasFailOrInc, hasGradeAboveTwo };
}

/** Terms with a failing or INC grade in HK or NSTP. Those stay out of the GWA, but a scholar list still needs them passed. */
export function scholarHolds(courses: Course[]): Set<string> {
	return new Set(
		courses.filter((c) => isPrefixExcluded(c.code) && (c.grade === 'INC' || (numericGrade(c.grade) ?? 0) > 3)).map((c) => c.termKey)
	);
}

export interface Group {
	key: string;
	label: string;
	courses: Course[];
}

/** Group by term or by academic year, newest first. NSTP, HK and PE are left out like the popup did. */
export function groupCourses(courses: Course[], by: 'term' | 'year'): Group[] {
	const groups = new Map<string, Group>();
	courses.forEach((c) => {
		if (isPrefixExcluded(c.code)) return;
		const key = by === 'term' ? c.termKey : c.ay;
		if (!groups.has(key)) groups.set(key, { key, label: by === 'term' ? c.termLabel : c.ay, courses: [] });
		groups.get(key)!.courses.push(c);
	});
	return Array.from(groups.values()); // courses arrive newest term first
}

/* ---------- Honors ---------- */

// Latin honors only. Honor Roll isn't a Latin honor, so it isn't a target or a badge.
export const HONORS = [
	{ key: 'summa', name: 'Summa cum laude', max: 1.2 },
	{ key: 'magna', name: 'Magna cum laude', max: 1.45 },
	{ key: 'cum', name: 'Cum laude', max: 1.75 }
] as const;

/** Any grade that breaks BulSU's "at least 2.00 in all subjects" rule (includes failing/INC/FDA). */
export function hasGradeBelowHonorFloor(courses: Course[]): boolean {
	return courses.some((c) => {
		const g = numericGrade(c.grade);
		return c.grade === 'INC' || c.grade === 'UD' || (g != null && g > 2);
	});
}

/** The honor track for a GWA. None with zero graded units, or a grade lower than 2.00. */
export function honorFor(gwa: number, totalUnits: number, courses?: Course[]) {
	if (!totalUnits || !(gwa > 0)) return null;
	if (courses && hasGradeBelowHonorFloor(courses)) return null;
	return HONORS.find((h) => gwa <= h.max) ?? null;
}

/** Sems before the latest with under 15 academic units, midyears left out. Latin honors need 15 a sem unless the college accepts the reason. */
export function lightSems(courses: Course[]) {
	const sems = new Map<string, { label: string; abs: number; units: number }>();
	courses.forEach((c) => {
		const abs = termKeyToAbs(c.termKey);
		if (abs == null || abs % 3 === 2 || isPrefixExcluded(c.code) || ['DRP', 'W'].includes(gradeText(c.grade))) return;
		const sem = sems.get(c.termKey) ?? { label: c.termLabel, abs, units: 0 };
		sem.units += c.units || 0;
		sems.set(c.termKey, sem);
	});
	return [...sems.values()].sort((a, b) => a.abs - b.abs).slice(0, -1).filter((s) => s.units < 15);
}

/**
 * Scholastic standing after the latest regular sem, from the BulSU Student
 * Handbook (Academic Delinquency): counts failing subjects rather than unit
 * share. 1 failing subject = warning; 2 dropped/failed = can't take requisites
 * next sem; 3+ but <50% = probation; 50-75% = suggested shift; >75% =
 * disqualified. A student on probation who fails/drops 2 more is dropped or
 * disqualified. Midyears and 4.00 still open for removal are left out.
 */
export function standingFor(courses: Course[]) {
	const sems = new Map<
		string,
		{ label: string; abs: number; total: number; failed: number; dropped: number; hasFinal: boolean }
	>();
	courses.forEach((c) => {
		const abs = termKeyToAbs(c.termKey);
		if (abs == null || abs % 3 === 2) return;
		const raw = gradeText(c.grade);
		const g = numericGrade(c.grade);
		const isDropped = raw === 'DRP' || raw === 'D';
		const isFailed = raw === 'FDA' || raw === 'UD' || (g != null && g > 3 && g !== 4);
		const isPassingNumeric = g != null && g <= 3;
		const isPassingNonNumeric = raw === 'S' || raw === 'P';
		const hasFinal = isFailed || isDropped || isPassingNumeric || isPassingNonNumeric;
		const sem =
			sems.get(c.termKey) ?? { label: c.termLabel, abs, total: 0, failed: 0, dropped: 0, hasFinal: false };
		sem.total += 1;
		if (isDropped) sem.dropped += 1;
		else if (isFailed) sem.failed += 1;
		if (hasFinal) sem.hasFinal = true;
		sems.set(c.termKey, sem);
	});
	const ordered = [...sems.values()]
		.filter((s) => s.total > 0 && s.hasFinal)
		.sort((a, b) => a.abs - b.abs);
	const last = ordered.at(-1);
	if (!last) return null;
	const prev = ordered.at(-2);
	const prevProbation = prev ? prev.failed >= 3 && prev.failed / prev.total < 0.5 : false;
	const share = last.failed / last.total;
	const droppedOrFailed = last.failed + last.dropped;
	let level: 'warning' | 'restricted' | 'probation' | 'dropped' | 'barred' | null = null;
	let reason:
		| 'single-fail'
		| 'two-dropped-failed'
		| 'probation'
		| 'share-50-75'
		| 'share-over-75'
		| 'probation-escalation'
		| 'probation-barred'
		| null = null;
	if (last.failed > 0 && share > 0.75) {
		level = 'barred';
		reason = 'share-over-75';
	} else if (prevProbation && droppedOrFailed >= 2) {
		if (share >= 0.5) {
			level = 'barred';
			reason = 'probation-barred';
		} else {
			level = 'dropped';
			reason = 'probation-escalation';
		}
	} else if (last.failed >= 2 && share >= 0.5) {
		level = 'dropped';
		reason = 'share-50-75';
	} else if (last.failed >= 3) {
		level = 'probation';
		reason = 'probation';
	} else if (droppedOrFailed >= 2) {
		level = 'restricted';
		reason = 'two-dropped-failed';
	} else if (last.failed >= 1) {
		level = 'warning';
		reason = 'single-fail';
	}
	return level ? { ...last, low: last.failed, units: last.total, level, reason } : null;
}

/** BulSU Gold Gear lists for one term: President's List 1.00-1.20, Dean's List 1.21-1.75.
 * Needs >=15 academic units, no failing/INC and no grade lower than 2.00 in any subject. */
export function scholarFor(group: ReturnType<typeof groupGWA>, termCourses?: Course[]): string | null {
	if (!(group.gwa > 0) || group.totalUnits < 15 || group.hasFailOrInc) return null;
	if (termCourses ? hasGradeBelowHonorFloor(termCourses) : group.hasGradeAboveTwo) return null;
	if (group.gwa <= 1.2) return "President's List";
	if (group.gwa <= 1.75) return "Dean's List";
	return null;
}

export type GradeTone = 'excellent' | 'good' | 'passing' | 'failed' | 'satisfactory' | 'other';

export function gradeTone(grade: string): GradeTone {
	if (grade === 'S' || grade === 'P') return 'satisfactory';
	if (grade === 'U' || grade === 'F' || grade === 'FDA' || grade === 'UD') return 'failed';
	const n = numericGrade(grade);
	if (n == null) return 'other';
	if (n <= 1.5) return 'excellent';
	if (n <= 2.0) return 'good';
	if (n >= 5) return 'failed';
	return n > 3 ? 'other' : 'passing';
}

export const formatGrade = (grade: string) => {
	if (grade === 'FDA' || grade === 'UD') return grade;
	const n = numericGrade(grade);
	return n == null ? grade || 'No grade' : n.toFixed(2);
};

/* ---------- Substitutions ---------- */

const up = (s: string) => s.toUpperCase().trim();

/** Passed courses that can stand in for a required course: not required, not a GE, not already used. */
export function substituteOptions(program: Program, completed: Completed[], substitutions: Record<string, string>): Completed[] {
	const requiredSet = new Set((program.requiredCodes || []).map(up));
	const takenAsSub = new Set(Object.values(substitutions).map(up));
	return completed
		.filter((c) => !requiredSet.has(up(c.code)) && !isGECourse(c.code, c.title) && !takenAsSub.has(up(c.code)))
		.sort((a, b) => a.code.localeCompare(b.code));
}

/* ---------- Catalog lookups for manual entry ---------- */

export interface CourseOption {
	code: string;
	title: string;
	units: number;
}

/** Every course code we know, from the catalog plus the program checklists. */
export function courseOptions(programs: Program[]): CourseOption[] {
	const map = new Map<string, CourseOption>();
	programs.forEach((p) =>
		p.majorCourses.forEach((c) => {
			const code = up(c.code);
			if (!map.has(code) && /^[A-Z]{2,6} \d/.test(code)) map.set(code, { code, title: c.title || '', units: Number(c.units) || 3 });
		})
	);
	return Array.from(map.values()).sort((a, b) => a.code.localeCompare(b.code, 'en', { numeric: true }));
}
