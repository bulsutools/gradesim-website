// Opens GradeSim with the grades packed into the link (see link.ts). An older
// browser saves them as a file instead.
const code = `(async () => {
	if (location.hostname !== 'alabsms.bulsu.edu.ph') return alert('Open ALAB SMS, log in, then tap this bookmark there.');
	const API = 'https://alabsms-server.bulsu.edu.ph/api/v1';
	let token = null;
	try {
		const tokenRes = await fetch(API + '/auth/refresh', {
			method: 'POST', credentials: 'include',
			headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: '{}'
		});
		if (tokenRes && tokenRes.ok) {
			const body = await tokenRes.json().catch(() => null);
			if (body && typeof body === 'object' && typeof body.accessToken === 'string' && body.accessToken) token = body.accessToken;
		}
	} catch (e) {}
	if (!token) return alert('Log in to ALAB SMS first, then tap this bookmark again.');
	const res = await fetch(API + '/students/me/grades', {
		credentials: 'include',
		headers: { Accept: 'application/json', Authorization: 'Bearer ' + token }
	}).catch(() => null);
	const data = res && res.ok ? await res.json() : null;
	if (!data || !data.data || !Array.isArray(data.data.terms)) return alert("ALAB SMS didn't send your grades. Log in again and retry.");
	const termKey = (term) => {
		const year = String(term && term.academic_year || '').slice(0, 4);
		const n = term && term.term_number;
		if (!/^\\d{4}$/.test(year) || ![1, 2, 3].includes(n)) return null;
		return '1' + year.slice(2) + n;
	};
	const terms = {};
	for (const entry of data.data.terms) {
		const term = entry.term || {};
		const key = termKey(term);
		if (!key || !Array.isArray(entry.records)) continue;
		terms[key] = {
			term: ((term.term || 'Term') + ' AY ' + (term.academic_year || '')).trim(),
			values: entry.records.map((r, i) => ({
				id: r.class_enrollment_id != null ? r.class_enrollment_id : key + ':' + ((r.subject && r.subject.id) != null ? r.subject.id : i),
				grade: r.grade_code != null ? r.grade_code : null,
				unit_taken: r.subject && r.subject.units != null ? String(r.subject.units) : '',
				section: r.section && r.section.name ? r.section.name : '',
				status: r.status || '',
				course: { course_code: r.subject && r.subject.code, title: r.subject && r.subject.title },
				grade_term: { term: term.term, ay: term.academic_year },
				include_in_gwa: r.include_in_gwa !== false,
				is_nstp: !!r.is_nstp
			}))
		};
	}
	const file = JSON.stringify({ source: 'elbi-gradesim', timestamp: new Date().toISOString(), gradesData: { student_grades: terms } });
	try {
		const packed = await new Response(new Blob([file]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer();
		let bin = '';
		new Uint8Array(packed).forEach((b) => (bin += String.fromCharCode(b)));
		location.href = 'https://gradesim.bulsu.tools/#d=' + btoa(bin).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
		return;
	} catch (e) {}
	const a = document.createElement('a');
	a.href = URL.createObjectURL(new Blob([file], { type: 'application/json' }));
	a.download = 'gradesim-alab.json';
	document.body.append(a);
	a.click();
	a.remove();
	if (confirm('Saved gradesim-alab.json. Open GradeSim to import it?')) location.href = 'https://gradesim.bulsu.tools/';
})();`;

export const BOOKMARKLET = 'javascript:' + encodeURIComponent(code.replace(/\s*\n\s*/g, ' '));
