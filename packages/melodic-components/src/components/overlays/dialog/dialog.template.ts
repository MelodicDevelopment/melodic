import { html } from '@melodicdev/core';

export const dialogTemplate = () =>
	html`<dialog part="base" class="ml-dialog">
		<div part="header" class="ml-dialog-header">
			<slot name="dialog-header"></slot>
		</div>

		<div part="body" class="ml-dialog-body">
			<slot></slot>
		</div>

		<div part="footer" class="ml-dialog-footer">
			<slot name="dialog-footer"></slot>
		</div>
	</dialog> `;
