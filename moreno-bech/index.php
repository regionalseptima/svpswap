<?php
/**
 * Listado de entradas (y respaldo general).
 *
 * @package MorenoBech
 */

defined( 'ABSPATH' ) || exit;

get_header();
?>
<main id="main" class="page wrap">
	<h1 class="page__title">
		<?php
		if ( is_home() ) {
			single_post_title();
		} elseif ( is_search() ) {
			/* translators: %s: término buscado. */
			printf( esc_html__( 'Resultados para “%s”', 'moreno-bech' ), esc_html( get_search_query() ) );
		} else {
			the_archive_title();
		}
		?>
	</h1>

	<?php if ( have_posts() ) : ?>
		<div class="post-list">
			<?php
			while ( have_posts() ) :
				the_post();
				?>
				<article <?php post_class(); ?>>
					<h2><a href="<?php the_permalink(); ?>"><?php the_title(); ?></a></h2>
					<p class="page__meta"><?php echo esc_html( get_the_date() ); ?></p>
					<p><?php echo esc_html( get_the_excerpt() ); ?></p>
				</article>
			<?php endwhile; ?>
		</div>
		<nav class="pagination" aria-label="<?php esc_attr_e( 'Paginación', 'moreno-bech' ); ?>">
			<?php
			previous_posts_link( __( 'Más recientes', 'moreno-bech' ) );
			next_posts_link( __( 'Anteriores', 'moreno-bech' ) );
			?>
		</nav>
	<?php else : ?>
		<div class="prose">
			<p><?php esc_html_e( 'Todavía no hay publicaciones. Vuelva a la página de inicio para ver los servicios del estudio.', 'moreno-bech' ); ?></p>
			<p><a class="btn btn--primary" href="<?php echo esc_url( home_url( '/' ) ); ?>"><?php esc_html_e( 'Ir al inicio', 'moreno-bech' ); ?></a></p>
		</div>
	<?php endif; ?>
</main>
<?php
get_footer();
