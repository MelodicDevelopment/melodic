/** Where an error passed to `onError` came from: the template, or the named hook. */
export type ComponentErrorPhase =
	| 'render'
	| 'onInit'
	| 'onCreate'
	| 'onConnect'
	| 'onRender'
	| 'onDisconnect'
	| 'onDestroy'
	| 'onAttributeChange'
	| 'onPropertyChange';
