<?php
/**
 * Textos editables del sitio (Apariencia → Personalizar → Contenido del sitio).
 *
 * @package MorenoBech
 */

defined( 'ABSPATH' ) || exit;

/**
 * Valores por defecto: el contenido del sitio original.
 *
 * @return array<string,string>
 */
function mb_defaults() {
	return array(
		'meta_description' => 'Estudio contable en Mar del Plata. Auditoría, impuestos, liquidación de haberes y asesoramiento económico y financiero para empresas.',
		'brand_kind'       => 'Estudio contable',

		'hero_title'       => 'Asistencia profesional en la gestión empresaria.',
		'hero_lead'        => 'Auditoría, impuestos y asesoría contable para empresas industriales, comerciales y de servicios de Mar del Plata.',
		'hero_cta_call'    => 'Llamar al estudio',
		'hero_cta_wa'      => 'Escribir por WhatsApp',
		'hero_where'       => 'San Luis 3395, Mar del Plata',

		'servicios_label'  => 'Servicios',
		'servicios_intro'  => 'Experiencia, profesionalismo y atención personalizada para cada empresa.',

		'estudio_label'    => 'El estudio',
		'estudio_intro'    => 'Un equipo de profesionales capacitados, idóneos y responsables, con amplia experiencia en la gestión de empresas de la ciudad.',
		'value1_title'     => 'Equipo',
		'value1_text'      => 'Profesionales capacitados y con amplia experiencia en la gestión empresaria.',
		'value2_title'     => 'Valores',
		'value2_text'      => 'Seriedad, responsabilidad, compromiso, integridad y competencia profesional.',
		'value3_title'     => 'Tecnología',
		'value3_text'      => 'Las herramientas de software actuales, para responder de forma rápida y eficaz.',
		'value4_title'     => 'Atención',
		'value4_text'      => 'Un trato profesional y personal con cada cliente.',
		'quote_text'       => '“Intenta no volverte un hombre de éxito, sino volverte un hombre de valor.”',
		'quote_author'     => 'Albert Einstein',

		'equipo_label'     => 'Equipo',
		'equipo_group1'    => 'Socios fundadores',
		'equipo_group2'    => 'Staff profesional',

		'contacto_label'   => 'Contacto',
		'contacto_intro'   => 'Para algo urgente, llame o escriba por WhatsApp. Para todo lo demás, deje su consulta y le respondemos a la brevedad.',
		'phone1'           => '+54 223 494-1132',
		'phone2'           => '+54 223 494-1113',
		'whatsapp'         => '+54 9 223 436-9007',
		'email'            => 'info@morenobech.com.ar',
		'address'          => 'San Luis 3395, Mar del Plata, Buenos Aires',
		'maps_url'         => 'https://www.google.com/maps/search/?api=1&query=San+Luis+3395,+Mar+del+Plata',

		'form_send_email'  => '',
		'form_recipient'   => 'info@morenobech.com.ar',

		'footer_about'     => 'Estudio contable de Mar del Plata, especializado en auditoría, impuestos y asistencia contable para empresas.',
	);
}

/**
 * Lee un texto del Personalizador con su valor por defecto.
 *
 * @param string $key Clave.
 * @return string
 */
function mb_get( $key ) {
	$defaults = mb_defaults();
	$value    = get_theme_mod( 'mb_' . $key, $defaults[ $key ] ?? '' );
	return is_string( $value ) ? $value : (string) $value;
}

/**
 * Solo dígitos, para tel: y wa.me.
 */
function mb_digits( $value ) {
	return preg_replace( '/\D+/', '', (string) $value );
}

/**
 * Personalizador.
 *
 * @param WP_Customize_Manager $wp_customize Gestor.
 */
function mb_customize_register( $wp_customize ) {
	$wp_customize->add_panel(
		'mb_panel',
		array(
			'title'    => __( 'Contenido del sitio', 'moreno-bech' ),
			'priority' => 30,
		)
	);

	$sections = array(
		'mb_hero'      => array(
			'title'  => 'Inicio',
			'fields' => array(
				'meta_description' => array( 'Descripción para buscadores', 'textarea' ),
				'brand_kind'       => array( 'Texto debajo del nombre', 'text' ),
				'hero_title'       => array( 'Título', 'textarea' ),
				'hero_lead'        => array( 'Bajada', 'textarea' ),
				'hero_cta_call'    => array( 'Botón de llamada', 'text' ),
				'hero_cta_wa'      => array( 'Botón de WhatsApp', 'text' ),
				'hero_where'       => array( 'Línea de dirección', 'text' ),
			),
		),
		'mb_servicios' => array(
			'title'       => 'Servicios',
			'description' => 'Los servicios se cargan en el menú Servicios del escritorio.',
			'fields'      => array(
				'servicios_label' => array( 'Nombre de la sección', 'text' ),
				'servicios_intro' => array( 'Texto de apertura', 'textarea' ),
			),
		),
		'mb_estudio'   => array(
			'title'  => 'El estudio',
			'fields' => array(
				'estudio_label' => array( 'Nombre de la sección', 'text' ),
				'estudio_intro' => array( 'Texto de apertura', 'textarea' ),
				'value1_title'  => array( 'Punto 1 · título', 'text' ),
				'value1_text'   => array( 'Punto 1 · texto', 'textarea' ),
				'value2_title'  => array( 'Punto 2 · título', 'text' ),
				'value2_text'   => array( 'Punto 2 · texto', 'textarea' ),
				'value3_title'  => array( 'Punto 3 · título', 'text' ),
				'value3_text'   => array( 'Punto 3 · texto', 'textarea' ),
				'value4_title'  => array( 'Punto 4 · título', 'text' ),
				'value4_text'   => array( 'Punto 4 · texto', 'textarea' ),
				'quote_text'    => array( 'Cita (vacía para ocultarla)', 'textarea' ),
				'quote_author'  => array( 'Autor de la cita', 'text' ),
			),
		),
		'mb_equipo'    => array(
			'title'       => 'Equipo',
			'description' => 'Las personas se cargan en el menú Equipo del escritorio.',
			'fields'      => array(
				'equipo_label'  => array( 'Nombre de la sección', 'text' ),
				'equipo_group1' => array( 'Nombre del grupo 1', 'text' ),
				'equipo_group2' => array( 'Nombre del grupo 2', 'text' ),
			),
		),
		'mb_contacto'  => array(
			'title'  => 'Contacto',
			'fields' => array(
				'contacto_label' => array( 'Nombre de la sección', 'text' ),
				'contacto_intro' => array( 'Texto de apertura', 'textarea' ),
				'phone1'         => array( 'Teléfono principal (también en la barra)', 'text' ),
				'phone2'         => array( 'Teléfono 2 (opcional)', 'text' ),
				'whatsapp'       => array( 'WhatsApp', 'text' ),
				'email'          => array( 'E-mail visible', 'email' ),
				'address'        => array( 'Dirección', 'text' ),
				'maps_url'       => array( 'Enlace a Google Maps', 'url' ),
			),
		),
		'mb_form'      => array(
			'title'       => 'Formulario de contacto',
			'description' => 'Todas las consultas se guardan en Consultas, en el escritorio. El envío por correo está apagado hasta que lo active acá.',
			'fields'      => array(
				'form_send_email' => array( 'Enviar cada consulta por correo', 'checkbox' ),
				'form_recipient'  => array( 'Correo que recibe las consultas', 'email' ),
			),
		),
		'mb_pie'       => array(
			'title'  => 'Pie de página',
			'fields' => array(
				'footer_about' => array( 'Texto', 'textarea' ),
			),
		),
	);

	$defaults = mb_defaults();

	foreach ( $sections as $section_id => $section ) {
		$wp_customize->add_section(
			$section_id,
			array(
				'title'       => $section['title'],
				'description' => $section['description'] ?? '',
				'panel'       => 'mb_panel',
			)
		);

		foreach ( $section['fields'] as $key => $field ) {
			list( $label, $type ) = $field;

			switch ( $type ) {
				case 'email':
					$sanitize = 'sanitize_email';
					break;
				case 'url':
					$sanitize = 'esc_url_raw';
					break;
				case 'checkbox':
					$sanitize = 'mb_sanitize_checkbox';
					break;
				case 'textarea':
					$sanitize = 'sanitize_textarea_field';
					break;
				default:
					$sanitize = 'sanitize_text_field';
			}

			$wp_customize->add_setting(
				'mb_' . $key,
				array(
					'default'           => $defaults[ $key ] ?? '',
					'sanitize_callback' => $sanitize,
					'transport'         => 'refresh',
				)
			);
			$wp_customize->add_control(
				'mb_' . $key,
				array(
					'label'   => $label,
					'section' => $section_id,
					'type'    => $type,
				)
			);
		}
	}
}
add_action( 'customize_register', 'mb_customize_register' );

/**
 * Casilla de verificación.
 */
function mb_sanitize_checkbox( $value ) {
	return $value ? '1' : '';
}
