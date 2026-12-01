<?php
/**
 * Contenido inicial: al activar el tema por primera vez se cargan los
 * servicios y el equipo del sitio original, con sus fotos.
 *
 * @package MorenoBech
 */

defined( 'ABSPATH' ) || exit;

/**
 * Datos iniciales.
 *
 * @return array{servicios:array,equipo:array}
 */
function mb_seed_data() {
	return array(
		'servicios' => array(
			array( 'Auditoría', 'Auditoría de estados contables y confección de balances.', 'Contabilidad y auditoría' ),
			array( 'Organización administrativa', 'Diseño y organización del circuito administrativo contable.', 'Contabilidad y auditoría' ),
			array( 'Impuestos', 'Asesoramiento y liquidación de impuestos nacionales, provinciales y municipales.', 'Impuestos y haberes' ),
			array( 'Haberes', 'Asesoramiento y liquidación de haberes del personal.', 'Impuestos y haberes' ),
			array( 'Economía y finanzas', 'Análisis y asesoramiento económico y financiero de empresas.', 'Análisis y gestión' ),
			array( 'Proyectos de inversión', 'Evaluación y análisis de proyectos de inversión.', 'Análisis y gestión' ),
			array( 'Costos', 'Análisis de costos, con especialización en costos industriales.', 'Análisis y gestión' ),
		),
		'equipo'    => array(
			array(
				'nombre'      => 'Cr. Roberto Gustavo Moreno',
				'grupo'       => 'fundador',
				'cargo'       => 'Socio fundador',
				'resumen'     => 'Contador Público, UNMdP',
				'email'       => 'gmoreno@morenobech.com.ar',
				'foto'        => 'morenogustavo.jpg',
				'trayectoria' => "Contador Público, Facultad de Ciencias Económicas, Universidad Nacional de Mar del Plata (1976).\nEspecialista en Sindicatura Concursal, Universidad Nacional de Mar del Plata (1989).\nProfesor Adjunto de la cátedra “Análisis Económico y Financiero de la Empresa”, UNMdP (1976–1991).\nAuditoría interna en el Banco Nacional de Desarrollo, sucursal Mar del Plata (1973/1974).\nProfesor disertante de los cursos “Estados Contables en Moneda Constante”, CPCE Gral. Pueyrredón (1984/85).\nAsesor independiente de empresas industriales, comerciales y de servicios de Mar del Plata.\nAsesor impositivo y auditor de estados contables.",
			),
			array(
				'nombre'      => 'Cr. Enrique Jorge Bech',
				'grupo'       => 'fundador',
				'cargo'       => 'Socio fundador',
				'resumen'     => 'Contador Público, UBA',
				'email'       => 'ejbech@morenobech.com.ar',
				'foto'        => 'enriquebech.jpg',
				'trayectoria' => "Contador Público, Facultad de Ciencias Económicas, Universidad de Buenos Aires (1980).\nGerente de Administración en diferentes industrias del medio.\nAsesor independiente de empresas industriales, comerciales y de servicios de Mar del Plata.\nÁreas de especialización:\n- Planificación administrativa y financiera.\n- Costos industriales.\n- Gerenciamiento de proyectos de inversión.\n- Recursos humanos en sus aspectos organizativos, legales e impositivos.\n- Acompañamiento en la gestión de nuevos emprendimientos.\n- Asesoría impositiva y auditoría de estados contables.",
			),
			array(
				'nombre'      => 'Cr. Fernando Francesch',
				'grupo'       => 'staff',
				'cargo'       => 'Staff profesional',
				'resumen'     => 'Contador Público y Lic. en Administración',
				'email'       => 'ffrancesch@morenobech.com.ar',
				'foto'        => 'fernandofrancesch.jpg',
				'trayectoria' => "Contador Público y Licenciado en Administración, Facultad de Ciencias Económicas y Sociales, Universidad Nacional de Mar del Plata (2008).\nAsesor independiente de empresas industriales, comerciales y de servicios de Mar del Plata.\nAsesor impositivo y auditor de estados contables.",
			),
			array(
				'nombre'      => 'Cdra. Verónica Rial',
				'grupo'       => 'staff',
				'cargo'       => 'Staff profesional',
				'resumen'     => 'Contadora Pública',
				'email'       => 'vrial@morenobech.com.ar',
				'foto'        => 'vernicarial.jpg',
				'trayectoria' => "Contadora Pública, Facultad de Ciencias Económicas, Universidad Siglo XXI, Mar del Plata.\nAsesora independiente de empresas industriales, comerciales y de servicios de Mar del Plata.\nAsesora impositiva y auditora de estados contables.",
			),
			array(
				'nombre'      => 'Sr. Mario Moreno',
				'grupo'       => 'staff',
				'cargo'       => 'Staff profesional',
				'resumen'     => 'Liquidación de haberes e impuestos',
				'email'       => 'mjmoreno@morenobech.com.ar',
				'foto'        => 'mariomoreno.jpg',
				'trayectoria' => 'Perito Mercantil, especialista en liquidación de haberes e impuestos.',
			),
			array(
				'nombre'      => 'Lic. María de las Mercedes Bech',
				'grupo'       => 'staff',
				'cargo'       => 'Staff profesional',
				'resumen'     => 'Recursos humanos y haberes',
				'email'       => 'mercedesbech@morenobech.com.ar',
				'foto'        => 'mercedesbech.jpg',
				'trayectoria' => "Licenciada en Psicología, Mar del Plata.\nAsesora en recursos humanos y haberes de personal.",
			),
		),
	);
}

/**
 * Copia una foto del tema a la biblioteca de medios.
 *
 * @param string $file    Nombre del archivo en assets/img/staff.
 * @param int    $post_id Entrada a la que pertenece.
 * @param string $alt     Texto alternativo.
 * @return int ID del adjunto o 0.
 */
function mb_seed_import_image( $file, $post_id, $alt ) {
	$path = MB_DIR . '/assets/img/staff/' . $file;
	if ( ! file_exists( $path ) ) {
		return 0;
	}
	$upload = wp_upload_bits( $file, null, file_get_contents( $path ) ); // phpcs:ignore WordPress.WP.AlternativeFunctions
	if ( ! empty( $upload['error'] ) ) {
		return 0;
	}
	$type          = wp_check_filetype( $upload['file'] );
	$attachment_id = wp_insert_attachment(
		array(
			'post_mime_type' => $type['type'],
			'post_title'     => $alt,
			'post_status'    => 'inherit',
		),
		$upload['file'],
		$post_id
	);
	if ( is_wp_error( $attachment_id ) || ! $attachment_id ) {
		return 0;
	}
	require_once ABSPATH . 'wp-admin/includes/image.php';
	wp_update_attachment_metadata( $attachment_id, wp_generate_attachment_metadata( $attachment_id, $upload['file'] ) );
	update_post_meta( $attachment_id, '_wp_attachment_image_alt', $alt );
	return (int) $attachment_id;
}

/**
 * Carga el contenido inicial una sola vez, y solo si está vacío.
 */
function mb_seed_content() {
	if ( get_option( 'mb_seeded' ) ) {
		return;
	}
	mb_register_post_types();
	$data = mb_seed_data();

	$has_services = get_posts( array( 'post_type' => 'mb_servicio', 'post_status' => 'any', 'numberposts' => 1, 'fields' => 'ids' ) );
	if ( ! $has_services ) {
		foreach ( $data['servicios'] as $i => $s ) {
			$term = term_exists( $s[2], 'mb_familia' );
			if ( ! $term ) {
				$term = wp_insert_term( $s[2], 'mb_familia' );
			}
			$service_id = wp_insert_post(
				array(
					'post_type'    => 'mb_servicio',
					'post_status'  => 'publish',
					'post_title'   => $s[0],
					'post_excerpt' => $s[1],
					'menu_order'   => $i + 1,
				)
			);
			if ( $service_id && ! is_wp_error( $service_id ) && ! is_wp_error( $term ) ) {
				wp_set_object_terms( $service_id, (int) $term['term_id'], 'mb_familia' );
			}
		}
	}

	$has_team = get_posts( array( 'post_type' => 'mb_integrante', 'post_status' => 'any', 'numberposts' => 1, 'fields' => 'ids' ) );
	if ( ! $has_team ) {
		foreach ( $data['equipo'] as $i => $p ) {
			$id = wp_insert_post(
				array(
					'post_type'   => 'mb_integrante',
					'post_status' => 'publish',
					'post_title'  => $p['nombre'],
					'menu_order'  => $i + 1,
				)
			);
			if ( ! $id || is_wp_error( $id ) ) {
				continue;
			}
			update_post_meta( $id, '_mb_grupo', $p['grupo'] );
			update_post_meta( $id, '_mb_cargo', $p['cargo'] );
			update_post_meta( $id, '_mb_resumen', $p['resumen'] );
			update_post_meta( $id, '_mb_email', $p['email'] );
			update_post_meta( $id, '_mb_trayectoria', $p['trayectoria'] );
			$photo = mb_seed_import_image( $p['foto'], $id, $p['nombre'] );
			if ( $photo ) {
				set_post_thumbnail( $id, $photo );
			}
		}
	}

	update_option( 'mb_seeded', 1 );
}
add_action( 'after_switch_theme', 'mb_seed_content' );
