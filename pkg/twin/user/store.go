package user

import (
	"context"
	"database/sql"
	"errors"
	"strings"
	"time"

	"harns-platform/pkg/twin/apis/response"
	"harns-platform/pkg/twin/sqlcompat"
)

// Store abstracts persistence operations for users (implemented by MySQLStore).
type Store interface {
	List(ctx context.Context, q ListQuery) ([]*User, int64, error)
	GetByID(ctx context.Context, id string) (*User, error)
	GetByUserName(ctx context.Context, userName string) (*User, error)
	Create(ctx context.Context, u *User) error
	Update(ctx context.Context, u *User) error
	UpdatePassword(ctx context.Context, id, hash, operator string) error
	UpdateStatus(ctx context.Context, id, status, operator string) error
	RecordLoginSuccess(ctx context.Context, id string, at time.Time) error
	RecordLoginFailure(ctx context.Context, id string, failures int, lockedUntil *time.Time) error
	Delete(ctx context.Context, id string) error
}

// MySQLStore implements Store backed by MySQL.
type MySQLStore struct {
	db *sql.DB
}

func NewMySQLStore(db *sql.DB) *MySQLStore {
	return &MySQLStore{db: db}
}

// NewSQLStore returns a SQL-backed user store compatible with both MySQL and SQLite.
func NewSQLStore(db *sql.DB) *MySQLStore {
	return &MySQLStore{db: db}
}

const userSelectCols = `
	id, version, user_name, password, user_no, nick_name, gender, mail, phone, note,
	last_login_time, login_failure_times, locked_until, expire_times, status,
	created_user, updated_user, created_time, updated_time
`

func scanUser(scanner interface{ Scan(dest ...any) error }) (*User, error) {
	var u User
	var rawLastLogin, rawLockedUntil, rawCreated, rawUpdated any
	err := scanner.Scan(
		&u.ID, &u.Version, &u.UserName, &u.Password, &u.UserNo, &u.NickName,
		&u.Gender, &u.Mail, &u.Phone, &u.Note,
		&rawLastLogin, &u.LoginFailureTimes, &rawLockedUntil, &u.ExpireTimes, &u.Status,
		&u.CreatedUser, &u.UpdatedUser, &rawCreated, &rawUpdated,
	)
	if err != nil {
		return nil, err
	}
	if t, parseErr := sqlcompat.ParseNullTime(rawLastLogin); parseErr == nil {
		u.LastLoginTime = t
	}
	if t, parseErr := sqlcompat.ParseNullTime(rawLockedUntil); parseErr == nil {
		u.LockedUntil = t
	}
	if t, parseErr := sqlcompat.ParseTime(rawCreated); parseErr == nil {
		u.CreatedTime = t
	}
	if t, parseErr := sqlcompat.ParseTime(rawUpdated); parseErr == nil {
		u.UpdatedTime = t
	}
	return &u, nil
}

func (s *MySQLStore) List(ctx context.Context, q ListQuery) ([]*User, int64, error) {
	q.NormalizeOrAll()
	var where []string
	var args []any

	if kw := strings.TrimSpace(q.Keyword); kw != "" {
		like := "%" + kw + "%"
		where = append(where, "(user_name LIKE ? OR nick_name LIKE ? OR user_no LIKE ? OR phone LIKE ? OR mail LIKE ?)")
		args = append(args, like, like, like, like, like)
	}
	if st := strings.TrimSpace(q.Status); st != "" {
		where = append(where, "status = ?")
		args = append(args, st)
	}

	cond := ""
	if len(where) > 0 {
		cond = " WHERE " + strings.Join(where, " AND ")
	}

	var total int64
	if err := s.db.QueryRowContext(ctx, "SELECT COUNT(*) FROM users"+cond, args...).Scan(&total); err != nil {
		return nil, 0, err
	}
	if total == 0 {
		return []*User{}, 0, nil
	}

	listSQL := "SELECT " + userSelectCols + " FROM users" + cond + " ORDER BY created_time DESC"
	listArgs := append([]any{}, args...)
	capHint := int(total)
	if !q.IsAll() {
		listSQL += " LIMIT ? OFFSET ?"
		listArgs = append(listArgs, q.Limit(), q.Offset())
		capHint = q.PageSize
	}
	rows, err := s.db.QueryContext(ctx, listSQL, listArgs...)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	items := make([]*User, 0, capHint)
	for rows.Next() {
		u, err := scanUser(rows)
		if err != nil {
			return nil, 0, err
		}
		items = append(items, u)
	}
	return items, total, rows.Err()
}

func (s *MySQLStore) GetByID(ctx context.Context, id string) (*User, error) {
	u, err := scanUser(s.db.QueryRowContext(ctx, "SELECT "+userSelectCols+" FROM users WHERE id = ?", id))
	if errors.Is(err, sql.ErrNoRows) {
		return nil, response.ErrNotFound("用户不存在")
	}
	return u, err
}

func (s *MySQLStore) GetByUserName(ctx context.Context, userName string) (*User, error) {
	u, err := scanUser(s.db.QueryRowContext(ctx, "SELECT "+userSelectCols+" FROM users WHERE user_name = ?", userName))
	if errors.Is(err, sql.ErrNoRows) {
		return nil, response.ErrNotFound("用户不存在")
	}
	return u, err
}

func (s *MySQLStore) Create(ctx context.Context, u *User) error {
	_, err := s.db.ExecContext(ctx, `
		INSERT INTO users (
			id, version, user_name, password, user_no, nick_name, gender, mail, phone, note,
			last_login_time, login_failure_times, locked_until, expire_times, status,
			created_user, updated_user, created_time, updated_time
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`,
		u.ID, u.Version, u.UserName, u.Password, u.UserNo, u.NickName, u.Gender, u.Mail, u.Phone, u.Note,
		u.LastLoginTime, u.LoginFailureTimes, u.LockedUntil, u.ExpireTimes, u.Status,
		u.CreatedUser, u.UpdatedUser, u.CreatedTime, u.UpdatedTime,
	)
	if sqlcompat.IsUniqueViolation(err) {
		return response.ErrConflict("用户名或员工号已存在")
	}
	return err
}

func (s *MySQLStore) Update(ctx context.Context, u *User) error {
	res, err := s.db.ExecContext(ctx, `
		UPDATE users SET
			version = version + 1,
			user_no = ?, nick_name = ?, gender = ?, mail = ?, phone = ?, note = ?,
			expire_times = ?, status = ?, updated_user = ?, updated_time = ?
		WHERE id = ? AND version = ?
	`,
		u.UserNo, u.NickName, u.Gender, u.Mail, u.Phone, u.Note,
		u.ExpireTimes, u.Status, u.UpdatedUser, u.UpdatedTime,
		u.ID, u.Version,
	)
	if err != nil {
		if sqlcompat.IsUniqueViolation(err) {
			return response.ErrConflict("员工号已被占用")
		}
		return err
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return response.ErrVersionConflict()
	}
	u.Version++
	return nil
}

func (s *MySQLStore) UpdatePassword(ctx context.Context, id, hash, operator string) error {
	res, err := s.db.ExecContext(ctx, `
		UPDATE users SET password = ?, version = version + 1, updated_user = ?, updated_time = ?
		WHERE id = ?
	`, hash, operator, time.Now(), id)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return response.ErrNotFound("用户不存在")
	}
	return nil
}

func (s *MySQLStore) UpdateStatus(ctx context.Context, id, status, operator string) error {
	res, err := s.db.ExecContext(ctx, `
		UPDATE users SET status = ?, version = version + 1, updated_user = ?, updated_time = ?
		WHERE id = ?
	`, status, operator, time.Now(), id)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return response.ErrNotFound("用户不存在")
	}
	return nil
}

func (s *MySQLStore) RecordLoginSuccess(ctx context.Context, id string, at time.Time) error {
	_, err := s.db.ExecContext(ctx, `
		UPDATE users SET last_login_time = ?, login_failure_times = 0, locked_until = NULL
		WHERE id = ?
	`, at, id)
	return err
}

func (s *MySQLStore) RecordLoginFailure(ctx context.Context, id string, failures int, lockedUntil *time.Time) error {
	_, err := s.db.ExecContext(ctx, `
		UPDATE users SET login_failure_times = ?, locked_until = ?
		WHERE id = ?
	`, failures, lockedUntil, id)
	return err
}

func (s *MySQLStore) Delete(ctx context.Context, id string) error {
	res, err := s.db.ExecContext(ctx, "DELETE FROM users WHERE id = ?", id)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return response.ErrNotFound("用户不存在")
	}
	return nil
}
