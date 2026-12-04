
const API_URL =
  "https://kaha23-blog-api.abdulhakim0534.workers.dev/api/posts";

const SITE_URL = "https://tulisan.kaha23.my.id";

function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (
      url.pathname === "/sitemap.xml" &&
      request.method === "GET"
    ) {
      try {
        const response = await fetch(API_URL);

        if (!response.ok) {
          throw new Error("API artikel tidak tersedia");
        }

        const data = await response.json();

        if (!data.success || !Array.isArray(data.posts)) {
          throw new Error("Data artikel tidak valid");
        }

        const urls = [
          `<url><loc>${SITE_URL}/</loc></url>`,
          ...data.posts
            .filter(post => post.slug)
            .map(post => `
              <url>
                <loc>${escapeXml(
                  SITE_URL + "/artikel/" +
                  encodeURIComponent(post.slug)
                )}</loc>
              </url>
            `)
        ];

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>`;

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=300"
          }
        });
      } catch (error) {
        console.error("Sitemap error:", error);

        return new Response("Sitemap belum dapat dibuat.", {
          status: 502,
          headers: {
            "Content-Type": "text/plain; charset=utf-8"
          }
        });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
