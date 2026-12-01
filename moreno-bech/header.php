<?php
/**
 * Cabecera.
 *
 * @package MorenoBech
 */

defined( 'ABSPATH' ) || exit;
?><!doctype html>
<html <?php language_attributes(); ?>>
<head>
	<meta charset="<?php bloginfo( 'charset' ); ?>" />
	<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
	<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<a class="skip" href="#main"><?php esc_html_e( 'Saltar al contenido', 'moreno-bech' ); ?></a>

<header class="nav" data-nav>
	<div class="nav__inner wrap">
		<?php if ( has_custom_logo() ) : ?>
			<div class="brand brand--logo"><?php the_custom_logo(); ?></div>
		<?php else : ?>
			<a class="brand" href="<?php echo esc_url( home_url( '/' ) ); ?>" rel="home" translate="no" aria-label="<?php echo esc_attr( get_bloginfo( 'name' ) . ', ' . __( 'inicio', 'moreno-bech' ) ); ?>">
				<span class="brand__mark" aria-hidden="true"><?php echo esc_html( mb_initials() ); ?></span>
				<span class="brand__name"><?php bloginfo( 'name' ); ?></span>
			</a>
		<?php endif; ?>
		<nav class="nav__links" aria-label="<?php esc_attr_e( 'Principal', 'moreno-bech' ); ?>">
			<?php mb_menu_links( 'principal' ); ?>
		</nav>
		<?php if ( mb_get( 'phone1' ) ) : ?>
			<a class="nav__call" href="<?php echo esc_url( mb_tel( mb_get( 'phone1' ) ) ); ?>" aria-label="<?php echo esc_attr( sprintf( __( 'Llamar al estudio: %s', 'moreno-bech' ), mb_get( 'phone1' ) ) ); ?>">
				<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.2 1.5h-2a.7.7 0 0 0-.7.8 12.2 12.2 0 0 0 12.2 12.2.7.7 0 0 0 .8-.7v-2l-3-1.2-1.4 1.4a9.5 9.5 0 0 1-4.1-4.1l1.4-1.4z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>
				<span><?php echo esc_html( mb_phone_short( mb_get( 'phone1' ) ) ); ?></span>
			</a>
		<?php endif; ?>
		<button class="nav__toggle" type="button" aria-expanded="false" aria-controls="mobile-menu" data-menu-toggle>
			<span class="sr-only"><?php esc_html_e( 'Abrir menú', 'moreno-bech' ); ?></span>
			<span class="nav__toggle-line" aria-hidden="true"></span>
			<span class="nav__toggle-line" aria-hidden="true"></span>
		</button>
	</div>
	<div class="mobile-menu" id="mobile-menu" data-menu hidden>
		<?php mb_menu_links( 'principal' ); ?>
	</div>
</header>
