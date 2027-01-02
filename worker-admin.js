export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/" || url.pathname === "") {
      url.pathname = "/admin";
      return Response.redirect(url, 302);
    }

    return env.ASSETS.fetch(request);
  },
};
