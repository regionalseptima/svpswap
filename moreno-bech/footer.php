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
		<p class="footer__about"><span translate="no"><?php bloginfo( 'name' ); ?></span>. <?php echo esc_html( mb_get( 'footer_about' ) ); ?></p>
		<?php if ( has_nav_menu( 'pie' ) ) : ?>
			<nav class="footer__links" aria-label="<?php esc_attr_e( 'Pie de página', 'moreno-bech' ); ?>"><?php mb_menu_links( 'pie' ); ?></nav>
		<?php endif; ?>
		<p class="footer__legal">© <?php echo esc_html( wp_date( 'Y' ) ); ?> <span translate="no"><?php bloginfo( 'name' ); ?></span><?php echo mb_get( 'hero_where' ) ? ', ' . esc_html( mb_get( 'hero_where' ) ) : ''; ?>.</p>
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
