// Finished transcripts, saved in this browser. A video is recognised by a
// fingerprint of its size, first and last bytes; the video itself is not kept.
const open = () => new Promise((resolve, reject) => {
  const request = indexedDB.open('glasses-emulator', 1);
  request.onupgradeneeded = () => request.result.createObjectStore('transcripts');
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
async function run(mode, action) {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction('transcripts', mode);
      const request = action(transaction.objectStore('transcripts'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error);
    });
  } finally { db.close(); }
}

const PIECE = 262144;
export async function fingerprint(file) {
  const parts = await new Blob([`${file.size} `, file.slice(0, PIECE), file.slice(-PIECE)]).arrayBuffer();
  const hash = await crypto.subtle.digest('SHA-256', parts);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
export const findTranscript = (key) => run('readonly', (store) => store.get(key));
export const saveTranscript = (key, value) => run('readwrite', (store) => store.put(value, key));
export const deleteTranscript = (key) => run('readwrite', (store) => store.delete(key));
export const deleteAllTranscripts = () => run('readwrite', (store) => store.clear());
