import { expect, test } from 'vitest';
import { BOOKMARKLET } from './bookmarklet.ts';

test('bookmarklet uses the ALAB SMS API flow, not UPLB AMIS', () => {
	const code = decodeURIComponent(BOOKMARKLET.replace(/^javascript:/, ''));
	expect(code).toContain('alabsms.bulsu.edu.ph');
	expect(code).toContain('https://alabsms-server.bulsu.edu.ph/api/v1');
	expect(code).toContain('/auth/refresh');
	expect(code).toContain('/students/me/grades');
	expect(code).toContain('data.data.terms');
	expect(code).not.toContain('auth._token.local');
	expect(code).not.toContain('api/students/grades');
	expect(code).not.toContain('x-session-id');
});
