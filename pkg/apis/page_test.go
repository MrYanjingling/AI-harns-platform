package apis

import (
	"testing"

	"github.com/stretchr/testify/assert"
)

func TestPageQueryIsAllAndNormalizeOrAll(t *testing.T) {
	all := PageQuery{}
	assert.True(t, all.IsAll())
	all.NormalizeOrAll()
	assert.True(t, all.IsAll(), "all-mode should keep zero markers")
	assert.Equal(t, 0, all.Page)
	assert.Equal(t, 0, all.PageSize)

	paged := PageQuery{PageSize: 20}
	assert.False(t, paged.IsAll())
	paged.NormalizeOrAll()
	assert.Equal(t, DefaultPage, paged.Page)
	assert.Equal(t, 20, paged.PageSize)

	pageOnly := PageQuery{Page: 2}
	pageOnly.NormalizeOrAll()
	assert.Equal(t, 2, pageOnly.Page)
	assert.Equal(t, DefaultPageSize, pageOnly.PageSize)
}

func TestNewAllPageResp(t *testing.T) {
	items := []string{"a", "b", "c"}
	resp := NewAllPageResp(items, int64(len(items)))
	assert.Equal(t, int64(3), resp.Total)
	assert.Equal(t, 1, resp.Page)
	assert.Equal(t, 3, resp.PageSize)
	assert.Equal(t, items, resp.List)
}
