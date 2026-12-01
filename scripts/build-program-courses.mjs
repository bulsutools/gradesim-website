// Regenerates static/program-courses.json — the file room-tba's planner
// fetches (see room-tba/src/lib/planner/program-courses.ts) to offer "courses
// in your program" chips. Shape: { <code>: { name, courses: [codes] } }.
// Only programs with a real checklist contribute courses; the rest are listed
// so the picker still finds their name.
// Run from the repo root: node scripts/build-program-courses.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const programs = JSON.parse(readFileSync('src/lib/data/programs-bulsu.json', 'utf8'));

const out = {};
for (const [code, p] of Object.entries(programs)) {
	out[code] = {
		name: p.name,
		courses: Array.isArray(p.majorCourses) ? p.majorCourses.map((c) => c.code).filter(Boolean) : []
	};
}

writeFileSync('static/program-courses.json', JSON.stringify(out));
const withCourses = Object.values(out).filter((p) => p.courses.length).length;
console.log(`${Object.keys(out).length} programs, ${withCourses} with course lists`);
