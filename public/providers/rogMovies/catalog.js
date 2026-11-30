exports.getCatalog = async function () {
  return {
    catalog: [
      { title: "Latest Movies", filter: "" },
      { title: "Dual Audio", filter: "category/dual-audio/" },
      { title: "Web Series", filter: "category/web-series/" }
    ],
    genres: [
      { title: "Action", filter: "category/action/" },
      { title: "Thriller", filter: "category/thriller/" },
      { title: "Sci-Fi", filter: "category/sci-fi/" }
    ]
  };
};
