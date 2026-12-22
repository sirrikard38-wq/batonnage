export const startPhotoWorker = (): Worker | null => new Worker(new URL('./photoWorker', window.location.href));
