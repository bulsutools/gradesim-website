// The student's real BulSU curriculum, captured live from ALAB SMS
// /enrollment/me by the extension and passed over as curriculumData in a
// backup or bridge payload. It builds a Program plus a per-student catalog,
// so plannerCourseList(), enrichCourses() and remainingRequirements() work
// unchanged. Ported from the extension's alab-curriculum.js.
//
// What the live data gives us: every subject's code, title, units, year/term
// slot, pass status, prerequisites (all required, AND) and corequisites.
// What it does not: GE/HK/NSTP/elective slot counts, tracks, specializations,
// or per-semester offering history. Those stay empty - the curriculum is
// authoritative, so no placeholder slots are generated.

import { isNonGwaCourseCode, type Program } from './curriculum.ts';
import type { ChecklistCourse, CatalogEntry } from './scheduler.ts';

/** The slim curriculum shape the extension stores (extension/src/alab-content.js slimCurriculum). */
export interface CurriculumData {
	program?: { id?: number | null; code?: string; name?: string; effective_academic_year?: string } | null;
	student?: { year_level?: number | null; academic_status?: string } | null;
	blocks: {
		year_level: number;
		term_number: number;
		subjects: {
			code?: string;
			title?: string;
			units?: number | null;
			is_elective?: boolean;
			status?: string;
			prerequisites?: { code?: string; passed?: boolean }[];
			corequisites?: { code?: string }[];
			offered_this_term?: boolean;
			offered_as?: (string | { code?: string })[];
		}[];
	}[];
}

// term_number 3 is the summer/midyear term.
export const TERM_SEM: Record<number, string> = { 1: '1', 2: '2', 3: 'midyear' };
const TERM_SEM_LABEL: Record<number, string> = { 1: '1s', 2: '2s', 3: 'midyear' };

/** Same normalization as scheduler's normCode, duplicated so this module has no import cycle. */
export function alabNorm(code: unknown): string {
	return String(code ?? '')
		.toUpperCase()
		.replace(/\s+/g, ' ')
		.replace(/\.$/, '')
		.trim();
}

type LiveRow = ChecklistCourse & { catalogSem: string | null };

/**
 * curriculumData.blocks[] -> checklist rows ({code,title,units,year,sem,prereqs})
 * plus a catalog entry per code ({units,title,catalogSem,pre,co}) carrying the
 * same requisites, since enrichCourses prefers catalog requisites when present.
 */
export function alabCourses(curriculumData: CurriculumData | null | undefined): { rows: LiveRow[]; catalog: Record<string, CatalogEntry> } {
	const rows: LiveRow[] = [];
	const catalog: Record<string, CatalogEntry> = {};
	const seen = new Set<string>();
	((curriculumData && curriculumData.blocks) || []).forEach((block) => {
		const year = block.year_level;
		const sem = TERM_SEM[block.term_number];
		if (!sem) return;
		(block.subjects || []).forEach((s) => {
			const code = alabNorm(s.code);
			if (!code || seen.has(code)) return;
			seen.add(code);
			const units = Number(s.units) || 0;
			const prereqs = (s.prerequisites || []).map((p) => alabNorm(p.code)).filter(Boolean);
			const co = (s.corequisites || []).map((c) => alabNorm(c.code)).filter((c) => c && c !== code);
			const catalogSem = TERM_SEM_LABEL[block.term_number] || null;
			rows.push({
				code: s.code!,
				title: s.title || '',
				units,
				year,
				sem,
				prereqs,
				catalogSem
			});
			catalog[code] = {
				units,
				title: s.title || '',
				catalogSem: catalogSem ?? undefined,
				pre: prereqs.map((p) => [p]),
				co
			};
		});
	});
	return { rows, catalog };
}

/**
 * A UPLB_PROGRAMS-shaped program built from the live curriculum. Every
 * checklist row is a real named subject; genericRequirement slots, tracks and
 * specializations stay empty because ALAB SMS already knows the exact list.
 * totalUnitsRequired counts only GWA courses, matching what calculateGWA's
 * passedUnits accumulates (PE/HK/NSTP rows stay in majorCourses but are
 * skipped there too).
 */
export function alabProgram(curriculumData: CurriculumData | null | undefined): Program | null {
	if (!curriculumData || !Array.isArray(curriculumData.blocks) || !curriculumData.blocks.length) return null;
	const { rows, catalog } = alabCourses(curriculumData);
	if (!rows.length) return null;
	const program = curriculumData.program || {};
	const name = program.name || 'ALAB SMS curriculum';
	return {
		code: 'ALAB',
		name,
		college: '',
		collegeName: '',
		available: true,
		live: true,
		curriculumCode: program.code || '',
		totalUnitsRequired: rows.filter((r) => !isNonGwaCourseCode(r.code)).reduce((sum, r) => sum + (Number(r.units) || 0), 0),
		geCoursesRequired: 0,
		hkCoursesRequired: 0,
		nstpCoursesRequired: 0,
		majorCourses: rows,
		requiredCodes: rows.map((r) => alabNorm(r.code)),
		catalog,
		curriculumData
	};
}
