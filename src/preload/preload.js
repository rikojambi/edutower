const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  app: {
    getVersion: () => ipcRenderer.invoke('app:getVersion'),
    getUserDataPath: () => ipcRenderer.invoke('app:getUserDataPath'),
  },
  window: {
    setFullscreen: (flag) => ipcRenderer.invoke('window:setFullscreen', flag),
    isFullscreen: () => ipcRenderer.invoke('window:isFullscreen'),
  },
  dialog: {
    openFile: (options) => ipcRenderer.invoke('dialog:openFile', options),
  },
  db: {
    getRandomQuestion: () => ipcRenderer.invoke('db:getRandomQuestion'),
    createSession: (mode, stageId) => ipcRenderer.invoke('db:createSession', { mode, stageId }),
    endSession: (sessionId, status) => ipcRenderer.invoke('db:endSession', { sessionId, status }),
    logAnswer: (payload) => ipcRenderer.invoke('db:logAnswer', payload),
    saveResult: (payload) => ipcRenderer.invoke('db:saveResult', payload),
    getTowers: () => ipcRenderer.invoke('db:getTowers'),
    getStages: () => ipcRenderer.invoke('db:getStages'),
    getSetting: (key) => ipcRenderer.invoke('db:getSetting', key),
    setSetting: (key, value) => ipcRenderer.invoke('db:setSetting', {key, value}),
    getAllResults: () => ipcRenderer.invoke('db:getAllResults'),
  },
});
