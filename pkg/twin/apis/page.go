package apis

import platformapis "harns-platform/pkg/apis"

// PageQuery reuses the gateway/platform pagination query so twin list APIs
// share the same page/pageSize semantics and validation.
type PageQuery = platformapis.PageQuery

// PageResult reuses the gateway/platform paginated response envelope so twin
// paginated APIs return the same {total,page,pageSize,list} shape.
type PageResult[T any] = platformapis.PageResp[T]
