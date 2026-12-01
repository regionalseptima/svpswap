<?php
/**
 * Página no encontrada.
 *
 * @package MorenoBech
 */

defined( 'ABSPATH' ) || exit;

get_header();
?>
<main id="main" class="page wrap">
	<h1 class="page__title"><?php esc_html_e( 'Esta página no existe.', 'moreno-bech' ); ?></h1>
	<div class="prose">
		<p><?php esc_html_e( 'Puede que el enlace esté mal escrito o que la página se haya movido. Desde el inicio encuentra los servicios, el equipo y los datos de contacto del estudio.', 'moreno-bech' ); ?></p>
		<p><a class="btn btn--primary" href="<?php echo esc_url( home_url( '/' ) ); ?>"><?php esc_html_e( 'Ir al inicio', 'moreno-bech' ); ?></a></p>
	</div>
</main>
<?php
get_footer();
