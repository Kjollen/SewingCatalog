import PocketBase from 'pocketbase';

const pb = new PocketBase('https://sewingcatalog.duckdns.org');
pb.autoCancellation(false);

export function restoreAuth() {
  pb.authStore.loadFromCookie(document.cookie);
  pb.authStore.onChange(() => {
    document.cookie = pb.authStore.exportToCookie({ httpOnly: false });
  }, true);
}

export function getFileURL(record: any, filename: string, thumb?: string) {
  return pb.files.getURL(record, filename, thumb ? { thumb } : {});
}

export default pb;
