import { describe, it, expect, afterEach } from 'vitest';
import '../../../src/components/forms/file-upload/file-upload.component';
import { flush, createComponent, removeComponent, shadowQuery } from '../../helpers/component-test-utils';

const file = (name: string): File => new File(['x'], name);

describe('ml-file-upload selection', () => {
	let el: any;

	afterEach(() => {
		if (el) removeComponent(el);
	});

	it('accepts a compound extension', async () => {
		el = createComponent('ml-file-upload', { attributes: { accept: '.tar.gz', multiple: '' } });
		await flush();
		el.component.processFiles([file('Backup.TAR.GZ'), file('notes.gz')]);
		expect(el.files.map((f: File) => f.name)).toEqual(['Backup.TAR.GZ']);
	});

	it('reports only the file it kept in single mode', async () => {
		el = createComponent('ml-file-upload');
		await flush();
		let detail: { files: File[]; added: File[] } | undefined;
		el.addEventListener('ml:change', (event: CustomEvent) => (detail = event.detail));
		el.component.processFiles([file('1'), file('2')]);
		expect(detail!.files.length).toBe(1);
		expect(detail!.added).toEqual(detail!.files);
	});

	it('highlights a drag after one that passed over while disabled', async () => {
		el = createComponent('ml-file-upload', { attributes: { disabled: '' } });
		await flush();
		const drag = (type: string): boolean => shadowQuery(el, '.ml-file-upload__dropzone')!.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }));
		drag('dragenter');
		drag('dragleave');
		el.disabled = false;
		await flush();
		drag('dragenter');
		expect(el.dragOver).toBe(true);
	});
});
