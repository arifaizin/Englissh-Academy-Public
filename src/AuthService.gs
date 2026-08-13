var CHAT_USER_REQUIRED_SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets'
];

function requireChatUserAuthorization_() {
  // Keep this outside interaction-handler try/catch blocks so Chat can render
  // Apps Script's authorization card instead of a generic error response.
  ScriptApp.requireScopes(ScriptApp.AuthMode.FULL, CHAT_USER_REQUIRED_SCOPES);
}

function getChatAppService_() {
  var settings = getRuntimeSettings_();
  if (!settings.serviceAccountEmail || !settings.serviceAccountPrivateKey) throw new Error('E_AUTH_APP: Service account properties are missing.');
  if (typeof OAuth2 === 'undefined') throw new Error('E_AUTH_APP: Add the Apps Script OAuth2 library before enabling app-auth recap.');
  return OAuth2.createService('academy-arena-chat')
    .setTokenUrl('https://oauth2.googleapis.com/token')
    .setPrivateKey(settings.serviceAccountPrivateKey.replace(/\\n/g, '\n'))
    .setIssuer(settings.serviceAccountEmail)
    .setPropertyStore(PropertiesService.getScriptProperties())
    .setScope('https://www.googleapis.com/auth/chat.bot');
}

function sendChatAppMessage_(spaceId, text, messageId) {
  var service = getChatAppService_();
  if (!service.hasAccess()) throw new Error('E_AUTH_APP: ' + service.getLastError());
  var message = { text: text };
  var parameters = messageId ? { messageId: messageId } : {};
  return Chat.Spaces.Messages.create(message, spaceId, parameters, { Authorization: 'Bearer ' + service.getAccessToken() });
}

function verifyAppCredentials() {
  var settings = getRuntimeSettings_();
  if (settings.scheduledPostMode !== 'APP_CREDENTIALS') throw new Error('Set SCHEDULED_POST_MODE to APP_CREDENTIALS before verification.');
  var spaces = getRepository_().readObjects_('Spaces').filter(function(row) { return row.status === 'ACTIVE'; });
  if (!spaces.length) throw new Error('No active space is available for verification.');
  return sendChatAppMessage_(spaces[0].space_id, 'Academy Arena app-auth verification succeeded.', 'client-academy-arena-verify-' + Date.now());
}
