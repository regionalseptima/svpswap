<?php
/**
 * Formulario de contacto.
 *
 * Cada consulta se guarda en Consultas. Solo se envía por correo si se
 * activa en Apariencia → Personalizar → Contenido del sitio → Formulario
 * de contacto (apagado por defecto).
 *
 * @package MorenoBech
 */

defined( 'ABSPATH' ) || exit;

/**
 * ¿Está activado el envío por correo?
 */
function mb_mail_enabled() {
	return '1' === mb_get( 'form_send_email' );
}

/**
 * Procesa el envío.
 */
function mb_handle_contact() {
	$back = wp_get_referer() ? wp_get_referer() : home_url( '/' );
	$back = remove_query_arg( 'consulta', $back );
	$back = preg_replace( '/#.*$/', '', $back );

	$redirect = function ( $status ) use ( $back ) {
		wp_safe_redirect( add_query_arg( 'consulta', $status, $back ) . '#contacto' );
		exit;
	};

	if ( ! isset( $_POST['mb_contact_nonce'] ) || ! wp_verify_nonce( sanitize_key( wp_unslash( $_POST['mb_contact_nonce'] ) ), 'mb_contact' ) ) {
		$redirect( 'error' );
	}

	// Trampa para robots: un campo oculto que las personas no completan.
	if ( ! empty( $_POST['website'] ) ) {
		$redirect( 'ok' );
	}

	$data = array(
		'nombre'   => sanitize_text_field( wp_unslash( $_POST['nombre'] ?? '' ) ),
		'email'    => sanitize_email( wp_unslash( $_POST['email'] ?? '' ) ),
		'telefono' => sanitize_text_field( wp_unslash( $_POST['telefono'] ?? '' ) ),
		'asunto'   => sanitize_text_field( wp_unslash( $_POST['asunto'] ?? '' ) ),
		'mensaje'  => sanitize_textarea_field( wp_unslash( $_POST['mensaje'] ?? '' ) ),
	);

	if ( '' === $data['nombre'] || ! is_email( $data['email'] ) || '' === $data['asunto'] || '' === $data['mensaje'] ) {
		$redirect( 'error' );
	}

	// Una consulta cada 30 segundos por dirección IP.
	$ip  = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '';
	$key = 'mb_contact_' . md5( $ip );
	if ( get_transient( $key ) ) {
		$redirect( 'espera' );
	}
	set_transient( $key, 1, 30 );

	$post_id = wp_insert_post(
		array(
			'post_type'   => 'mb_consulta',
			'post_status' => 'private',
			'post_title'  => $data['asunto'],
		),
		true
	);
	if ( is_wp_error( $post_id ) ) {
		$redirect( 'error' );
	}
	foreach ( $data as $field => $value ) {
		update_post_meta( $post_id, '_mb_' . $field, $value );
	}

	$mail_status = 'No enviada por correo (el envío está apagado).';
	if ( mb_mail_enabled() ) {
		$to      = is_email( mb_get( 'form_recipient' ) ) ? mb_get( 'form_recipient' ) : get_option( 'admin_email' );
		$subject = sprintf( '[%s] %s', wp_specialchars_decode( get_bloginfo( 'name' ), ENT_QUOTES ), $data['asunto'] );
		$body    = $data['mensaje'] . "\n\n—\nNombre: " . $data['nombre'] . "\nE-mail: " . $data['email'];
		if ( $data['telefono'] ) {
			$body .= "\nTeléfono: " . $data['telefono'];
		}
		$headers     = array( 'Reply-To: ' . $data['nombre'] . ' <' . $data['email'] . '>' );
		$sent        = wp_mail( $to, $subject, $body, $headers );
		$mail_status = $sent ? 'Enviada por correo a ' . $to . '.' : 'Falló el envío por correo a ' . $to . '.';
	}
	update_post_meta( $post_id, '_mb_mail_status', $mail_status );

	$redirect( 'ok' );
}
add_action( 'admin_post_nopriv_mb_contacto', 'mb_handle_contact' );
add_action( 'admin_post_mb_contacto', 'mb_handle_contact' );

/**
 * Mensaje de estado tras el envío.
 *
 * @return array{type:string,text:string}|null
 */
function mb_contact_status() {
	if ( empty( $_GET['consulta'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification
		return null;
	}
	switch ( sanitize_key( $_GET['consulta'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification
		case 'ok':
			return array(
				'type' => 'ok',
				'text' => 'Recibimos su consulta. Le responderemos a la brevedad.',
			);
		case 'espera':
			return array(
				'type' => 'error',
				'text' => 'Acabamos de recibir un mensaje suyo. Espere unos segundos antes de enviar otro.',
			);
		default:
			return array(
				'type' => 'error',
				'text' => 'No pudimos enviar su consulta. Revise los campos o llámenos por teléfono.',
			);
	}
}

/**
 * Aviso en el escritorio mientras el envío por correo está apagado.
 */
function mb_mail_off_notice() {
	$screen = get_current_screen();
	if ( mb_mail_enabled() || ! $screen || 'edit-mb_consulta' !== $screen->id ) {
		return;
	}
	printf(
		'<div class="notice notice-info"><p>%s <a href="%s">%s</a></p></div>',
		esc_html__( 'El envío por correo de las consultas está apagado: se guardan solo aquí.', 'moreno-bech' ),
		esc_url( admin_url( 'customize.php?autofocus[section]=mb_form' ) ),
		esc_html__( 'Activarlo', 'moreno-bech' )
	);
}
add_action( 'admin_notices', 'mb_mail_off_notice' );
