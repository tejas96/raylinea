-- The studio's own test database, beside raylinea_test (03-test-database.sql). Runs on an empty data
-- directory; on an existing volume it is applied ONCE by hand, as infra/README.md says. CI runs it
-- after 01 and 02, then `migrate:studio` and the invariants on it.
--
-- A SEPARATE database, because the studio's tables are made by their own history
-- (packages/db/studio-migrations) and it holds no table of the product around the studio.
CREATE DATABASE raylinea_test_studio;

\connect raylinea_test_studio

-- The same connect-level privileges 02-databases.sql grants on the application database.
GRANT CONNECT ON DATABASE raylinea_test_studio TO app_runtime, app_admin, qa_readonly;
GRANT USAGE   ON SCHEMA   public               TO app_runtime, app_admin, qa_readonly;
GRANT CREATE  ON SCHEMA   public               TO app_admin;
