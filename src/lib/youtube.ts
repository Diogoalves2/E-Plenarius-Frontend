/** Id do vídeo de um link do YouTube (watch, live, embed, youtu.be); null para links de canal. */
export function youtubeVideoId(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^(www\.|m\.)/, '');
    let id: string | null = null;
    if (host === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
    else if (host === 'youtube.com') {
      const m = u.pathname.match(/^\/(live|embed|shorts)\/([\w-]+)/);
      id = m ? m[2] : u.searchParams.get('v');
    }
    return id && /^[\w-]{6,20}$/.test(id) ? id : null;
  } catch { return null; }
}

/** Link seguro para abrir no YouTube (só https do próprio YouTube). */
export function youtubeLink(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && /(^|\.)youtube\.com$|^youtu\.be$/.test(u.hostname) ? u.toString() : null;
  } catch { return null; }
}
