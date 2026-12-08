-- 基线迁移：建立迁移版本记录。此后所有表结构变更都以新增迁移文件的方式完成，
-- 不要修改已发布的迁移文件。
-- +goose Up
SELECT 1;

-- +goose Down
SELECT 1;
