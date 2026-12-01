<?php
/**
 * Portada: inicio, servicios, el estudio, equipo y contacto.
 *
 * @package MorenoBech
 */

defined( 'ABSPATH' ) || exit;

get_header();

$mb_servicios = get_posts(
	array(
		'post_type'   => 'mb_servicio',
		'numberposts' => -1,
		'orderby'     => 'menu_order title',
		'order'       => 'ASC',
	)
);

$mb_equipo = get_posts(
	array(
		'post_type'   => 'mb_integrante',
		'numberposts' => -1,
		'orderby'     => 'menu_order title',
		'order'       => 'ASC',
	)
);

$mb_grupos = array(
	'fundador' => array(),
	'staff'    => array(),
);
$mb_people = array();
foreach ( $mb_equipo as $mb_person ) {
	$mb_m                          = mb_member( $mb_person->ID );
	$mb_grupos[ $mb_m['grupo'] ][] = $mb_person;

	$mb_people[ (string) $mb_person->ID ] = array(
		'name'  => get_the_title( $mb_person ),
		'role'  => $mb_m['cargo'],
		'photo' => (string) get_the_post_thumbnail_url( $mb_person, 'large' ),
		'email' => $mb_m['email'],
		'items' => mb_parse_trayectoria( $mb_m['trayectoria'] ),
	);
}

$mb_status = mb_contact_status();
?>

<main id="main">
	<section class="sheetpaper" id="top" aria-labelledby="hero-title">
		<div class="wrap sheetpaper__inner">
			<h1 id="hero-title" class="hero__title"><span class="hero__ink"><?php echo esc_html( mb_get( 'hero_title' ) ); ?></span></h1>
			<?php if ( mb_get( 'hero_lead' ) ) : ?>
				<p class="hero__lead"><?php echo esc_html( mb_get( 'hero_lead' ) ); ?></p>
			<?php endif; ?>
			<div class="hero__actions">
				<?php if ( mb_get( 'phone1' ) ) : ?>
					<a class="btn" href="<?php echo esc_url( mb_tel( mb_get( 'phone1' ) ) ); ?>"><?php echo esc_html( mb_get( 'hero_cta_call' ) ); ?></a>
				<?php endif; ?>
				<?php if ( mb_get( 'whatsapp' ) ) : ?>
					<a class="btn btn--quiet" href="<?php echo esc_url( 'https://wa.me/' . mb_digits( mb_get( 'whatsapp' ) ) ); ?>" target="_blank" rel="noopener"><?php echo esc_html( mb_get( 'hero_cta_wa' ) ); ?></a>
				<?php endif; ?>
			</div>
			<?php if ( mb_get( 'hero_where' ) ) : ?>
				<p class="hero__where"><?php echo esc_html( mb_get( 'hero_where' ) ); ?></p>
			<?php endif; ?>
		</div>
	</section>

	<?php if ( $mb_servicios ) : ?>
	<section class="block" id="servicios" aria-labelledby="servicios-title">
		<div class="wrap block__grid">
			<h2 id="servicios-title" class="block__label"><?php echo esc_html( mb_get( 'servicios_label' ) ); ?></h2>
			<div class="block__body">
				<?php if ( mb_get( 'servicios_intro' ) ) : ?>
					<p class="block__intro"><?php echo esc_html( mb_get( 'servicios_intro' ) ); ?></p>
				<?php endif; ?>
				<dl class="ledger">
					<?php foreach ( $mb_servicios as $mb_servicio ) : ?>
						<div class="ledger__row">
							<dt><?php echo esc_html( get_the_title( $mb_servicio ) ); ?></dt>
							<dd><?php echo esc_html( $mb_servicio->post_excerpt ); ?></dd>
						</div>
					<?php endforeach; ?>
				</dl>
			</div>
		</div>
	</section>
	<?php endif; ?>

	<section class="block" id="estudio" aria-labelledby="estudio-title">
		<div class="wrap block__grid">
			<h2 id="estudio-title" class="block__label"><?php echo esc_html( mb_get( 'estudio_label' ) ); ?></h2>
			<div class="block__body">
				<?php if ( mb_get( 'estudio_intro' ) ) : ?>
					<p class="block__intro"><?php echo esc_html( mb_get( 'estudio_intro' ) ); ?></p>
				<?php endif; ?>
				<dl class="values">
					<?php for ( $mb_i = 1; $mb_i <= 4; $mb_i++ ) : ?>
						<?php if ( mb_get( "value{$mb_i}_title" ) ) : ?>
							<div>
								<dt><?php echo esc_html( mb_get( "value{$mb_i}_title" ) ); ?></dt>
								<dd><?php echo esc_html( mb_get( "value{$mb_i}_text" ) ); ?></dd>
							</div>
						<?php endif; ?>
					<?php endfor; ?>
				</dl>
				<?php if ( mb_get( 'quote_text' ) ) : ?>
					<blockquote class="quote">
						<p><?php echo esc_html( mb_get( 'quote_text' ) ); ?></p>
						<?php if ( mb_get( 'quote_author' ) ) : ?>
							<cite><?php echo esc_html( mb_get( 'quote_author' ) ); ?></cite>
						<?php endif; ?>
					</blockquote>
				<?php endif; ?>
			</div>
		</div>
	</section>

	<?php if ( $mb_equipo ) : ?>
	<section class="block" id="equipo" aria-labelledby="equipo-title">
		<div class="wrap block__grid">
			<h2 id="equipo-title" class="block__label"><?php echo esc_html( mb_get( 'equipo_label' ) ); ?></h2>
			<div class="block__body">
				<?php
				$mb_group_labels = array(
					'fundador' => mb_get( 'equipo_group1' ),
					'staff'    => mb_get( 'equipo_group2' ),
				);
				foreach ( $mb_grupos as $mb_grupo => $mb_members ) :
					if ( ! $mb_members ) {
						continue;
					}
					?>
					<h3 class="team__group"><?php echo esc_html( $mb_group_labels[ $mb_grupo ] ); ?></h3>
					<div class="team<?php echo 'fundador' === $mb_grupo ? ' team--founders' : ''; ?>">
						<?php foreach ( $mb_members as $mb_person ) : ?>
							<?php $mb_m = mb_member( $mb_person->ID ); ?>
							<button class="person" type="button" data-person="<?php echo esc_attr( $mb_person->ID ); ?>">
								<span class="person__photo">
									<?php
									if ( has_post_thumbnail( $mb_person ) ) {
										echo get_the_post_thumbnail(
											$mb_person,
											'mb-equipo',
											array(
												'alt'     => '',
												'loading' => 'lazy',
												'sizes'   => 'fundador' === $mb_grupo ? '(min-width: 900px) 480px, (min-width: 560px) 50vw, 100vw' : '(min-width: 1100px) 240px, (min-width: 560px) 50vw, 100vw',
											)
										);
									} else {
										$mb_initial = mb_substr( preg_replace( '/^(Cr|Cdra|Cra|Sr|Sra|Lic|Dr|Dra)\.\s*/u', '', get_the_title( $mb_person ) ), 0, 1 );
										echo '<span class="person__placeholder" aria-hidden="true">' . esc_html( $mb_initial ) . '</span>';
									}
									?>
								</span>
								<span class="person__name"><?php echo esc_html( get_the_title( $mb_person ) ); ?></span>
								<?php if ( $mb_m['resumen'] ) : ?>
									<span class="person__role"><?php echo esc_html( $mb_m['resumen'] ); ?></span>
								<?php endif; ?>
								<?php if ( $mb_m['trayectoria'] ) : ?>
									<span class="person__more"><?php esc_html_e( 'Ver trayectoria', 'moreno-bech' ); ?></span>
								<?php endif; ?>
							</button>
						<?php endforeach; ?>
					</div>
				<?php endforeach; ?>
			</div>
		</div>
	</section>
	<script type="application/json" id="mb-people"><?php echo wp_json_encode( $mb_people, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE ); ?></script>
	<?php endif; ?>

	<section class="block block--contact" id="contacto" aria-labelledby="contacto-title">
		<div class="wrap block__grid">
			<h2 id="contacto-title" class="block__label"><?php echo esc_html( mb_get( 'contacto_label' ) ); ?></h2>
			<div class="block__body contact">
				<div class="contact__info">
					<?php if ( mb_get( 'contacto_intro' ) ) : ?>
						<p class="block__intro"><?php echo esc_html( mb_get( 'contacto_intro' ) ); ?></p>
					<?php endif; ?>
					<dl class="channels">
						<?php if ( mb_get( 'phone1' ) || mb_get( 'phone2' ) ) : ?>
							<div>
								<dt><?php esc_html_e( 'Teléfono', 'moreno-bech' ); ?></dt>
								<dd>
									<?php foreach ( array( 'phone1', 'phone2' ) as $mb_phone ) : ?>
										<?php if ( mb_get( $mb_phone ) ) : ?>
											<a href="<?php echo esc_url( mb_tel( mb_get( $mb_phone ) ) ); ?>"><?php echo esc_html( mb_get( $mb_phone ) ); ?></a>
										<?php endif; ?>
									<?php endforeach; ?>
								</dd>
							</div>
						<?php endif; ?>
						<?php if ( mb_get( 'whatsapp' ) ) : ?>
							<div>
								<dt>WhatsApp</dt>
								<dd><a href="<?php echo esc_url( 'https://wa.me/' . mb_digits( mb_get( 'whatsapp' ) ) ); ?>" target="_blank" rel="noopener"><?php echo esc_html( mb_get( 'whatsapp' ) ); ?></a></dd>
							</div>
						<?php endif; ?>
						<?php if ( mb_get( 'email' ) ) : ?>
							<div>
								<dt>E-mail</dt>
								<dd><a href="<?php echo esc_url( 'mailto:' . mb_get( 'email' ) ); ?>" translate="no"><?php echo esc_html( mb_get( 'email' ) ); ?></a></dd>
							</div>
						<?php endif; ?>
						<?php if ( mb_get( 'address' ) ) : ?>
							<div>
								<dt><?php esc_html_e( 'Dirección', 'moreno-bech' ); ?></dt>
								<dd>
									<?php if ( mb_get( 'maps_url' ) ) : ?>
										<a href="<?php echo esc_url( mb_get( 'maps_url' ) ); ?>" target="_blank" rel="noopener"><?php echo esc_html( mb_get( 'address' ) ); ?></a>
									<?php else : ?>
										<span><?php echo esc_html( mb_get( 'address' ) ); ?></span>
									<?php endif; ?>
								</dd>
							</div>
						<?php endif; ?>
					</dl>
				</div>

				<form class="form" data-form data-form-native method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>" novalidate>
					<input type="hidden" name="action" value="mb_contacto" />
					<?php wp_nonce_field( 'mb_contact', 'mb_contact_nonce' ); ?>
					<div class="form__trap" aria-hidden="true">
						<label for="f-website">No completar</label>
						<input id="f-website" name="website" tabindex="-1" autocomplete="off" />
					</div>

					<?php if ( $mb_status ) : ?>
						<p class="form__status form__status--<?php echo esc_attr( $mb_status['type'] ); ?>" role="status"><?php echo esc_html( $mb_status['text'] ); ?></p>
					<?php endif; ?>

					<div class="field">
						<label for="f-nombre"><?php esc_html_e( 'Nombre', 'moreno-bech' ); ?></label>
						<input id="f-nombre" aria-describedby="f-nombre-hint" name="nombre" autocomplete="name" placeholder="Juan Pérez…" required />
						<p class="field__hint" id="f-nombre-hint" aria-live="polite"></p>
					</div>
					<div class="field-row">
						<div class="field">
							<label for="f-email">E-mail</label>
							<input id="f-email" aria-describedby="f-email-hint" name="email" type="email" autocomplete="email" inputmode="email" spellcheck="false" placeholder="nombre@empresa.com…" required />
							<p class="field__hint" id="f-email-hint" aria-live="polite"></p>
						</div>
						<div class="field">
							<label for="f-tel"><?php esc_html_e( 'Teléfono', 'moreno-bech' ); ?> <span class="optional">(<?php esc_html_e( 'opcional', 'moreno-bech' ); ?>)</span></label>
							<input id="f-tel" aria-describedby="f-tel-hint" name="telefono" type="tel" autocomplete="tel" inputmode="tel" placeholder="223 000-0000…" />
							<p class="field__hint" id="f-tel-hint" aria-live="polite"></p>
						</div>
					</div>
					<div class="field">
						<label for="f-asunto"><?php esc_html_e( 'Asunto', 'moreno-bech' ); ?></label>
						<input id="f-asunto" aria-describedby="f-asunto-hint" name="asunto" autocomplete="off" placeholder="Liquidación de ganancias…" required />
						<p class="field__hint" id="f-asunto-hint" aria-live="polite"></p>
					</div>
					<div class="field">
						<label for="f-msg"><?php esc_html_e( 'Mensaje', 'moreno-bech' ); ?></label>
						<textarea id="f-msg" aria-describedby="f-msg-hint" name="mensaje" rows="5" autocomplete="off" required></textarea>
						<p class="field__hint" id="f-msg-hint" aria-live="polite"></p>
					</div>
					<p class="form__error" data-form-error role="alert"></p>
					<button class="btn btn--block" type="submit">
						<span class="btn__label" data-label><?php esc_html_e( 'Enviar consulta', 'moreno-bech' ); ?></span>
					</button>
				</form>
			</div>
		</div>
	</section>
</main>

<?php
get_footer();
