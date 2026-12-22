-- Default avatars were stored as URLs on website-assets.shubhamdatarkar.com, which
-- no longer exists (every image 404s). The same files now ship with the site, so
-- point the stored URLs at them. Only that exact prefix is touched: uploaded photos
-- are left alone. Idempotent.
UPDATE "profiles"
SET "photo_url" = replace("photo_url", 'https://website-assets.shubhamdatarkar.com/images/sd/website/icons/avatar-icons/', 'https://nnawca.org/avatars/')
WHERE "photo_url" LIKE 'https://website-assets.shubhamdatarkar.com/images/sd/website/icons/avatar-icons/sd-%';

UPDATE "notifications"
SET "image_url" = replace("image_url", 'https://website-assets.shubhamdatarkar.com/images/sd/website/icons/avatar-icons/', 'https://nnawca.org/avatars/')
WHERE "image_url" LIKE 'https://website-assets.shubhamdatarkar.com/images/sd/website/icons/avatar-icons/sd-%';
