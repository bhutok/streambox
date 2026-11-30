exports.getEpisodes = async function (url, providerContext) {
  const { axios, cheerio } = providerContext;
  const res = await axios.get(url);
  const $ = cheerio.load(res.data);
  const episodes = [];
  $("a[href*='hubcloud'], a[href*='gdflix'], a[href*='gofile']").each((idx, el) => {
    const link = $(el).attr("href");
    const title = $(el).text().trim() || `Episode ${idx + 1}`;
    if (link) episodes.push({ title, link });
  });
  return episodes;
};
