<?php

namespace App\Support;

use App\Models\CmsMedia;
use App\Models\CmsSiteContent;
use Illuminate\Support\Facades\Schema;

class SiteContent
{
    public function content(): array
    {
        if (! Schema::hasTable('cms_site_contents')) {
            return CmsSiteContent::defaults();
        }

        $site = CmsSiteContent::query()->where('key', 'default')->first();

        return $site ? $site->publicContent() : CmsSiteContent::defaults();
    }

    public function images(?array $content = null): array
    {
        $content ??= $this->content();
        $defaults = CmsSiteContent::imageDefaults();
        $ids = [];
        foreach (CmsSiteContent::mediaKeys() as $key) {
            if (! empty($content[$key])) {
                $ids[] = $content[$key];
            }
        }
        $mediaById = $ids === [] ? collect() : CmsMedia::query()->whereIn('id', $ids)->get()->keyBy('id');
        $images = [];

        foreach (CmsSiteContent::mediaKeys() as $key) {
            $media = isset($content[$key]) && $content[$key] ? $mediaById->get($content[$key]) : null;
            $fallback = $defaults[$key];
            $images[$key] = [
                'url' => $media ? $this->imageUrl($media) : url($fallback['url']),
                'alt' => $content[$this->imageAltKey($key)] ?: $fallback['alt'],
            ];
        }

        return $images;
    }

    public function imageAltKey(string $mediaKey): string
    {
        return CmsSiteContent::imageAltKey($mediaKey);
    }

    private function imageUrl(CmsMedia $media): string
    {
        $variants = $media->variants ?? [];
        $preferred = $media->preferred_variant;
        $variant = $preferred && isset($variants[$preferred])
            ? $preferred
            : (isset($variants['960_webp']) ? '960_webp' : (isset($variants['960_avif']) ? '960_avif' : 'original'));

        return route('public.media', [$media->id, str_replace('_', '-', $variant)], false);
    }
}
