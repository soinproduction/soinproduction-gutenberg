<?php
namespace SiteTheme;
defined('ABSPATH') || exit;

/** The CMS toolbar opens the configured renderer, including Kit's active dev port. */
add_action('admin_bar_menu', function (\WP_Admin_Bar $bar) {
    if (!is_admin() || render_mode() !== 'next' || !defined('SITE_FRONTEND_URL')) return;
    foreach (['site-name', 'view-site'] as $id) {
        $node = $bar->get_node($id);
        if ($node) $bar->add_node(array_merge((array) $node, ['href' => frontend_url('/')]));
    }
}, 90);

/** Edited SVG artwork keeps its attachment ID and gets a fresh, stable cache key. */
add_filter('wp_get_attachment_url', static function ($url, $id) {
    if (get_post_mime_type($id) !== 'image/svg+xml') return $url;
    $file = get_attached_file($id);
    return is_file($file) ? add_query_arg('ver', filemtime($file), $url) : $url;
}, 10, 2);

/** The link picker follows public records and their WordPress routing. */
add_filter('site_editor_data', function (array $data): array {
    $links = [];
    foreach (get_post_types(['public' => true], 'objects') as $type) {
        if ($type->name === 'attachment') continue;
        foreach (published($type->name) as $post) {
            if ($post->post_password) continue;
            $links[] = [
                'id' => $post->ID,
                'title' => $post->post_title,
                'url' => public_path(get_permalink($post)),
                'kind' => $type->labels->singular_name,
                'key' => $type->name . ':' . $post->ID,
            ];
        }
    }
    $data['linkRecords'] = $links;
    return $data;
});

add_action( 'enqueue_block_assets', static function (): void {
    if ( ! is_admin() ) {
        return;
    }

    $stylesheet = wp_get_global_settings( ['custom', 'font', 'stylesheet'] );
    $url = is_string( $stylesheet ) ? json_decode( $stylesheet, true ) : null;
    if ( is_string( $url ) && $url !== '' ) {
        wp_enqueue_style( 'site-fonts', $url, [], null );
    }
} );

/** A lightweight public existence check uses the same routing and visibility rules as the page API. */
add_action('rest_api_init', function () {
    register_rest_route('site/v1', '/resolve', [
        'methods' => \WP_REST_Server::READABLE,
        'permission_callback' => '__return_true',
        'args' => ['path' => ['type' => 'string', 'default' => '']],
        'callback' => function (\WP_REST_Request $request) {
            $post = resolve_public_page(trim((string) $request->get_param('path'), '/'));
            $exists = $post && $post->post_status === 'publish' && !$post->post_password;
            $response = new \WP_REST_Response(['exists' => (bool) $exists], $exists ? 200 : 404);
            $response->header('X-Site-Page', $exists ? 'found' : 'missing');
            $response->header('Cache-Control', 'no-store');
            return $response;
        },
    ]);
});
