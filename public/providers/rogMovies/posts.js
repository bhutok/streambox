exports.getPosts = async function (filter, page, providerValue, signal, providerContext) {
  const { getBaseUrl, axios, cheerio } = providerContext;
  const baseUrl = (await getBaseUrl("rogMovies")) || "https://rogmovies.cfd";
  const url = `${baseUrl.replace(/\/$/, "")}/${filter ? filter.replace(/^\//, "") : ""}page/${page}/`;
  const res = await axios.get(url);
  const $ = cheerio.load(res.data);
  const posts = [];
  $("article, .post-item, .bw_postlist li").each((_, el) => {
    const a = $(el).find("a").first();
    const img = $(el).find("img").first();
    const title = a.attr("title") || $(el).find("h2, h3").text().trim() || a.text().trim();
    const link = a.attr("href");
    const image = img.attr("data-src") || img.attr("src") || "";
    if (title && link) {
      posts.push({ title, link, image });
    }
  });
  return posts;
};

exports.getSearchPosts = async function (searchQuery, page, providerValue, signal, providerContext) {
  const { getBaseUrl, axios, cheerio } = providerContext;
  const baseUrl = (await getBaseUrl("rogMovies")) || "https://rogmovies.cfd";
  const url = `${baseUrl.replace(/\/$/, "")}/page/${page}/?s=${encodeURIComponent(searchQuery)}`;
  const res = await axios.get(url);
  const $ = cheerio.load(res.data);
  const posts = [];
  $("article, .post-item, .bw_postlist li").each((_, el) => {
    const a = $(el).find("a").first();
    const img = $(el).find("img").first();
    const title = a.attr("title") || $(el).find("h2, h3").text().trim() || a.text().trim();
    const link = a.attr("href");
    const image = img.attr("data-src") || img.attr("src") || "";
    if (title && link) {
      posts.push({ title, link, image });
    }
  });
  return posts;
};
