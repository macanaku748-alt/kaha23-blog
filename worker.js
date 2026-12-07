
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

    // FORMULIR KONTAK: kirim email melalui Resend, tanpa layanan FormSubmit.
    if (url.pathname === "/api/contact" && request.method === "POST") {
      try {
        const contentType = request.headers.get("content-type") || "";
        if (!contentType.includes("application/json")) {
          return Response.json({ success: false, message: "Format permintaan tidak valid." }, { status: 415 });
        }

        const body = await request.json();
        if (body._honey) {
          return Response.json({ success: true });
        }

        const name = String(body.name || "").trim().slice(0, 100);
        const email = String(body.email || "").trim().slice(0, 150);
        const subject = String(body.subject || "").trim().slice(0, 150);
        const message = String(body.message || "").trim().slice(0, 5000);

        if (!name || !email || !subject || !message ||
            !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) {
          return Response.json({ success: false, message: "Mohon periksa kembali semua kolom formulir." }, { status: 400 });
        }

        if (!env.RESEND_API_KEY || !env.CONTACT_FROM_EMAIL) {
          return Response.json({ success: false, message: "Layanan email belum selesai dikonfigurasi oleh pemilik blog." }, { status: 503 });
        }

        const emailText = [
          "Pesan baru dari formulir Hubungi Kami KAHA23",
          "",
          "Nama: " + name,
          "Email pengirim: " + email,
          "Subjek: " + subject,
          "",
          "Pesan:",
          message
        ].join("\\n");

        const mailResponse = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Authorization": "Bearer " + env.RESEND_API_KEY,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            from: env.CONTACT_FROM_EMAIL,
            to: ["sambalbawang2026@gmail.com"],
            reply_to: email,
            subject: "[KAHA23] " + subject,
            text: emailText
          })
        });

        if (!mailResponse.ok) {
          console.error("Resend delivery failed:", mailResponse.status);
          return Response.json({ success: false, message: "Email belum berhasil dikirim. Silakan coba beberapa saat lagi." }, { status: 502 });
        }

        return Response.json({ success: true, message: "Pesan berhasil dikirim." });
      } catch (error) {
        console.error("Contact form error:", error);
        return Response.json({ success: false, message: "Terjadi kesalahan saat memproses pesan." }, { status: 500 });
      }
    }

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

const schemaDescription = String(
  post.excerpt ||
  post.content ||
  post.title
)
  .replace(/<[^>]*>/g, " ")
  .replace(/\s+/g, " ")
  .trim()
  .slice(0, 160);

const structuredData = {
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  "headline": post.title,
  "description": schemaDescription,
  "url": canonical,
  "mainEntityOfPage": {
    "@type": "WebPage",
    "@id": canonical
  },
  "author": {
    "@type": "Person",
    "name": "KAHA23"
  },
  "inLanguage": "id-ID",
  ...(post.created_at
    ? { "datePublished": post.created_at }
    : {}),
  ...(post.updated_at
    ? { "dateModified": post.updated_at }
    : {}),
  ...(post.cover_image
    ? { "image": post.cover_image }
    : {})
};

const schemaScript = `
<script type="application/ld+json">
${JSON.stringify(structuredData).replace(/</g, "\\u003c")}
</script>
`;

const seoTags = `
  <meta name="description" content="${description}">
  <link rel="canonical" href="${escapeHtml(canonical)}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${escapeHtml(canonical)}">
  ${schemaScript}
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
