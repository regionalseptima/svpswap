<?php
/**
 * Páginas y entradas individuales.
 *
 * @package MorenoBech
 */

defined( 'ABSPATH' ) || exit;

get_header();

while ( have_posts() ) :
	the_post();
	?>
	<main id="main" class="page wrap">
		<article <?php post_class(); ?>>
			<h1 class="page__title"><?php the_title(); ?></h1>
			<?php if ( is_single() ) : ?>
				<p class="page__meta"><?php echo esc_html( get_the_date() ); ?></p>
			<?php endif; ?>
			<div class="prose">
				<?php
				the_content();
				wp_link_pages();
				?>
			</div>
		</article>
	</main>
	<?php
endwhile;

get_footer();
