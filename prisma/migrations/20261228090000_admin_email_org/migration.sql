-- The official admin account signs in as admin@nnawca.org from now on. nnawca.com is no
-- longer registered, so anyone could buy it and receive that address's mail.
-- Same account, password and posts. Does nothing if another account already has the new address.
UPDATE "users"
SET "email" = 'admin@nnawca.org', "updated_at" = now()
WHERE "email" = 'admin@nnawca.com'
  AND NOT EXISTS (SELECT 1 FROM "users" WHERE lower("email") = 'admin@nnawca.org');
