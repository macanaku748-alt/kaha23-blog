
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

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // SEO UNTUK HALAMAN ARTIKEL
    if (
      url.pathname.startsWith("/artikel/") &&
      request.method === "GET"
    ) {
      try {
        const slug = decodeURIComponent(
          url.pathname.slice("/artikel/".length)
        );

        if (!slug || slug.includes("/")) {
          return env.ASSETS.fetch(request);
        }

        const response = await fetch(
          API_URL + "/" + encodeURIComponent(slug)
        );

        if (response.ok) {
          const data = await response.json();

          if (data.success && data.post) {
            const post = data.post;

            const pageResponse = await env.ASSETS.fetch(
              new Request(new URL("/", request.url), request)
            );

            if (pageResponse.ok) {
              let html = await pageResponse.text();

              const title = escapeHtml(
                post.title + " | KAHA23"
              );

              const description = escapeHtml(
                String(
                  post.excerpt ||
                  post.content ||
                  post.title
                )
                  .replace(/<[^>]*>/g, " ")
                  .replace(/\s+/g, " ")
                  .trim()
                  .slice(0, 160)
              );

              const canonical =
                SITE_URL + "/artikel/" +
                encodeURIComponent(post.slug);

              html = html.replace(
                /<title>[\s\S]*?<\/title>/i,
                `<title>${title}</title>`
              );

              html = html.replace(
                /<meta\s+name=["']description["'][^>]*>/i,
                ""
              );

              const seoTags = `
                <meta name="description" content="${description}">
                <link rel="canonical" href="${escapeHtml(canonical)}">
                <meta property="og:type" content="article">
                <meta property="og:title" content="${title}">
                <meta property="og:description" content="${description}">
                <meta property="og:url" content="${escapeHtml(canonical)}">
              `;

              html = html.replace(
                /<\/head>/i,
                seoTags + "\n</head>"
              );

              return new Response(html, {
                status: 200,
                headers: {
                  "Content-Type": "text/html; charset=utf-8",
                  "Cache-Control": "public, max-age=60"
                }
              });
            }
          }
        }
      } catch (error) {
        console.error("Article SEO error:", error);
      }
    }

    // SITEMAP XML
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
