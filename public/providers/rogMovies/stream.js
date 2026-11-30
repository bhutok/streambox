exports.getStream = async function (link, type, signal, providerContext) {
  const { extractors } = providerContext;
  if (link.includes("hubcloud")) {
    return await extractors.hubcloudExtracter(link, signal);
  }
  return [{ server: "RogMovies Direct", link, type: link.includes(".m3u8") ? "m3u8" : "mp4" }];
};
