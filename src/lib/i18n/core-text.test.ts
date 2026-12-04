import { render } from 'svelte/server';
import { afterEach, describe, expect, it } from 'vitest';
import { loginSchema, userSchema } from '#lib/core/utils/validators.ts';
import { setLocale } from './index.svelte';
import CoreText from './CoreText.test.svelte';

// English text the portable core used to render regardless of the locale. Dialog
// and sheet content render in a portal, so their Close label is covered by e2e.
const english = [
	'aria-label="breadcrumb"',
	'>More<',
	'aria-label="pagination"',
	'Go to previous page',
	'Go to next page',
	'>Previous<',
	'>Next<',
	'More pages',
	'aria-roledescription="carousel"',
	'aria-roledescription="slide"',
	'Previous slide',
	'Next slide',
	'Command Palette',
	'Search for a command to run',
	'Toggle switch',
	'>Loading<',
	'Switch to dark theme',
	'Show password',
	'Search...',
	'Clear search',
	'Select all rows on this page',
	'Sort by Name',
	'No results',
	'There is nothing to show here yet.'
];

afterEach(() => setLocale('en'));

describe('portable core text', () => {
	it('keeps the English text unchanged', () => {
		setLocale('en');
		const { body } = render(CoreText);
		for (const text of english) expect(body).toContain(text);
		expect(body).toMatchSnapshot();
	});

	it('renders no built-in English in Simplified Chinese', () => {
		setLocale('zh-CN');
		const { body } = render(CoreText);
		for (const text of english) expect(body).not.toContain(text);
		for (const text of [
			'分页',
			'上一页',
			'下一页',
			'更多页',
			'上一张',
			'下一张',
			'命令面板',
			'切换开关',
			'加载中',
			'显示密码',
			'清除搜索'
		]) {
			expect(body).toContain(text);
		}
	});

	it('translates the core form validation messages', () => {
		const messages = () =>
			[
				...(loginSchema.safeParse({ email: '', password: '' }).error?.issues ?? []),
				...(userSchema.safeParse({ name: '', email: 'x', role: 'viewer' }).error?.issues ?? [])
			].map((issue) => issue.message);
		expect(messages()).toEqual([
			'Email is required',
			'Enter a valid email address',
			'Password is required',
			'Name is required',
			'Enter a valid email address'
		]);
		setLocale('zh-CN');
		expect(messages()).toEqual([
			'请输入电子邮箱',
			'请输入有效的电子邮箱地址',
			'请输入密码',
			'请输入姓名',
			'请输入有效的电子邮箱地址'
		]);
	});
});
