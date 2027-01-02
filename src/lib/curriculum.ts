// UPLB curriculum data and helpers, ported from the GradeSim extension
// (extension/src/curriculum.js). The extension kept a "current program" global;
// here every helper takes the program explicitly.

import { UPLB_CATALOG } from './catalog.ts';
import bulsuProgramsJson from './data/programs-bulsu.json';
import programsJson from './data/programs.json';
import type { CatalogEntry, ChecklistCourse } from './scheduler.ts';

export interface Track {
	name: string;
	code: string;
	freeElectiveUnits: number;
	majorElectiveUnits?: number;
}

/** Courses from one pool of a specialization fill these MAJ slots, one each. */
export interface SpecializationPool {
	name: string;
	slots: string[];
	courses: string[];
}

/** A field of specialization or track the catalog lists for a program. */
export interface Specialization {
	name: string;
	source: string;
	note?: string;
	pools?: SpecializationPool[];
	/** Full checklist rows the specialization adds. A row with a slot replaces that MAJ slot. */
	courses?: (ChecklistCourse & { slot?: string })[];
}

export interface Program {
	code: string;
	name: string;
	college: string;
	collegeName: string;
	/** BulSU campus the program sits on; absent means the main campus. */
	campus?: string;
	available: boolean;
	totalUnitsRequired?: number;
	geCoursesRequired?: number;
	hkCoursesRequired?: number;
	nstpCoursesRequired?: number;
	tracks?: Record<string, Track> | null;
	defaultTrack?: string;
	specializations?: Record<string, Specialization>;
	majorCourses: ChecklistCourse[];
	requiredCodes?: string[];
	/** Built from live ALAB SMS curriculumData; not in PROGRAMS/ALL_PROGRAMS. */
	live?: boolean;
	/** The curriculum code ALAB SMS reported (e.g. "BSCpE (Revised 2024)"). */
	curriculumCode?: string;
	/** ALAB SMS program code from /api/v1/academic/programs (main campus so far). */
	alabCode?: string;
	/** ALAB SMS numeric program id from the same endpoint. */
	alabProgramId?: number;
	/** A per-student catalog (live programs) replacing UPLB_CATALOG for this program. */
	catalog?: Record<string, CatalogEntry>;
	/** The raw ALAB SMS curriculum this program was built from; plan files embed it. */
	curriculumData?: unknown;
}

export const UPLB_PROGRAMS = programsJson as unknown as Record<string, Program>;
export const BULSU_PROGRAMS = bulsuProgramsJson as unknown as Record<string, Program>;

/**
 * Programs the app offers. BulSU curricula come from ALAB SMS program data
 * (see data/programs-bulsu.json); UPLB_PROGRAMS stays for the test suite and
 * the planner's plan-file checks.
 */
export const PROGRAMS: Record<string, Program> = { ...BULSU_PROGRAMS };

/**
 * Every program code the app knows: the BulSU catalog plus the UPLB set kept
 * for old plan files and tests. BulSU codes win on a collision.
 */
export const ALL_PROGRAMS: Record<string, Program> = { ...UPLB_PROGRAMS, ...PROGRAMS };

/** Stands in when no program is picked, so the UI can say "no checklist yet". */
export const PLACEHOLDER_PROGRAM: Program = {
	code: '',
	name: 'your program',
	college: '',
	collegeName: '',
	available: false,
	majorCourses: []
};

export const DEFAULT_PROGRAM = '';

export const COLLEGES: Record<string, string> = {
	// UPLB colleges, kept so old plan files still resolve names. No BulSU code
	// below collides with a different UPLB college name.
	CAS: 'College of Arts and Sciences',
	CAFS: 'College of Agriculture and Food Science',
	CDC: 'College of Development Communication',
	CEAT: 'College of Engineering and Agro-Industrial Technology',
	CEM: 'College of Economics and Management',
	CFNR: 'College of Forestry and Natural Resources',
	CHE: 'College of Human Ecology',
	CVM: 'College of Veterinary Medicine',
	// BulSU main-campus colleges, in picker order.
	CAFA: 'College of Architecture and Fine Arts',
	CAL: 'College of Arts and Letters',
	CBEA: 'College of Business Education and Accountancy',
	CCJE: 'College of Criminal Justice Education',
	CHTM: 'College of Hospitality and Tourism Management',
	CICT: 'College of Information and Communications Technology',
	CIT: 'College of Industrial Technology',
	CLAW: 'College of Law',
	CN: 'College of Nursing',
	COE: 'College of Engineering',
	CPTED: 'College of Professional Teacher Education',
	CS: 'College of Science',
	CSER: 'College of Sports, Exercise and Recreation',
	CSSP: 'College of Social Sciences and Philosophy',
	GS: 'Graduate School',
	// BulSU external campuses, after every main college so pickers list main first.
	BUSTOS: 'Bustos Campus',
	MEN: 'Meneses Campus',
	SAR: 'Sarmiento Campus',
	HAG: 'Hagonoy Campus',
	SRC: 'San Rafael Campus'
};

/** College codes that are BulSU external campuses, not real colleges. */
export const BULSU_CAMPUS_CODES = new Set(['BUSTOS', 'MEN', 'SAR', 'HAG', 'SRC']);

/** Programs grouped by college, names sorted, for the program picker. Programs with available false show as coming soon. */
export function programsByCollege(): { college: string; name: string; programs: Program[] }[] {
	return Object.entries(COLLEGES)
		.map(([college, name]) => ({
			college,
			name,
			programs: Object.values(PROGRAMS)
				.filter((p) => p.college === college)
				.sort((a, b) => a.name.localeCompare(b.name))
		}))
		.filter((g) => g.programs.length);
}

const NON_GWA_PREFIXES = ['NSTP', 'HK', 'PE'];
const KNOWN_GE_CODES = new Set([
	// BulSU general education codes
	'MMW 101',
	'UTS 101',
	'PAL 101',
	'TCW 101',
	'AAP 101',
	'SSP 101D',
	'SSP 101D*',
	'RLW 101',
	'ETH 101',
	'PCM 101',
	'STS 101',
	'RPH-101',
	// Upstream UPLB GE codes (kept for UPLB test fixtures/plan files)
	'ARTS 1',
	'COMM 10',
	'ETHICS 1',
	'HIST 1',
	'HUM 3',
	'KAS 1',
	'KAS 1/HIST 1',
	'MATH 10',
	'PHILARTS 1',
	'PHLO 1',
	'PI 10',
	'SAS 1',
	'SCIENCE 10',
	'SOSC 3',
	'STS 1',
	'WIKA 1'
]);

export function normalizeCourseCode(code: unknown): string {
	return String(code ?? '')
		.toUpperCase()
		.replace(/\s+/g, ' ')
		.trim();
}

export function isNonGwaCourseCode(courseCode: string): boolean {
	const code = normalizeCourseCode(courseCode);
	// BulSU writes PE/NSTP codes both ways ("PE 10", "PE13"); the lookahead
	// catches a digit or dash right after the prefix, \b alone misses "PE13".
	// PEd and similar majors aren't caught: E isn't followed by space/digit/dash.
	return NON_GWA_PREFIXES.some((prefix) => new RegExp(`^${prefix}(?=$|[\\s\\d-])`).test(code));
}

export function isGECourse(courseCode: string, courseTitle?: string): boolean {
	if (courseTitle === undefined) {
		courseTitle = courseCode;
		courseCode = '';
	}
	const code = normalizeCourseCode(courseCode);
	const title = String(courseTitle || '').toUpperCase();
	return (
		KNOWN_GE_CODES.has(code) ||
		code === 'GE' ||
		/^GE\s*\d*$/.test(code) ||
		code.includes('GE ELECTIVE') ||
		title.trim().startsWith('(GE)') ||
		/\bGE\s*(ELECTIVE|COURSE|\d)\b/.test(title) ||
		/\bGENERAL EDUCATION\b/.test(title)
	);
}

function defaultSlot(index: number) {
	return { year: Math.floor(index / 2) + 1, sem: index % 2 === 0 ? '1' : '2' };
}

type Slim = Pick<Program, 'majorCourses' | 'geCoursesRequired' | 'hkCoursesRequired' | 'nstpCoursesRequired'>;

export function genericRequirementCourses(program: Partial<Slim> | null | undefined): ChecklistCourse[] {
	const existing = program?.majorCourses || [];
	const countExisting = (predicate: (c: ChecklistCourse) => boolean) => existing.filter(predicate).length;
	const courses: ChecklistCourse[] = [];
	const slots = (
		kind: 'ge' | 'nstp',
		have: number,
		need: number,
		code: string,
		title: string,
		units: number
	) => {
		for (let i = have; i < need; i++) {
			courses.push({ code: `${code} ${i + 1}`, title, units, ...defaultSlot(i), prereqs: [], genericRequirement: kind });
		}
	};
	slots(
		'ge',
		countExisting((c) => isGECourse(c.code, c.title)),
		program?.geCoursesRequired == null ? 9 : program.geCoursesRequired,
		'GE',
		'General Education',
		3
	);
	// HK 11 comes first, then HK 12 once per activity.
	const hkRequired = program?.hkCoursesRequired == null ? 2 : program.hkCoursesRequired;
	for (let i = countExisting((c) => /^(HK|PE)\b/.test(normalizeCourseCode(c.code))); i < hkRequired; i++) {
		courses.push({
			code: i === 0 ? 'HK 11' : i === 1 ? 'HK 12' : `HK 12 (${i})`,
			title: i === 0 ? 'Wellness and Basic Injury Management' : 'Human Kinetics Activities',
			units: 2,
			...defaultSlot(i),
			prereqs: [],
			genericRequirement: 'hk',
			...(i === 0 && { allow: ['HK 11', 'PE 1'] })
		});
	}
	slots(
		'nstp',
		countExisting((c) => normalizeCourseCode(c.code).startsWith('NSTP')),
		program?.nstpCoursesRequired == null ? 2 : program.nstpCoursesRequired,
		'NSTP',
		'National Service Training Program',
		3
	);
	return courses;
}

type WithTracks = Partial<Slim> & Pick<Program, 'tracks' | 'defaultTrack'>;

/** A known track key, else the program's default, else its first track. */
export function resolveTrack(program: WithTracks | null | undefined, track?: string | null): string | null {
	const tracks = program?.tracks;
	if (!tracks) return null;
	if (track && tracks[track]) return track;
	return program.defaultTrack || Object.keys(tracks)[0];
}

/**
 * Required courses for one track. Students take the SP course (CMSC 190) or the
 * thesis course (CMSC 200), never both, so the other track's course is dropped
 * whether or not the checklist row carries a track tag.
 */
export function trackCourses(program: WithTracks | null | undefined, track?: string | null): ChecklistCourse[] {
	const chosen = resolveTrack(program, track);
	const otherCodes = new Set(
		Object.entries(program?.tracks || {})
			.filter(([key]) => key !== chosen)
			.map(([, t]) => normalizeCourseCode(t.code))
	);
	return (program?.majorCourses || []).filter(
		(c) => !(c.track && chosen && c.track !== chosen) && !otherCodes.has(normalizeCourseCode(c.code))
	);
}

/** Free elective slots for the track (CMSC 190 is 18 units, CMSC 200 is 15), 3 units each, hinted into 3rd and 4th year. */
export function freeElectiveCourses(program: WithTracks | null | undefined, track?: string | null): ChecklistCourse[] {
	if (!program?.tracks) return [];
	const courses: ChecklistCourse[] = [];
	for (let left = getFreeElectiveUnits(program, track), i = 0; left > 0; left -= 3, i++) {
		courses.push({
			code: `FE ${i + 1}`,
			title: 'Free Elective',
			units: Math.min(3, left),
			...defaultSlot(4 + (i % 4)),
			prereqs: [],
			genericRequirement: 'elective'
		});
	}
	return courses;
}

/** A known specialization key for the program, else null. */
export function resolveSpecialization(program: Pick<Program, 'specializations'> | null | undefined, key?: string | null): string | null {
	return key && program?.specializations?.[key] ? key : null;
}

/**
 * A specialization fills the program's MAJ slots from its pools. A pool with
 * one course per slot puts those courses in the slots. A pool with more
 * courses than slots keeps the slots and lists the courses as options.
 * Its courses are full rows it adds, or puts in a slot when the row names one.
 */
export function applySpecialization(
	rows: ChecklistCourse[],
	program: Pick<Program, 'specializations'> | null | undefined,
	key?: string | null
): ChecklistCourse[] {
	const spec = key ? program?.specializations?.[key] : undefined;
	if (!spec) return rows;
	const bySlot = new Map<string, { pool: SpecializationPool; i: number }>();
	(spec.pools || []).forEach((pool) => pool.slots.forEach((slot, i) => bySlot.set(slot, { pool, i })));
	const toRow = (c: ChecklistCourse & { slot?: string }): ChecklistCourse => {
		const course = { prereqs: [], ...c };
		delete course.slot;
		return course;
	};
	const fixed = new Map((spec.courses || []).filter((c) => c.slot).map((c) => [c.slot!, toRow(c)]));
	return rows
		.map((row) => {
			if (fixed.has(row.code)) return fixed.get(row.code)!;
			const hit = bySlot.get(row.code);
			if (!hit) return row;
			const { pool, i } = hit;
			// Title, prerequisites and offerings come from the catalog.
			if (pool.courses.length === pool.slots.length) {
				return { code: pool.courses[i], title: '', units: row.units, year: row.year, sem: row.sem, prereqs: [] };
			}
			return { ...row, title: `${pool.name}, ${spec.name}`, options: pool.courses };
		})
		.concat((spec.courses || []).filter((c) => !c.slot).map(toRow));
}

export function getPlannerCourses(
	program: (WithTracks & Pick<Program, 'specializations'>) | null | undefined,
	track?: string | null,
	specialization?: string | null
): ChecklistCourse[] {
	return [
		...applySpecialization(trackCourses(program, track), program, specialization),
		...genericRequirementCourses(program),
		...freeElectiveCourses(program, track)
	];
}

type Done = { code?: string; courseCode?: string; title?: string; courseTitle?: string };

export function getCompletedRequirementSlotCodes(
	completedCourses: Done[] | null | undefined,
	program: Partial<Slim> | null | undefined
): Set<string> {
	const slots = genericRequirementCourses(program);
	const done = new Set<string>();
	type Kind = 'ge' | 'hk' | 'nstp';
	const counts: Record<Kind, number> = { ge: 0, hk: 0, nstp: 0 };
	const existingDone: Record<Kind, number> = { ge: 0, hk: 0, nstp: 0 };
	const existing: Record<Kind, Set<string>> = { ge: new Set(), hk: new Set(), nstp: new Set() };

	(program?.majorCourses || []).forEach((course) => {
		const code = normalizeCourseCode(course.code);
		if (isGECourse(code, course.title)) existing.ge.add(code);
		else if (/^(HK|PE)\b/.test(code)) existing.hk.add(code);
		else if (code.startsWith('NSTP')) existing.nstp.add(code);
	});

	(completedCourses || []).forEach((course) => {
		const code = normalizeCourseCode(course.code || course.courseCode);
		const title = course.title || course.courseTitle || '';
		let kind: Kind | null = null;
		if (isGECourse(code, title)) kind = 'ge';
		else if (/^(HK|PE)\b/.test(code)) kind = 'hk';
		else if (code.startsWith('NSTP')) kind = 'nstp';
		if (!kind) return;
		counts[kind]++;
		if (existing[kind].has(code)) existingDone[kind]++;
	});

	(['ge', 'hk', 'nstp'] as Kind[]).forEach((type) => {
		slots
			.filter((course) => course.genericRequirement === type)
			.slice(0, Math.max(0, counts[type] - existingDone[type]))
			.forEach((course) => done.add(normalizeCourseCode(course.code)));
	});

	return done;
}

/**
 * The student's track (SP or thesis) from ALAB SMS rows. Any enrollment counts,
 * including the course being taken now (no grade yet) and a failed attempt.
 * Only a drop or withdrawal doesn't.
 */
export function detectTrack(
	program: Pick<Program, 'tracks'> | null | undefined,
	courses: { code?: string; courseCode?: string; grade?: unknown }[]
): string | null {
	if (!program?.tracks) return null;
	const codes = (courses || [])
		.filter((c) => !['DRP', 'W'].includes(String(c.grade ?? '').toUpperCase().trim()))
		.map((c) => normalizeCourseCode(c.code || c.courseCode));
	// Longest code first, so AAE 200A isn't mistaken for AAE 200.
	const tracks = Object.entries(program.tracks).sort(([, a], [, b]) => b.code.length - a.code.length);
	for (const [key, track] of tracks) {
		const trackCode = normalizeCourseCode(track.code);
		if (codes.some((code) => code.startsWith(trackCode))) return key;
	}
	return null;
}

export function getFreeElectiveUnits(program: WithTracks | null | undefined, track?: string | null): number {
	if (!program?.tracks) return 15;
	return program.tracks[resolveTrack(program, track)!]?.freeElectiveUnits ?? 15;
}

export function countCompletedGE(completedCourses: Done[]): number {
	return completedCourses.filter((c) => isGECourse(c.code || c.courseCode || '', c.title || c.courseTitle || ''))
		.length;
}

/**
 * How far the planner can trust a program's data, for a rough guide notice.
 * prereqShare is the share of named courses with prerequisites from the
 * checklist or the catalog. Under 30% means the plan mostly ignores course order.
 */
export function getProgramDataQuality(programCode: string, catalog?: Record<string, CatalogEntry>, program?: Program) {
	const p = program ?? ALL_PROGRAMS[programCode];
	const cat = catalog ?? p?.catalog ?? (p && UPLB_PROGRAMS[p.code] ? UPLB_CATALOG : {});
	if (!p) return { confident: false, prereqShare: 0, reasons: ["This program isn't in GradeSim yet."] };
	const named = (p.majorCourses || []).filter((c) => !c.genericRequirement);
	const withPrereqs = named.filter((c) => {
		const entry = cat[normalizeCourseCode(c.code)];
		return (c.prereqs || []).length > 0 || !!(entry && (entry.pre || entry.co || entry.standing));
	});
	const prereqShare = named.length ? withPrereqs.length / named.length : 0;
	const reasons: string[] = [];
	if (!p.available) reasons.push('The checklist for this program is incomplete, so the plan may miss courses.');
	if (prereqShare < 0.3)
		reasons.push(
			`Only ${Math.round(prereqShare * 100)}% of courses have known prerequisites, so the plan may put courses in the wrong order.`
		);
	return { confident: reasons.length === 0, prereqShare, reasons };
}

/**
 * Each program's course codes, kept for the test suite. An elective entry is
 * a course code or a subject such as MATH, which stands for every course of
 * that subject.
 */
export function programCourses() {
	const base = (code: string) => normalizeCourseCode(code).replace(/ \(\d+\)$/, '');
	const uniq = (codes: string[]) => [...new Set(codes.map(base))].sort();
	return Object.fromEntries(
		Object.values(UPLB_PROGRAMS).map((p) => [
			p.code,
			{
				name: p.name,
				courses: uniq(p.majorCourses.filter((c) => !c.genericRequirement).flatMap((c) => [c.code, ...(c.alt ?? [])])),
				electives: uniq(p.majorCourses.flatMap((c) => c.allow ?? [])),
				specializations: Object.fromEntries(
					Object.entries(p.specializations ?? {}).map(([key, s]) => [
						key,
						{ name: s.name, courses: uniq([...(s.pools ?? []).flatMap((pool) => pool.courses), ...(s.courses ?? []).map((c) => c.code)]) }
					])
				)
			}
		])
	);
}
