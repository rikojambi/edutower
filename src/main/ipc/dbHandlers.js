const { ipcMain } = require('electron');
const db = require('../db/database');

function registerDbHandlers(userDataPath) {
  db.initDb(userDataPath);

  ipcMain.handle('db:getRandomQuestion', () => {
    return db.getRandomQuestion();
  });

  ipcMain.handle('db:createSession', (_e, { mode, stageId }) => {
    return db.createSession(mode, stageId || null);
  });

  ipcMain.handle('db:endSession', (_e, { sessionId, status }) => {
    db.endSession(sessionId, status);
    return true;
  });

  ipcMain.handle('db:logAnswer', (_e, payload) => {
    db.logAnswer(payload);
    return true;
  });

  ipcMain.handle('db:saveResult', (_e, payload) => {
    db.saveResult(payload);
    return true;
  });

  ipcMain.handle('db:getTowers', () => {
    return db.getTowers();
  });

  ipcMain.handle('db:getStages', () => {
    return db.getStages();
  });
  ipcMain.handle('db:getSetting', (_e, key) => db.getSetting(key));
  ipcMain.handle('db:setSetting', (_e, {key,value}) => { db.setSetting(key,value); return true; });
  ipcMain.handle('db:getAllResults', () => db.getAllResults());
}

module.exports = { registerDbHandlers };
