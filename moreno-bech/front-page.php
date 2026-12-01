<?php
/**
 * Portada: inicio, servicios, equipo, cómo trabajamos y contacto.
 *
 * @package MorenoBech
 */

defined( 'ABSPATH' ) || exit;

get_header();

$mb_groups = mb_service_groups();

$mb_equipo = get_posts(
	array(
		'post_type'   => 'mb_integrante',
		'numberposts' => -1,
		'orderby'     => 'menu_order title',
		'order'       => 'ASC',
	)
);

$mb_founders = array();
$mb_staff    = array();
$mb_people   = array();
foreach ( $mb_equipo as $mb_person ) {
	$mb_m = mb_member( $mb_person->ID );
	if ( 'fundador' === $mb_m['grupo'] ) {
		$mb_founders[] = $mb_person;
	} else {
		$mb_staff[] = $mb_person;
	}
	$mb_people[ (string) $mb_person->ID ] = array(
		'name'  => get_the_title( $mb_person ),
		'role'  => $mb_m['cargo'],
		'photo' => (string) get_the_post_thumbnail_url( $mb_person, 'large' ),
		'email' => $mb_m['email'],
		'items' => mb_parse_trayectoria( $mb_m['trayectoria'] ),
	);
}

$mb_status = mb_contact_status();

/**
 * Inicial para una persona sin foto.
 */
$mb_initial = static function ( $post ) {
	return mb_substr( preg_replace( '/^(Cr|Cdra|Cra|Sr|Sra|Lic|Dr|Dra)\.\s*/u', '', get_the_title( $post ) ), 0, 1 );
};
?>

<main id="main">
	<section class="hero" id="top" aria-labelledby="hero-title">
		<span class="hero__mark" aria-hidden="true"><?php echo esc_html( mb_initials() ); ?></span>
		<div class="wrap hero__inner">
			<h1 id="hero-title" class="hero__title"><?php echo esc_html( mb_get( 'hero_title' ) ); ?></h1>
			<?php if ( mb_get( 'hero_lead' ) ) : ?>
				<p class="hero__lead"><?php echo esc_html( mb_get( 'hero_lead' ) ); ?></p>
			<?php endif; ?>
			<div class="hero__actions">
				<?php if ( mb_get( 'phone1' ) ) : ?>
					<a class="btn btn--light" href="<?php echo esc_url( mb_tel( mb_get( 'phone1' ) ) ); ?>"><?php echo esc_html( mb_get( 'hero_cta_call' ) ); ?></a>
				<?php endif; ?>
				<?php if ( mb_get( 'whatsapp' ) ) : ?>
					<a class="btn btn--outline" href="<?php echo esc_url( 'https://wa.me/' . mb_digits( mb_get( 'whatsapp' ) ) ); ?>" target="_blank" rel="noopener"><?php echo esc_html( mb_get( 'hero_cta_wa' ) ); ?></a>
				<?php endif; ?>
			</div>
			<?php if ( mb_get( 'hero_where' ) ) : ?>
				<p class="hero__where"><?php echo esc_html( mb_get( 'hero_where' ) ); ?></p>
			<?php endif; ?>
		</div>
	</section>

	<?php if ( $mb_groups ) : ?>
	<section class="section" id="servicios" aria-labelledby="servicios-title">
		<div class="wrap">
			<header class="section__head">
				<h2 id="servicios-title" class="section__title"><?php echo esc_html( mb_get( 'servicios_label' ) ); ?></h2>
				<?php if ( mb_get( 'servicios_intro' ) ) : ?>
					<p class="section__lead"><?php echo esc_html( mb_get( 'servicios_intro' ) ); ?></p>
				<?php endif; ?>
			</header>

			<div class="services">
				<?php foreach ( $mb_groups as $mb_group ) : ?>
					<div class="service-group">
						<?php if ( $mb_group['title'] ) : ?>
							<h3 class="service-group__title"><?php echo esc_html( $mb_group['title'] ); ?></h3>
						<?php endif; ?>
						<dl class="service-group__list">
							<?php foreach ( $mb_group['items'] as $mb_service ) : ?>
								<div>
									<dt><?php echo esc_html( get_the_title( $mb_service ) ); ?></dt>
									<?php if ( $mb_service->post_excerpt ) : ?>
										<dd><?php echo esc_html( $mb_service->post_excerpt ); ?></dd>
									<?php endif; ?>
								</div>
							<?php endforeach; ?>
						</dl>
					</div>
				<?php endforeach; ?>
			</div>
		</div>
	</section>
	<?php endif; ?>

	<?php if ( $mb_equipo ) : ?>
	<section class="section<?php echo $mb_groups ? ' section--team' : ''; ?>" id="equipo" aria-labelledby="equipo-title">
		<div class="wrap">
			<header class="section__head">
				<h2 id="equipo-title" class="section__title"><?php echo esc_html( mb_get( 'equipo_label' ) ); ?></h2>
				<?php if ( mb_get( 'equipo_intro' ) ) : ?>
					<p class="section__lead"><?php echo esc_html( mb_get( 'equipo_intro' ) ); ?></p>
				<?php endif; ?>
			</header>

			<?php if ( $mb_founders ) : ?>
				<h3 class="sr-only"><?php echo esc_html( mb_get( 'equipo_group1' ) ); ?></h3>
				<div class="founders">
					<?php foreach ( $mb_founders as $mb_person ) : ?>
						<?php
						$mb_m     = mb_member( $mb_person->ID );
						$mb_items = mb_parse_trayectoria( $mb_m['trayectoria'] );
						$mb_facts = array_slice( array_values( array_filter( $mb_items, 'is_string' ) ), 0, 3 );
						?>
						<article class="founder">
							<?php if ( has_post_thumbnail( $mb_person ) ) : ?>
								<?php
								echo get_the_post_thumbnail(
									$mb_person,
									'mb-equipo',
									array(
										'class'   => 'founder__photo',
										'alt'     => get_the_title( $mb_person ),
										'loading' => 'lazy',
										'sizes'   => '(min-width: 760px) 560px, 100vw',
									)
								);
								?>
							<?php else : ?>
								<span class="person__placeholder founder__photo" aria-hidden="true"><?php echo esc_html( $mb_initial( $mb_person ) ); ?></span>
							<?php endif; ?>
							<div class="founder__text">
								<h4 class="founder__name"><?php echo esc_html( get_the_title( $mb_person ) ); ?></h4>
								<?php if ( $mb_m['cargo'] ) : ?>
									<p class="founder__role"><?php echo esc_html( $mb_m['cargo'] ); ?></p>
								<?php endif; ?>
								<?php if ( $mb_facts ) : ?>
									<ul class="founder__facts">
										<?php foreach ( $mb_facts as $mb_fact ) : ?>
											<li><?php echo esc_html( $mb_fact ); ?></li>
										<?php endforeach; ?>
									</ul>
								<?php endif; ?>
								<?php if ( count( $mb_items ) > count( $mb_facts ) || $mb_m['email'] ) : ?>
									<button class="link-button" type="button" data-person="<?php echo esc_attr( $mb_person->ID ); ?>"><?php esc_html_e( 'Trayectoria completa', 'moreno-bech' ); ?></button>
								<?php endif; ?>
							</div>
						</article>
					<?php endforeach; ?>
				</div>
			<?php endif; ?>

			<?php if ( $mb_staff ) : ?>
				<h3 class="staff__title"><?php echo esc_html( mb_get( 'equipo_group2' ) ); ?></h3>
				<ul class="staff">
					<?php foreach ( $mb_staff as $mb_person ) : ?>
						<?php $mb_m = mb_member( $mb_person->ID ); ?>
						<li>
							<button class="person" type="button" data-person="<?php echo esc_attr( $mb_person->ID ); ?>">
								<?php if ( has_post_thumbnail( $mb_person ) ) : ?>
									<?php
									echo get_the_post_thumbnail(
										$mb_person,
										'mb-equipo',
										array(
											'class'   => 'person__photo',
											'alt'     => '',
											'loading' => 'lazy',
											'sizes'   => '(min-width: 900px) 270px, 50vw',
										)
									);
									?>
								<?php else : ?>
									<span class="person__placeholder" aria-hidden="true"><?php echo esc_html( $mb_initial( $mb_person ) ); ?></span>
								<?php endif; ?>
								<span class="person__name"><?php echo esc_html( get_the_title( $mb_person ) ); ?></span>
								<?php if ( $mb_m['resumen'] ) : ?>
									<span class="person__role"><?php echo esc_html( $mb_m['resumen'] ); ?></span>
								<?php endif; ?>
							</button>
						</li>
					<?php endforeach; ?>
				</ul>
			<?php endif; ?>
		</div>
	</section>
	<script type="application/json" id="mb-people"><?php echo wp_json_encode( $mb_people, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE ); ?></script>
	<?php endif; ?>

	<section class="values-band" aria-labelledby="valores-title">
		<div class="wrap values-band__inner">
			<h2 id="valores-title" class="values-band__title"><?php echo esc_html( mb_get( 'values_title' ) ); ?></h2>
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
	</section>

	<section class="contact" id="contacto" aria-labelledby="contacto-title">
		<div class="wrap contact__inner">
			<div class="contact__info">
				<h2 id="contacto-title" class="section__title"><?php echo esc_html( mb_get( 'contacto_label' ) ); ?></h2>
				<?php if ( mb_get( 'contacto_intro' ) ) : ?>
					<p class="section__lead"><?php echo esc_html( mb_get( 'contacto_intro' ) ); ?></p>
				<?php endif; ?>

				<?php if ( mb_get( 'phone1' ) || mb_get( 'phone2' ) ) : ?>
					<ul class="phones">
						<?php foreach ( array( 'phone1', 'phone2' ) as $mb_phone ) : ?>
							<?php if ( mb_get( $mb_phone ) ) : ?>
								<li><a href="<?php echo esc_url( mb_tel( mb_get( $mb_phone ) ) ); ?>"><?php echo esc_html( mb_get( $mb_phone ) ); ?></a></li>
							<?php endif; ?>
						<?php endforeach; ?>
					</ul>
				<?php endif; ?>
				<dl class="channels">
					<?php if ( mb_get( 'whatsapp' ) ) : ?>
						<div><dt>WhatsApp</dt><dd><a href="<?php echo esc_url( 'https://wa.me/' . mb_digits( mb_get( 'whatsapp' ) ) ); ?>" target="_blank" rel="noopener"><?php echo esc_html( mb_get( 'whatsapp' ) ); ?></a></dd></div>
					<?php endif; ?>
					<?php if ( mb_get( 'email' ) ) : ?>
						<div><dt>E-mail</dt><dd><a href="<?php echo esc_url( 'mailto:' . mb_get( 'email' ) ); ?>" translate="no"><?php echo esc_html( mb_get( 'email' ) ); ?></a></dd></div>
					<?php endif; ?>
					<?php if ( mb_get( 'address' ) ) : ?>
						<div>
							<dt><?php esc_html_e( 'Dirección', 'moreno-bech' ); ?></dt>
							<dd>
								<?php if ( mb_get( 'maps_url' ) ) : ?>
									<a href="<?php echo esc_url( mb_get( 'maps_url' ) ); ?>" target="_blank" rel="noopener"><?php echo esc_html( mb_get( 'address' ) ); ?></a>
								<?php else : ?>
									<?php echo esc_html( mb_get( 'address' ) ); ?>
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

				<?php if ( mb_get( 'form_title' ) ) : ?>
					<h3 class="form__title"><?php echo esc_html( mb_get( 'form_title' ) ); ?></h3>
				<?php endif; ?>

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
				<button class="btn btn--primary btn--block" type="submit">
					<span class="btn__label" data-label><?php esc_html_e( 'Enviar consulta', 'moreno-bech' ); ?></span>
				</button>
			</form>
		</div>
	</section>
</main>

<?php
get_footer();
