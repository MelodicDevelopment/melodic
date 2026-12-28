import { html, classMap, when } from '@melodicdev/core';
import type { FileUploadComponent } from './file-upload.component.js';

export function fileUploadTemplate(c: FileUploadComponent) {
	return html`
		<div part="base" class=${classMap({
			'ml-file-upload': true,
			'ml-file-upload--disabled': c.disabled,
			'ml-file-upload--error': !!c.error,
			'ml-file-upload--drag-over': c.dragOver
		})}>
			<div
				part="dropzone"
				class="ml-file-upload__dropzone"
				role="button"
				tabindex=${c.disabled ? '-1' : '0'}
				aria-label="Upload file"
				aria-disabled=${c.disabled ? 'true' : 'false'}
				@click=${c.handleClick}
				@keydown=${(e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.handleClick(); } }}
				@dragenter=${c.handleDragEnter}
				@dragover=${c.handleDragOver}
				@dragleave=${c.handleDragLeave}
				@drop=${c.handleDrop}
			>
				<div part="icon" class="ml-file-upload__icon">
					<ml-icon icon=${c.icon} size="lg"></ml-icon>
				</div>
				<div part="text" class="ml-file-upload__text">
					<span part="label" class="ml-file-upload__label">${c.label}</span>
					${when(!!c.sublabel, () => html`
						<span part="sublabel" class="ml-file-upload__sublabel">${c.sublabel}</span>
					`)}
				</div>
			</div>

			<input
				type="file"
				part="input"
				class="ml-file-upload__input"
				accept=${c.accept}
				?multiple=${c.multiple}
				?disabled=${c.disabled}
				@change=${c.handleFileInput}
				tabindex="-1"
				aria-hidden="true"
			/>

			${when(
				!!c.error,
				() => html`<span part="error" class="ml-file-upload__error">${c.error}</span>`,
				() => html`${when(!!c.hint, () => html`<span part="hint" class="ml-file-upload__hint">${c.hint}</span>`)}`
			)}
		</div>
	`;
}
