<?php
/**
 * Moreno Bech — funciones del tema.
 *
 * @package MorenoBech
 */

defined( 'ABSPATH' ) || exit;

define( 'MB_VERSION', '1.0.0' );
define( 'MB_DIR', get_template_directory() );
define( 'MB_URI', get_template_directory_uri() );

require MB_DIR . '/inc/content.php';
require MB_DIR . '/inc/post-types.php';
require MB_DIR . '/inc/contact.php';
require MB_DIR . '/inc/seed.php';

/**
 * Soportes del tema y menús.
 */
function mb_setup() {
	add_theme_support( 'title-tag' );
	add_theme_support( 'post-thumbnails' );
	add_theme_support( 'automatic-feed-links' );
	add_theme_support( 'responsive-embeds' );
	add_theme_support(
		'html5',
		array( 'search-form', 'gallery', 'caption', 'style', 'script', 'navigation-widgets' )
	);
	add_theme_support(
		'custom-logo',
		array(
			'height'      => 72,
			'width'       => 220,
			'flex-height' => true,
			'flex-width'  => true,
		)
	);

	register_nav_menus(
		array(
			'principal' => __( 'Menú principal', 'moreno-bech' ),
			'pie'       => __( 'Menú del pie', 'moreno-bech' ),
		)
	);

	add_image_size( 'mb-equipo', 900, 900, false );
}
add_action( 'after_setup_theme', 'mb_setup' );

/**
 * Estilos y scripts.
 */
function mb_assets() {
	wp_enqueue_style(
		'mb-fonts',
		'https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:ital,wght@0,500;0,700;1,700;1,800&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400&display=swap',
		array(),
		null
	);
	wp_enqueue_style( 'mb-site', MB_URI . '/assets/css/site.css', array( 'mb-fonts' ), MB_VERSION );
	wp_enqueue_script( 'mb-site', MB_URI . '/assets/js/site.js', array(), MB_VERSION, array( 'strategy' => 'defer', 'in_footer' => true ) );
}
add_action( 'wp_enqueue_scripts', 'mb_assets' );

/**
 * Preconexión a Google Fonts.
 */
function mb_resource_hints( $urls, $relation ) {
	if ( 'preconnect' === $relation ) {
		$urls[] = 'https://fonts.googleapis.com';
		$urls[] = array( 'href' => 'https://fonts.gstatic.com', 'crossorigin' );
	}
	return $urls;
}
add_filter( 'wp_resource_hints', 'mb_resource_hints', 10, 2 );

/**
 * Favicon por defecto si no se configuró un ícono del sitio.
 */
function mb_favicon() {
	if ( ! has_site_icon() ) {
		printf( '<link rel="icon" href="%s" type="image/svg+xml" />' . "\n", esc_url( MB_URI . '/assets/img/favicon.svg' ) );
	}
	echo '<meta name="theme-color" content="#ffffff" />' . "\n";
}
add_action( 'wp_head', 'mb_favicon', 5 );

/**
 * Meta descripción simple para la portada.
 */
function mb_meta_description() {
	if ( is_front_page() && ! defined( 'WPSEO_VERSION' ) && ! class_exists( 'RankMath' ) ) {
		printf( '<meta name="description" content="%s" />' . "\n", esc_attr( mb_get( 'meta_description' ) ) );
	}
}
add_action( 'wp_head', 'mb_meta_description', 1 );

/**
 * Menú de respaldo: los enlaces a las secciones de la portada.
 *
 * @param bool $with_button Si el último enlace se muestra como botón.
 */
function mb_fallback_links( $with_button = false ) {
	$base  = is_front_page() ? '' : home_url( '/' );
	$links = array(
		'#servicios' => __( 'Servicios', 'moreno-bech' ),
		'#equipo'    => __( 'Equipo', 'moreno-bech' ),
		'#contacto'  => __( 'Contacto', 'moreno-bech' ),
	);
	$last = array_key_last( $links );
	foreach ( $links as $hash => $label ) {
		printf(
			'<a href="%1$s"%2$s>%3$s</a>',
			esc_url( $base . $hash ),
			( $with_button && $hash === $last ) ? ' class="btn btn--small"' : '',
			esc_html( $label )
		);
	}
}

/**
 * Enlaces de un menú de WordPress sin <ul>, para el diseño de la barra.
 *
 * @param string $location    Ubicación del menú.
 * @param bool   $with_button Si el último enlace se muestra como botón.
 */
function mb_menu_links( $location, $with_button = false ) {
	$locations = get_nav_menu_locations();
	if ( empty( $locations[ $location ] ) ) {
		mb_fallback_links( $with_button );
		return;
	}
	$items = wp_get_nav_menu_items( $locations[ $location ] );
	if ( ! $items ) {
		mb_fallback_links( $with_button );
		return;
	}
	$items = array_values( array_filter( $items, fn( $i ) => 0 === (int) $i->menu_item_parent ) );
	$count = count( $items );
	foreach ( $items as $n => $item ) {
		$is_button = $with_button && ( $n === $count - 1 );
		printf(
			'<a href="%1$s"%2$s%3$s>%4$s</a>',
			esc_url( $item->url ),
			$is_button ? ' class="btn btn--small"' : '',
			$item->target ? ' target="' . esc_attr( $item->target ) . '" rel="noopener"' : '',
			esc_html( $item->title )
		);
	}
}

/**
 * Iniciales para el monograma (sin la palabra "Estudio").
 */
function mb_initials() {
	$name  = trim( preg_replace( '/^estudio\s+/iu', '', get_bloginfo( 'name' ) ) );
	$out   = '';
	foreach ( array_slice( preg_split( '/\s+/u', $name ), 0, 2 ) as $w ) {
		$out .= mb_substr( $w, 0, 1 );
	}
	return mb_strtoupper( $out ? $out : 'MB' );
}

/**
 * Href de teléfono a partir de un número con formato.
 */
function mb_tel( $number ) {
	return 'tel:+' . mb_digits( $number );
}

/**
 * Número local corto para la barra (los últimos 7 dígitos, "494-1132").
 */
function mb_phone_short( $number ) {
	$d = mb_digits( $number );
	if ( strlen( $d ) < 7 ) {
		return $number;
	}
	$d = substr( $d, -7 );
	return substr( $d, 0, 3 ) . '-' . substr( $d, 3 );
}
