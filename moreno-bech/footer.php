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
		<p><span class="brand__mark brand__mark--small" aria-hidden="true"><?php echo esc_html( mb_initials() ); ?></span> <span translate="no"><?php bloginfo( 'name' ); ?></span>. <?php echo esc_html( mb_get( 'footer_about' ) ); ?></p>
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
