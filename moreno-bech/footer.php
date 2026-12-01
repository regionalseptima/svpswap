<?php
/**
 * Pie.
 *
 * @package MorenoBech
 */

defined( 'ABSPATH' ) || exit;
?>
<footer class="footer">
	<div class="wrap footer__inner">
		<p class="footer__brand">
			<?php
			$mb_logo = has_custom_logo() ? wp_get_attachment_image_url( get_theme_mod( 'custom_logo' ), 'medium' ) : MB_URI . '/assets/img/logo.png';
			?>
			<img class="footer__logo" src="<?php echo esc_url( $mb_logo ); ?>" alt="<?php echo esc_attr( get_bloginfo( 'name' ) ); ?>" loading="lazy" />
			<span><?php echo esc_html( mb_get( 'footer_about' ) ); ?></span>
		</p>
		<?php if ( has_nav_menu( 'pie' ) ) : ?>
			<nav class="footer__links" aria-label="<?php esc_attr_e( 'Pie de página', 'moreno-bech' ); ?>"><?php mb_menu_links( 'pie' ); ?></nav>
		<?php endif; ?>
		<p>© <?php echo esc_html( wp_date( 'Y' ) ); ?> <span translate="no"><?php bloginfo( 'name' ); ?></span><?php echo mb_get( 'address' ) ? ', ' . esc_html( mb_get( 'address' ) ) : ''; ?>.</p>
	</div>
</footer>

<?php
if ( is_front_page() ) {
	get_template_part( 'template-parts/team-sheet' );
}
wp_footer();
?>
</body>
</html>
