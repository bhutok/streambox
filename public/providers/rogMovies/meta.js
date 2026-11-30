exports.getMeta = async function (link, providerContext) {
  const { axios, cheerio } = providerContext;
  const res = await axios.get(link);
  const $ = cheerio.load(res.data);
  const title = $("h1").first().text().trim() || $("title").text().trim();
  const image = $("meta[property='og:image']").attr("content") || $(".entry-content img").first().attr("src") || "";
  const synopsis = $(".entry-content p").first().text().trim() || "";
  const imdbMatch = res.data.match(/tt\d{7,8}/);
  const linkList = [];
  $(".entry-content a[href*='hubcloud'], .entry-content a[href*='gdflix'], .entry-content a[href*='gofile']").each((_, el) => {
    const href = $(el).attr("href");
    const label = $(el).text().trim() || "Download / Stream";
    if (href) {
      linkList.push({
        title: label,
        quality: label.match(/2160p|1080p|720p|480p/i)?.[0] || "HD",
        directLinks: [{ title: label, link: href, type: "movie" }]
      });
    }
  });
  return {
    title,
    synopsis,
    image,
    imdbId: imdbMatch ? imdbMatch[0] : "",
    type: "movie",
    linkList
  };
};
