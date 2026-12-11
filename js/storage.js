/* Saves everything on this phone (in the browser's localStorage).
   Nothing is sent anywhere. */
window.Store = (() => {
  const KEY = 'planner.v1';
  let data;
  try { data = JSON.parse(localStorage.getItem(KEY)); } catch { data = null; }
  const fresh = !data;
  data = Object.assign({ tasks: {}, dayNotes: {}, notes: [] }, data || {});

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {} };
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  return { data, save, id, fresh };
})();
