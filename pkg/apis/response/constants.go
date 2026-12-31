package response

type ErrCode int

const (
	_                                 ErrCode = 10000 + iota
	ErrCodeMalformedJSON                      // 10001
	ErrCodeRequestBody                        // 10002
	ErrCodeResourceExists                     // 10003
	ErrCodeResourceNotFound                   // 10004
	ErrCodeLegalActionNotFound                // 10005
	ErrCodeBooleanInvalid                     // 10006
	ErrCodeInteger16Invalid                   // 10007
	ErrCodeInteger32Invalid                   // 10008
	ErrCodeInteger64Invalid                   // 10009
	ErrCodeFloat32Invalid                     // 10010
	ErrCodeFloat64Invalid                     // 10011
	ErrCodeDeviceNotFound                     // 10012
	ErrCodeVariableNotWritable                // 10013
	ErrCodeDeviceNotConnect                   // 10014
	ErrCodeDeviceOperatorUnSupported          // 10015
	ErrCodeTooManyJsonPatchOperations         // 10016
	ErrCodeInternal                           // 10017
	ErrCodeUserNotFound                       // 10018
	ErrCodeUserNameExists                     // 10019
	ErrCodeUserNoExists                       // 10020
	ErrCodeVersionMismatch                    // 10021
	ErrCodeRoleNotFound                       // 10022
	ErrCodeRoleNameExists                     // 10023
	ErrCodeRoleCodeExists                     // 10024
	ErrCodeOrgNotFound                        // 10025
	ErrCodeOrgCodeExists                      // 10026
	ErrCodeOrgHasChildren                     // 10027
	ErrCodeOrgParentNotFound                  // 10028
	ErrCodeOrgParentCycle                     // 10029
	ErrCodeLoginExpired                       // 10030
	ErrCodeUnauthorized                       // 10031
	ErrCodeUsernamePasswordError              // 10032
	ErrCodeAccountDisabled                    // 10033
	ErrCodeAccountLocked                      // 10034
	ErrCodeLoginFailed                        // 10035
	ErrCodeCaptchaEmpty                       // 10036
	ErrCodeCaptchaExpired                     // 10037
	ErrCodeCaptchaError                       // 10038
	ErrCodeNotFound                           // 10039
	ErrCodeMethodNotAllowed                   // 10040
	ErrCodeValidationFailed                   // 10041
	ErrCodeThingModelNotFound                 // 10042
	ErrCodeThingModelNameExists               // 10043
	ErrCodeThingModelPropertyNotFound         // 10044
	ErrCodeThingModelInvalid                  // 10045
	ErrCodeThingModelImportInvalid            // 10046
	ErrCodeThingModelKeyExists                // 10047
	ErrCodeThingNotFound                      // 10048
	ErrCodeThingDeviceNameExists              // 10049
	ErrCodeThingDeviceKeyExists               // 10050
	ErrCodeThingTopicExists                   // 10051
	ErrCodeThingMQTTClientIDExists            // 10052
	ErrCodeThingMQTTUsernameExists            // 10053
	ErrCodeThingInvalid                       // 10054
	ErrCodeFileTooLarge                       // 10055
	ErrCodeFileTypeInvalid                    // 10056
	ErrCodeFileUploadFailed                   // 10057
	ErrCodeAPIClientNotFound                  // 10058
	ErrCodeAPIClientIDExists                  // 10059
	ErrCodeAPIClientInvalid                   // 10060
)

// Gateway error codes use the 20000 range.
const (
	_                                  ErrCode = 20000 + iota
	ErrCodeDriverNotFound                      // 20001
	ErrCodeDriverConflict                      // 20002
	ErrCodeDriverBuiltinReadOnly               // 20003
	ErrCodeDriverInvalid                       // 20004
	ErrCodeCollectionNotFound                  // 20005
	ErrCodeCollectionConflict                  // 20006
	ErrCodeCollectionInvalid                   // 20007
	ErrCodePushConnectorNotFound               // 20008
	ErrCodePushConnectorConflict               // 20009
	ErrCodePushConnectorInvalid                // 20010
	ErrCodePushGroupNotFound                   // 20011
	ErrCodePushGroupConflict                   // 20012
	ErrCodePushGroupInvalid                    // 20013
	ErrCodePushConnectorAlreadyRunning         // 20014
	ErrCodePushConnectorAlreadyStopped         // 20015
	ErrCodePushConnectorStartFailed            // 20016
	ErrCodePushConnectorStopFailed             // 20017
	ErrCodeSystemLogFileUnavailable            // 20018
	ErrCodeForbidden                           // 20019
	ErrCodeUserProtected                       // 20020
	ErrCodeUserInvalid                         // 20021
	ErrCodeUserPasswordMismatch                // 20022
	ErrCodeGatewayMetaInvalid                  // 20023
	ErrCodeLicenseInvalid                      // 20024
	ErrCodeLicenseGatewayMismatch              // 20025
	ErrCodeLicenseExpired                      // 20026
	ErrCodeLicensePublicKeyUnavailable         // 20027
	ErrCodeSystemLogLevelInvalid               // 20028
	ErrCodeAIProviderNotFound                  // 20029
	ErrCodeAIProviderInvalid                   // 20030
	ErrCodeAITokenNotFound                     // 20031
	ErrCodeAIBusy                              // 20032
	ErrCodeDeviceResponse                      // 20033
	ErrCodeUpdateTaskNotFound                  // 20034
	ErrCodeUpdateInvalid                       // 20035
	ErrCodeUpdateBusy                          // 20036
	ErrCodeUpdateDisabled                      // 20037
	ErrCodeUpdateFailed                        // 20038
	ErrCodeAIDocumentInvalid                   // 20039
	ErrCodeScreenInvalid                       // 20040
	ErrCodeScreenNotFound                      // 20041
	ErrCodeScreenDisabled                      // 20042
)

// !!! IMPORTANT PLEASE READ FIRST !!!
// You SHOULD add new code at the end, and append comment of number
// Meanwhile, the corresponding error message SHOULD be appended in response.errors
// The order MUST be consistent between them
