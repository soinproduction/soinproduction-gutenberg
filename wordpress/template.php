<?php
namespace SiteTheme;
defined( 'ABSPATH' ) || exit;
?>
<!doctype html>
<html <?php language_attributes(); ?>>
<head>
    <meta charset="<?php bloginfo( 'charset' ); ?>">
    <meta name="viewport" content="width=device-width, initial-scale=1"><?php wp_head(); ?>
</head>
<body <?php body_class(); ?>><?php wp_body_open(); ?>
    <div id="site-header-root"><?php echo Rendering\layout_part( 'header', wordpress_site() ); ?></div>
    <main id="main-content" tabindex="-1">
        <?php if ( have_posts() ):while ( have_posts() ):the_post();
            if ( ! is_singular() ) {
                echo '<h2><a href="' . esc_url( get_permalink() ) . '">' . esc_html( get_the_title() ) . '</a></h2>';
            }
            the_content();endwhile;
            the_posts_pagination(); else: ?><h1><?php esc_html_e( 'Page not found' ); ?></h1><?php endif; ?>
    </main>
    <div id="site-footer-root"><?php echo Rendering\layout_part( 'footer', wordpress_site() ); ?></div>
    <?php wp_footer(); ?>
</body>
</html>
