-- Limit product image uploads to reasonable raster formats and size.
update storage.buckets
set file_size_limit = 10485760,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
where id = 'nexaluxe-products';
