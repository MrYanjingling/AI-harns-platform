package file

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"io"
	"os"
	"path"
	"path/filepath"
	"strings"

	"github.com/minio/minio-go/v7"
)

// ErrNotFound is returned when the requested object does not exist.
var ErrNotFound = errors.New("file not found")

// ObjectStore abstracts object persistence across MinIO and local filesystem.
type ObjectStore interface {
	Put(ctx context.Context, objectKey string, data []byte, contentType string) error
	Get(ctx context.Context, objectKey string) (io.ReadCloser, string, int64, error)
	Delete(ctx context.Context, objectKey string) error
	// AccessURL returns the public API path for the stored object.
	AccessURL(objectKey string) string
}

// MinIOStore persists objects directly in a MinIO/S3 bucket.
type MinIOStore struct {
	client *minio.Client
	bucket string
}

func NewMinIOStore(client *minio.Client, bucket string) *MinIOStore {
	return &MinIOStore{client: client, bucket: bucket}
}

func (s *MinIOStore) Put(ctx context.Context, objectKey string, data []byte, contentType string) error {
	_, err := s.client.PutObject(
		ctx,
		s.bucket,
		objectKey,
		bytes.NewReader(data),
		int64(len(data)),
		minio.PutObjectOptions{ContentType: contentType},
	)
	return err
}

func (s *MinIOStore) Get(ctx context.Context, objectKey string) (io.ReadCloser, string, int64, error) {
	obj, err := s.client.GetObject(ctx, s.bucket, objectKey, minio.GetObjectOptions{})
	if err != nil {
		return nil, "", 0, err
	}
	info, err := obj.Stat()
	if err != nil {
		_ = obj.Close()
		errResp := minio.ToErrorResponse(err)
		if errResp.Code == "NoSuchKey" || errResp.StatusCode == 404 {
			return nil, "", 0, ErrNotFound
		}
		return nil, "", 0, err
	}
	return obj, info.ContentType, info.Size, nil
}

func (s *MinIOStore) Delete(ctx context.Context, objectKey string) error {
	return s.client.RemoveObject(ctx, s.bucket, objectKey, minio.RemoveObjectOptions{})
}

func (s *MinIOStore) AccessURL(objectKey string) string {
	return fileAccessURL(objectKey)
}

// LocalStore persists objects under a local base directory (used when MinIO is disabled).
type LocalStore struct {
	baseDir string
}

func NewLocalStore(baseDir string) *LocalStore {
	return &LocalStore{baseDir: baseDir}
}

func (s *LocalStore) resolvePath(objectKey string) (string, error) {
	cleaned := strings.TrimPrefix(path.Clean("/"+objectKey), "/")
	if cleaned == "" || strings.Contains(cleaned, "..") {
		return "", fmt.Errorf("invalid object key %q", objectKey)
	}
	absBase, err := filepath.Abs(s.baseDir)
	if err != nil {
		return "", err
	}
	target := filepath.Join(absBase, filepath.FromSlash(cleaned))
	rel, err := filepath.Rel(absBase, target)
	if err != nil || rel == ".." || strings.HasPrefix(rel, ".."+string(filepath.Separator)) {
		return "", fmt.Errorf("object key escapes base dir %q", objectKey)
	}
	return target, nil
}

func (s *LocalStore) Put(_ context.Context, objectKey string, data []byte, _ string) error {
	target, err := s.resolvePath(objectKey)
	if err != nil {
		return err
	}
	if err := os.MkdirAll(filepath.Dir(target), 0o755); err != nil {
		return err
	}
	return os.WriteFile(target, data, 0o644)
}

func (s *LocalStore) Get(_ context.Context, objectKey string) (io.ReadCloser, string, int64, error) {
	target, err := s.resolvePath(objectKey)
	if err != nil {
		return nil, "", 0, ErrNotFound
	}
	f, err := os.Open(target)
	if err != nil {
		if os.IsNotExist(err) {
			return nil, "", 0, ErrNotFound
		}
		return nil, "", 0, err
	}
	info, err := f.Stat()
	if err != nil || info.IsDir() {
		_ = f.Close()
		return nil, "", 0, ErrNotFound
	}
	return f, "", info.Size(), nil
}

func (s *LocalStore) Delete(_ context.Context, objectKey string) error {
	target, err := s.resolvePath(objectKey)
	if err != nil {
		return err
	}
	if err := os.Remove(target); err != nil && !os.IsNotExist(err) {
		return err
	}
	return nil
}

func (s *LocalStore) AccessURL(objectKey string) string {
	return fileAccessURL(objectKey)
}

func fileAccessURL(objectKey string) string {
	return "/api/v1/files/" + strings.TrimPrefix(objectKey, "/")
}
