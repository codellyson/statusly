// Old name's domain forwards to the new one, path and query kept, so links and search rankings carry over.
export default {
  fetch(req: Request, env: { ASSETS: { fetch: typeof fetch } }) {
    const url = new URL(req.url)
    if (url.hostname === 'saapost.kreativekorna.com') {
      url.hostname = 'statusly.kreativekorna.com'
      return Response.redirect(url.toString(), 301)
    }
    return env.ASSETS.fetch(req)
  },
}
