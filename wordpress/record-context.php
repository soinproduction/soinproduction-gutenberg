<?php
namespace SiteTheme;
defined('ABSPATH') || exit;

/** Resolve only explicitly saved links; no public editor catalogue is needed. */
function public_record_url(int $id): string {
    if ($id <= 0) return '';
    $post = get_post($id);
    return $post && $post->post_status === 'publish' && !$post->post_password && is_post_type_viewable($post->post_type)
        ? public_path(get_permalink($post)) : '';
}
function hydrate_record_links($value) {
    if (!is_array($value)) return $value;
    if (!empty($value['linkId']) && array_key_exists('url', $value)) $value['url'] = public_record_url((int) $value['linkId']);
    return array_map(__NAMESPACE__ . '\\hydrate_record_links', $value);
}

/** One record identity for document rendering, linked cards and collection records. */
function record_context($post): array {
    $taxonomies = [];
    foreach (get_object_taxonomies($post->post_type, 'objects') as $name => $taxonomy) {
        if (!$taxonomy->public && !$taxonomy->show_in_rest) continue;
        $ids = wp_get_object_terms($post->ID, $name, ['fields' => 'ids']);
        $taxonomies[$name] = is_wp_error($ids) ? [] : array_values(array_map('intval', $ids));
    }
    $saved = get_post_meta($post->ID, 'site_record', true);
    return array_merge(is_array($saved) ? hydrate_record_links($saved) : [], [
        'id' => (int) $post->ID,
        'type' => $post->post_type,
        'slug' => $post->post_name,
        'url' => is_post_type_viewable($post->post_type) ? public_path(get_permalink($post)) : '',
        'title' => $post->post_title,
        'excerpt' => $post->post_excerpt,
        'taxonomies' => $taxonomies ?: new \stdClass(),
    ]);
}

/** The same page context is available to PHP layout slots and browser islands. */
function current_record_context(): array {
    $post = get_queried_object();
    return $post instanceof \WP_Post ? record_context($post) : [];
}
