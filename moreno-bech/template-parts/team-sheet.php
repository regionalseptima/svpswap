<?php
/**
 * Ficha de trayectoria (modal / hoja inferior en el celular).
 *
 * @package MorenoBech
 */

defined( 'ABSPATH' ) || exit;
?>
<dialog class="sheet" data-sheet aria-labelledby="sheet-name">
	<div class="sheet__panel" data-sheet-panel>
		<div class="sheet__grab" data-sheet-grab aria-hidden="true"><span></span></div>
		<button class="sheet__close" type="button" data-sheet-close aria-label="<?php esc_attr_e( 'Cerrar', 'moreno-bech' ); ?>">
			<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M1 1l12 12M13 1L1 13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
		</button>
		<img class="sheet__photo" data-sheet-photo data-sheet-drag alt="" draggable="false" width="535" height="385" />
		<div class="sheet__body">
			<p class="sheet__role" data-sheet-role></p>
			<h3 id="sheet-name" class="sheet__name" data-sheet-name></h3>
			<ul class="sheet__list" data-sheet-list></ul>
			<a class="sheet__mail" data-sheet-mail translate="no"></a>
		</div>
	</div>
</dialog>
