<?php
namespace SiteTheme;
defined('ABSPATH') || exit;
require_once dirname(__DIR__) . '/record-context.php';

/** Read an explicitly registered record type and its explicitly named data block. */
function collection_records(string $type, string $block_name): array {
    return array_map(function ($post) use ($type, $block_name) {
        $all = blocks($post->post_content);
        $data = [];
        foreach ($all as $block) {
            if ($block['name'] === $block_name) {
                $data = $block['attrs']['data'] ?? [];
                break;
            }
        }
        if (is_array($data['image'] ?? null)) {
            $data['alt'] = $data['image']['alt'] ?? '';
            $data['image'] = $data['image']['url'] ?? '';
        }
        return array_merge($data, record_context($post), [
            'extraBlocks' => array_values(array_filter($all, fn($block) => $block['name'] !== $block_name)),
            'id' => $post->ID,
            'title' => $post->post_title,
            'slug' => $post->post_name,
            ...(is_post_type_viewable($type) ? ['url' => public_path(get_permalink($post))] : []),
        ]);
    }, array_values(array_filter(published($type), fn($post) => !$post->post_password)));
}
