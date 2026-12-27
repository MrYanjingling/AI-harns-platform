package assistant

import (
	"context"
	"fmt"
	"io"
	"mime/multipart"
	"path/filepath"
	"strings"
	"time"

	"github.com/oklog/ulid/v2"

	"harns-platform/pkg/apis/response"
	"harns-platform/pkg/gateway/ai/tool"
	"harns-platform/pkg/logging"
)

const (
	// MaxDocumentFiles is the maximum number of documents in one upload or chat turn.
	MaxDocumentFiles = 5
	// MaxDocumentFileBytes is the maximum size of one uploaded document.
	MaxDocumentFileBytes int64 = 10 << 20
	// MaxDocumentTotalBytes is the maximum total size of one upload.
	MaxDocumentTotalBytes int64 = 50 << 20
)

// Document is a transient parsed upload result returned to the frontend.
type Document struct {
	ID          string    `json:"id"`
	Name        string    `json:"name"`
	Ext         string    `json:"ext"`
	Size        int64     `json:"size"`
	TextSize    int       `json:"textSize"`
	ChunkCount  int       `json:"chunkCount"`
	CreatedTime time.Time `json:"createdTime"`
	Content     string    `json:"content"`
}

// AddDocuments parses uploaded documents directly and returns their text content.
// Parsed text is not persisted; the frontend sends it back with the chat request.
func (s *Service) AddDocuments(ctx context.Context, principal tool.Principal, files []*multipart.FileHeader) ([]Document, error) {
	defer logging.Trace("assistant.AddDocuments", "userId", principal.UserID, "files", len(files))()

	if len(files) == 0 {
		return nil, response.ErrFileTypeInvalid()
	}
	if len(files) > MaxDocumentFiles {
		return nil, response.ErrAIProviderInvalid(fmt.Sprintf("too many documents, max %d", MaxDocumentFiles))
	}
	documents := make([]Document, 0, len(files))
	var total int64
	now := time.Now().UTC()
	for _, header := range files {
		if header == nil {
			continue
		}
		name := documentName(header.Filename)
		ext := strings.ToLower(filepath.Ext(name))
		if !supportedDocumentExt(ext) {
			return nil, response.ErrFileTypeInvalid()
		}
		file, err := header.Open()
		if err != nil {
			return nil, response.ErrFileUploadFailed(err)
		}
		data, readErr := io.ReadAll(io.LimitReader(file, MaxDocumentFileBytes+1))
		_ = file.Close()
		if readErr != nil {
			return nil, response.ErrFileUploadFailed(readErr)
		}
		if int64(len(data)) > MaxDocumentFileBytes {
			return nil, response.ErrFileTooLarge(MaxDocumentFileBytes)
		}
		total += int64(len(data))
		if total > MaxDocumentTotalBytes {
			return nil, response.ErrFileTooLarge(MaxDocumentTotalBytes)
		}
		text, parseErr := parseDocumentText(ext, data)
		if parseErr != nil {
			logging.ErrorS(parseErr, "AI document parsing failed", "name", name)
			return nil, response.ErrAIDocumentInvalid(name)
		}
		text = normalizeDocumentText(text)
		if text == "" {
			return nil, response.ErrAIDocumentInvalid(name)
		}
		documents = append(documents, Document{
			ID:          ulid.Make().String(),
			Name:        name,
			Ext:         ext,
			Size:        int64(len(data)),
			TextSize:    len(text),
			ChunkCount:  1,
			CreatedTime: now,
			Content:     text,
		})
	}
	if len(documents) == 0 {
		return nil, response.ErrFileTypeInvalid()
	}
	return documents, nil
}
