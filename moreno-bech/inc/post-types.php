<?php
/**
 * Servicios, Equipo y Consultas.
 *
 * @package MorenoBech
 */

defined( 'ABSPATH' ) || exit;

/**
 * Tipos de contenido.
 */
function mb_register_post_types() {
	register_post_type(
		'mb_servicio',
		array(
			'labels'        => array(
				'name'          => 'Servicios',
				'singular_name' => 'Servicio',
				'add_new_item'  => 'Agregar servicio',
				'edit_item'     => 'Editar servicio',
				'all_items'     => 'Todos los servicios',
			),
			'public'        => false,
			'show_ui'       => true,
			'show_in_rest'  => true,
			'menu_position' => 21,
			'menu_icon'     => 'dashicons-portfolio',
			'supports'      => array( 'title', 'excerpt', 'page-attributes' ),
		)
	);

	register_post_type(
		'mb_integrante',
		array(
			'labels'        => array(
				'name'               => 'Equipo',
				'singular_name'      => 'Integrante',
				'add_new_item'       => 'Agregar integrante',
				'edit_item'          => 'Editar integrante',
				'all_items'          => 'Todo el equipo',
				'featured_image'     => 'Foto',
				'set_featured_image' => 'Elegir foto',
			),
			'public'        => false,
			'show_ui'       => true,
			'show_in_rest'  => false,
			'menu_position' => 22,
			'menu_icon'     => 'dashicons-groups',
			'supports'      => array( 'title', 'thumbnail', 'page-attributes' ),
		)
	);

	register_post_type(
		'mb_consulta',
		array(
			'labels'          => array(
				'name'          => 'Consultas',
				'singular_name' => 'Consulta',
				'edit_item'     => 'Consulta',
				'all_items'     => 'Consultas recibidas',
			),
			'public'          => false,
			'show_ui'         => true,
			'show_in_rest'    => false,
			'menu_position'   => 23,
			'menu_icon'       => 'dashicons-email-alt',
			'supports'        => array( 'title' ),
			'capability_type' => 'post',
			'capabilities'    => array( 'create_posts' => 'do_not_allow' ),
			'map_meta_cap'    => true,
		)
	);

	register_taxonomy(
		'mb_familia',
		'mb_servicio',
		array(
			'labels'            => array(
				'name'          => 'Familias',
				'singular_name' => 'Familia',
				'add_new_item'  => 'Agregar familia',
				'edit_item'     => 'Editar familia',
				'all_items'     => 'Todas las familias',
			),
			'description'       => 'Agrupa los servicios en la portada. Se muestran en el orden en que se crearon.',
			'public'            => false,
			'show_ui'           => true,
			'show_in_rest'      => true,
			'show_admin_column' => true,
			'hierarchical'      => true,
		)
	);
}
add_action( 'init', 'mb_register_post_types' );

/**
 * Servicios agrupados por familia, en orden.
 *
 * @return array<int,array{title:string,items:WP_Post[]}>
 */
function mb_service_groups() {
	$services = get_posts(
		array(
			'post_type'   => 'mb_servicio',
			'numberposts' => -1,
			'orderby'     => 'menu_order title',
			'order'       => 'ASC',
		)
	);
	$terms = get_terms(
		array(
			'taxonomy'   => 'mb_familia',
			'hide_empty' => true,
			'orderby'    => 'term_id',
			'order'      => 'ASC',
		)
	);
	$groups = array();
	$placed = array();
	if ( ! is_wp_error( $terms ) ) {
		foreach ( $terms as $term ) {
			$items = array_values(
				array_filter( $services, fn( $s ) => has_term( $term->term_id, 'mb_familia', $s ) && ! isset( $placed[ $s->ID ] ) )
			);
			foreach ( $items as $item ) {
				$placed[ $item->ID ] = true;
			}
			if ( $items ) {
				$groups[] = array(
					'title' => $term->name,
					'items' => $items,
				);
			}
		}
	}
	$rest = array_values( array_filter( $services, fn( $s ) => ! isset( $placed[ $s->ID ] ) ) );
	if ( $rest ) {
		$groups[] = array(
			'title' => $groups ? 'Otros servicios' : '',
			'items' => $rest,
		);
	}
	return $groups;
}

/* -------------------------------------------------------------------------
 * Equipo: campos.
 * ---------------------------------------------------------------------- */

/**
 * Lee los campos de un integrante.
 *
 * @param int $post_id ID.
 * @return array
 */
function mb_member( $post_id ) {
	return array(
		'grupo'       => get_post_meta( $post_id, '_mb_grupo', true ) ? get_post_meta( $post_id, '_mb_grupo', true ) : 'staff',
		'cargo'       => (string) get_post_meta( $post_id, '_mb_cargo', true ),
		'resumen'     => (string) get_post_meta( $post_id, '_mb_resumen', true ),
		'email'       => (string) get_post_meta( $post_id, '_mb_email', true ),
		'trayectoria' => (string) get_post_meta( $post_id, '_mb_trayectoria', true ),
	);
}

/**
 * Convierte la trayectoria (una línea por ítem; "- " para subítems) en lista.
 *
 * @param string $text Texto.
 * @return array
 */
function mb_parse_trayectoria( $text ) {
	$items = array();
	foreach ( preg_split( '/\r\n|\r|\n/', (string) $text ) as $line ) {
		$line = trim( $line );
		if ( '' === $line ) {
			continue;
		}
		if ( preg_match( '/^[-•·*]\s*(.+)$/u', $line, $m ) && $items ) {
			$last = count( $items ) - 1;
			if ( is_string( $items[ $last ] ) ) {
				$items[ $last ] = array(
					'text' => $items[ $last ],
					'sub'  => array(),
				);
			}
			$items[ $last ]['sub'][] = $m[1];
			continue;
		}
		$items[] = $line;
	}
	return $items;
}

/**
 * Caja de campos.
 */
function mb_member_meta_box() {
	add_meta_box( 'mb_member', 'Datos del integrante', 'mb_member_meta_box_html', 'mb_integrante', 'normal', 'high' );
}
add_action( 'add_meta_boxes', 'mb_member_meta_box' );

/**
 * HTML de la caja.
 *
 * @param WP_Post $post Entrada.
 */
function mb_member_meta_box_html( $post ) {
	$m = mb_member( $post->ID );
	wp_nonce_field( 'mb_member_save', 'mb_member_nonce' );
	?>
	<p>
		<label for="mb_grupo"><strong>Grupo</strong></label><br />
		<select id="mb_grupo" name="mb_grupo">
			<option value="fundador" <?php selected( $m['grupo'], 'fundador' ); ?>><?php echo esc_html( mb_get( 'equipo_group1' ) ); ?></option>
			<option value="staff" <?php selected( $m['grupo'], 'staff' ); ?>><?php echo esc_html( mb_get( 'equipo_group2' ) ); ?></option>
		</select>
	</p>
	<p>
		<label for="mb_cargo"><strong>Cargo</strong> <span class="description">(aparece arriba del nombre en la ficha, por ejemplo “Socio fundador”)</span></label><br />
		<input type="text" class="widefat" id="mb_cargo" name="mb_cargo" value="<?php echo esc_attr( $m['cargo'] ); ?>" />
	</p>
	<p>
		<label for="mb_resumen"><strong>Resumen</strong> <span class="description">(una línea debajo del nombre en la tarjeta)</span></label><br />
		<input type="text" class="widefat" id="mb_resumen" name="mb_resumen" value="<?php echo esc_attr( $m['resumen'] ); ?>" />
	</p>
	<p>
		<label for="mb_email"><strong>E-mail</strong></label><br />
		<input type="email" class="widefat" id="mb_email" name="mb_email" value="<?php echo esc_attr( $m['email'] ); ?>" />
	</p>
	<p>
		<label for="mb_trayectoria"><strong>Trayectoria</strong> <span class="description">(un ítem por línea; empiece la línea con “- ” para un subítem)</span></label><br />
		<textarea class="widefat" rows="10" id="mb_trayectoria" name="mb_trayectoria"><?php echo esc_textarea( $m['trayectoria'] ); ?></textarea>
	</p>
	<p class="description">La foto se elige en el recuadro “Foto”. El orden en la página se define con “Orden”, en Atributos.</p>
	<?php
}

/**
 * Guardado.
 *
 * @param int $post_id ID.
 */
function mb_member_save( $post_id ) {
	if ( ! isset( $_POST['mb_member_nonce'] ) || ! wp_verify_nonce( sanitize_key( wp_unslash( $_POST['mb_member_nonce'] ) ), 'mb_member_save' ) ) {
		return;
	}
	if ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) {
		return;
	}
	if ( ! current_user_can( 'edit_post', $post_id ) ) {
		return;
	}
	$grupo = isset( $_POST['mb_grupo'] ) && 'fundador' === $_POST['mb_grupo'] ? 'fundador' : 'staff';
	update_post_meta( $post_id, '_mb_grupo', $grupo );
	update_post_meta( $post_id, '_mb_cargo', sanitize_text_field( wp_unslash( $_POST['mb_cargo'] ?? '' ) ) );
	update_post_meta( $post_id, '_mb_resumen', sanitize_text_field( wp_unslash( $_POST['mb_resumen'] ?? '' ) ) );
	update_post_meta( $post_id, '_mb_email', sanitize_email( wp_unslash( $_POST['mb_email'] ?? '' ) ) );
	update_post_meta( $post_id, '_mb_trayectoria', sanitize_textarea_field( wp_unslash( $_POST['mb_trayectoria'] ?? '' ) ) );
}
add_action( 'save_post_mb_integrante', 'mb_member_save' );

/**
 * Orden por defecto en el escritorio: el de la página.
 *
 * @param WP_Query $query Consulta.
 */
function mb_admin_order( $query ) {
	if ( ! is_admin() || ! $query->is_main_query() ) {
		return;
	}
	if ( in_array( $query->get( 'post_type' ), array( 'mb_servicio', 'mb_integrante' ), true ) && ! $query->get( 'orderby' ) ) {
		$query->set( 'orderby', 'menu_order title' );
		$query->set( 'order', 'ASC' );
	}
}
add_action( 'pre_get_posts', 'mb_admin_order' );

/**
 * Placeholder del título.
 */
function mb_title_placeholder( $title, $post ) {
	if ( 'mb_integrante' === $post->post_type ) {
		return 'Nombre y título, por ejemplo “Cr. Juan Pérez”';
	}
	if ( 'mb_servicio' === $post->post_type ) {
		return 'Nombre del servicio';
	}
	return $title;
}
add_filter( 'enter_title_here', 'mb_title_placeholder', 10, 2 );

/* -------------------------------------------------------------------------
 * Consultas: vista de solo lectura.
 * ---------------------------------------------------------------------- */

/**
 * Caja con el contenido de la consulta.
 */
function mb_inquiry_meta_box() {
	add_meta_box( 'mb_inquiry', 'Mensaje', 'mb_inquiry_meta_box_html', 'mb_consulta', 'normal', 'high' );
	remove_meta_box( 'submitdiv', 'mb_consulta', 'side' );
}
add_action( 'add_meta_boxes', 'mb_inquiry_meta_box' );

/**
 * HTML de la consulta.
 *
 * @param WP_Post $post Entrada.
 */
function mb_inquiry_meta_box_html( $post ) {
	$fields = array(
		'Nombre'   => get_post_meta( $post->ID, '_mb_nombre', true ),
		'E-mail'   => get_post_meta( $post->ID, '_mb_email', true ),
		'Teléfono' => get_post_meta( $post->ID, '_mb_telefono', true ),
		'Asunto'   => get_post_meta( $post->ID, '_mb_asunto', true ),
		'Recibida' => get_the_date( 'j/n/Y H:i', $post ),
		'Correo'   => get_post_meta( $post->ID, '_mb_mail_status', true ),
	);
	echo '<table class="form-table"><tbody>';
	foreach ( $fields as $label => $value ) {
		if ( '' === $value ) {
			continue;
		}
		$out = esc_html( $value );
		if ( 'E-mail' === $label ) {
			$out = '<a href="' . esc_url( 'mailto:' . $value ) . '">' . esc_html( $value ) . '</a>';
		}
		printf( '<tr><th scope="row">%s</th><td>%s</td></tr>', esc_html( $label ), $out ); // phpcs:ignore WordPress.Security.EscapeOutput
	}
	echo '</tbody></table>';
	echo '<div style="white-space:pre-wrap;padding:12px 0;font-size:14px;line-height:1.6">' . esc_html( get_post_meta( $post->ID, '_mb_mensaje', true ) ) . '</div>';
}

/**
 * Columnas del listado de consultas.
 */
function mb_inquiry_columns( $columns ) {
	return array(
		'cb'        => $columns['cb'],
		'title'     => 'Asunto',
		'mb_nombre' => 'Nombre',
		'mb_email'  => 'E-mail',
		'date'      => 'Fecha',
	);
}
add_filter( 'manage_mb_consulta_posts_columns', 'mb_inquiry_columns' );

/**
 * Contenido de las columnas.
 */
function mb_inquiry_column( $column, $post_id ) {
	if ( 'mb_nombre' === $column ) {
		echo esc_html( get_post_meta( $post_id, '_mb_nombre', true ) );
	}
	if ( 'mb_email' === $column ) {
		echo esc_html( get_post_meta( $post_id, '_mb_email', true ) );
	}
}
add_action( 'manage_mb_consulta_posts_custom_column', 'mb_inquiry_column', 10, 2 );

/**
 * Columnas del equipo.
 */
function mb_member_columns( $columns ) {
	return array(
		'cb'       => $columns['cb'],
		'mb_foto'  => 'Foto',
		'title'    => 'Nombre',
		'mb_grupo' => 'Grupo',
		'mb_orden' => 'Orden',
	);
}
add_filter( 'manage_mb_integrante_posts_columns', 'mb_member_columns' );

/**
 * Contenido de las columnas del equipo.
 */
function mb_member_column( $column, $post_id ) {
	if ( 'mb_foto' === $column ) {
		echo get_the_post_thumbnail( $post_id, array( 60, 60 ), array( 'style' => 'width:60px;height:60px;object-fit:cover;border-radius:6px' ) );
	}
	if ( 'mb_grupo' === $column ) {
		$m = mb_member( $post_id );
		echo esc_html( 'fundador' === $m['grupo'] ? mb_get( 'equipo_group1' ) : mb_get( 'equipo_group2' ) );
	}
	if ( 'mb_orden' === $column ) {
		echo (int) get_post_field( 'menu_order', $post_id );
	}
}
add_action( 'manage_mb_integrante_posts_custom_column', 'mb_member_column', 10, 2 );
