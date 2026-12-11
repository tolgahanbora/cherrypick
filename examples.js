// Original sample layouts. Embedded images also work when index.html is opened offline.
const sampleImage = (background, body) =>
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="540" viewBox="0 0 900 540"><rect width="900" height="540" fill="' +
      background +
      '"/><g font-family="Helvetica,Arial,sans-serif">' +
      body +
      "</g></svg>",
  );
const label = (x, y, size, content, color = "#20251f", weight = 400) =>
  '<text x="' +
  x +
  '" y="' +
  y +
  '" font-size="' +
  size +
  '" fill="' +
  color +
  '" font-weight="' +
  weight +
  '">' +
  content +
  "</text>";
const samples = [
  {
    name: "Forma",
    src: sampleImage(
      "#c7d59c",
      label(40, 54, 30, "forma.", undefined, 800) +
        label(574, 49, 16, "Journal      Studio      Contact") +
        '<path d="M40 79H860M40 474H860" stroke="#313b28"/>' +
        label(40, 155, 16, "INDEPENDENT DESIGN STUDIO") +
        label(36, 253, 93, "Form &amp;", undefined, 700) +
        label(36, 350, 93, "feeling.", undefined, 700) +
        label(41, 415, 22, "Identity, objects and digital spaces.") +
        '<g fill="none" stroke="#263025" stroke-width="9">' +
        Array.from(
          { length: 14 },
          (_, i) =>
            '<ellipse cx="667" cy="278" rx="' +
            (44 + i * 6) +
            '" ry="145" transform="rotate(' +
            (-48 + i * 7) +
            ' 667 278)"/>',
        ).join("") +
        "</g>" +
        label(40, 510, 14, "Selected works    /    2026") +
        label(752, 510, 14, "INDEX   01—06"),
    ),
  },
  {
    name: "Index",
    src: sampleImage(
      "#272740",
      label(40, 60, 30, "Index /", "#eceaf6", 750) +
        label(40, 152, 65, "Room to grow.", "#fff", 700) +
        label(41, 198, 21, "Flexible plans for creative teams.", "#c8c6de") +
        [0, 1, 2]
          .map((i) => {
            const x = 40 + i * 278;
            return (
              '<rect x="' +
              x +
              '" y="237" width="260" height="250" rx="12" fill="' +
              ["#ebeaf4", "#d2c8ff", "#fbefc9"][i] +
              '"/>' +
              label(x + 20, 281, 21, ["Solo", "Studio", "Company"][i]) +
              label(x + 20, 361, 58, ["$12", "$29", "$79"][i], undefined, 700) +
              label(x + 20, 406, 16, "Per month") +
              '<path d="M' +
              (x + 20) +
              ' 428h216" stroke="#797986"/>' +
              label(x + 20, 464, 18, "Choose plan   ↗")
            );
          })
          .join(""),
    ),
  },
  {
    name: "Fieldwork",
    src: sampleImage(
      "#f4eadc",
      label(38, 63, 29, "Fieldwork Editions", undefined, 700) +
        label(38, 175, 72, "Colour studies", undefined, 700) +
        label(
          40,
          220,
          20,
          "A seasonal archive of pigments and printed matter.",
        ) +
        ["#b83a2c", "#eb975b", "#edc6bb", "#869c96", "#363f37"]
          .map(
            (c, i) =>
              '<rect x="' +
              (40 + i * 165) +
              '" y="270" width="164" height="175" fill="' +
              c +
              '"/>' +
              label(42 + i * 165, 480, 16, c),
          )
          .join(""),
    ),
  },
];
