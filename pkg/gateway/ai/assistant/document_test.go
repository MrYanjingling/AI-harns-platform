package assistant

import (
	"archive/zip"
	"bytes"
	"os"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"github.com/xuri/excelize/v2"
)

func TestParseDOCXText(t *testing.T) {
	var buffer bytes.Buffer
	writer := zip.NewWriter(&buffer)
	file, err := writer.Create("word/document.xml")
	require.NoError(t, err)
	_, err = file.Write([]byte(`<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Hello</w:t></w:r></w:p><w:p><w:r><w:t>世界</w:t></w:r></w:p></w:body></w:document>`))
	require.NoError(t, err)
	require.NoError(t, writer.Close())

	text, err := parseDocumentText(".docx", buffer.Bytes())
	require.NoError(t, err)
	assert.Contains(t, text, "Hello")
	assert.Contains(t, text, "世界")
}

func TestParseXLSXText(t *testing.T) {
	file := excelize.NewFile()
	defer file.Close()
	require.NoError(t, file.SetCellValue("Sheet1", "A1", "产品"))
	require.NoError(t, file.SetCellValue("Sheet1", "B1", "协议"))
	buffer, err := file.WriteToBuffer()
	require.NoError(t, err)

	text, err := parseDocumentText(".xlsx", buffer.Bytes())
	require.NoError(t, err)
	assert.Contains(t, text, "产品")
	assert.Contains(t, text, "协议")
}

func TestParseLegacyDOC(t *testing.T) {
	data, err := os.ReadFile("testdata/chinese.doc")
	require.NoError(t, err)
	text, err := parseDocumentText(".doc", data)
	require.NoError(t, err)
	assert.Contains(t, text, "产品说明书")
	assert.Contains(t, text, "Modbus")
}

func TestParseLegacyXLS(t *testing.T) {
	data, err := os.ReadFile("testdata/sample.xls")
	require.NoError(t, err)
	text, err := parseDocumentText(".xls", data)
	require.NoError(t, err)
	assert.Contains(t, text, "Table")
	assert.Contains(t, text, "code1")
}
